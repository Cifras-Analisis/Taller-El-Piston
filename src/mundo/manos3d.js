// La mano del jugador, vista de cerca: cerrada para agarrar un mango, o abierta para empujar, tocar y frotar.
// El antebrazo sale hacia +X y el dorso mira hacia +Z.
//   cerrada: el origen está en el centro del mango, que va a lo largo de Y
//   abierta: el origen está en la yema de los dedos
import * as THREE from 'three';
import { Constructor } from '../nucleo/constructor.js';
import { mat } from '../nucleo/materiales.js';
import { PIEL } from './figura.js';

const GUANTE = ['#262c33', 0, 0.55]; const PUNO = ['#2b6fb0', 0, 0.75]; const TELA = ['#d9701f', 0, 0.85]; const TELA2 = ['#1f4e8c', 0, 0.8]; const UNA = ['#d9a98a', 0, 0.35];

// Cadena de tramos redondos: un dedo
const dedo = (c, puntos, r, a) => { for (let i = 1; i < puntos.length; i++) c.capsula(puntos[i - 1], puntos[i], r * (1 - 0.05 * i), a, 10); };

// x: dónde termina la palma. Desde ahí sale la muñeca con la manga (o el puño del guante).
function muneca(c, x, a, guante) {
  c.torno([[0, 0], [0.026, 0.002], [0.0275, 0.03], [0.026, 0.062]], a, [x, 0, 0.004], 'x', 18, [0.82, 1, 1.08]);
  if (guante) c.torno([[0.0275, 0.022], [0.036, 0.024], [0.038, 0.034], [0.0375, 0.058], [0.0355, 0.066], [0, 0.066]], PUNO, [x, 0, 0.004], 'x', 22, [0.88, 1, 1.05]);
  else c.torno([[0.028, 0.034], [0.0375, 0.036], [0.0385, 0.044], [0.0385, 0.056], [0.0365, 0.06]], TELA2, [x, 0, 0.004], 'x', 22, [0.9, 1, 1.05]).torno([[0.036, 0.056], [0.0405, 0.062], [0.0415, 0.085], [0.0425, 0.11], [0.039, 0.119], [0, 0.12]], TELA, [x, 0, 0.004], 'x', 22, [0.92, 1, 1.05]);
}

function cerrada(guante) {
  const c = new Constructor(); const a = guante ? GUANTE : PIEL; const g = guante ? 1.08 : 1;
  c.caja(0.066, 0.083 * g, 0.033 * g, a, [0.036, 0, 0.012], [0, -0.1, 0], 0.015);
  for (let i = 0; i < 4; i++) {
    const y = (i - 1.5) * 0.0205; const l = 1 - Math.abs(i - 1.4) * 0.05;
    dedo(c, [[0.008, y, 0.021], [-0.022 * l, y * 0.98, 0.013], [-0.0265 * l, y * 0.96, -0.011], [-0.006, y * 0.95, -0.0235]], 0.0104 * g, a);
  }
  dedo(c, [[0.058, -0.032, 0.002], [0.036, -0.044, -0.018], [0.01, -0.034, -0.032]], 0.0122 * g, a); // pulgar, encima de los dedos
  muneca(c, 0.062, a, guante);
  return c.geometria();
}

function abierta(guante) {
  const c = new Constructor(); const a = guante ? GUANTE : PIEL; const g = guante ? 1.08 : 1;
  c.caja(0.082, 0.082 * g, 0.03 * g, a, [0.122, 0, 0.012], [0, 0.08, 0], 0.014);
  [0.004, -0.004, 0, 0.012].forEach((corto, i) => {
    const y = (i - 1.5) * 0.0208;
    dedo(c, [[0.088, y, 0.016], [0.05 + corto * 0.6, y * 1.03, 0.0185], [0.024 + corto, y * 1.04, 0.0135], [0.009 + corto, y * 1.04, 0.0065]], 0.0098 * g, a);
    if (!guante) c.esfera(0.0062, UNA, [0.0145 + corto, y * 1.04, 0.0145], [1.15, 0.85, 0.45], 8);
  });
  dedo(c, [[0.142, -0.033, 0.004], [0.108, -0.058, -0.001], [0.082, -0.062, -0.002]], 0.0118 * g, a);
  muneca(c, 0.156, a, guante);
  return c.geometria();
}

// Dibuja una malla por delante de todo lo demás, sin perder su propio relieve: solo usa el pedazo más cercano de la profundidad.
// Así la mano y la herramienta nunca quedan escondidas detrás de una pieza.
const cerca = (r) => r.getContext().depthRange(0, 0.12); const normal = (r) => r.getContext().depthRange(0, 1); const nada = () => {};
export function alFrente(malla, si = true) { malla.onBeforeRender = si ? cerca : nada; malla.onAfterRender = si ? normal : nada; }

const M = new THREE.Matrix4(); const X = new THREE.Vector3(); const Z = new THREE.Vector3(); const W = new THREE.Vector3();

export class ManosJugador {
  constructor(escena) {
    this.formas = {};
    this.mallas = [1, -1].map((s) => { const m = new THREE.Mesh(this.#forma(false, false), mat.base); m.scale.y = s; m.visible = false; m.raycast = () => {}; alFrente(m); escena.add(m); return m; }); // derecha e izquierda
    this.guante = false; this.#forma(true, false); this.#forma(false, true); this.#forma(true, true);
  }

  #forma(cierra, guante) { return this.formas[`${cierra}${guante}`] ||= (cierra ? cerrada : abierta)(guante); }

  // Agarra un mango. eje: a lo largo de qué va. brazo: hacia dónde queda el codo.
  agarrar(punto, eje, brazo, cual = 0) {
    X.copy(brazo).addScaledVector(eje, -brazo.dot(eje)).normalize();
    this.#poner(cual, true, punto, X, eje, Z.crossVectors(X, eje));
  }

  // Apoya la mano abierta. dorso: hacia dónde mira el dorso. entra: cuánto se corre la mano hacia adelante de la yema.
  apoyar(punto, dorso, brazo, cual = 0, entra = 0) {
    X.copy(brazo).normalize(); W.crossVectors(dorso, X).normalize();
    this.#poner(cual, false, Z.copy(punto).addScaledVector(X, -entra), X, W, new THREE.Vector3().crossVectors(X, W));
  }

  #poner(cual, cierra, punto, x, y, z) {
    const m = this.mallas[cual]; m.geometry = this.#forma(cierra, this.guante); m.visible = true;
    m.position.copy(punto); m.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z));
  }

  quitar() { for (const m of this.mallas) m.visible = false; }
}
