// Los clientes: cuatro figuras (don, dona, joven, mujer) con ropa distinta en cada trabajo.
// El cuerpo es una malla quieta; la cabeza te sigue con la mirada y el brazo saluda para que lo veas.
import * as THREE from 'three';
import { Constructor, A } from '../nucleo/constructor.js';
import { mat } from '../nucleo/materiales.js';
import { OJOS } from './cabina.js';
import { MECANICO, overol } from './personaje.js';
import { Tronco, cabeza, tramo, mano, zapato, PIEL } from './figura.js';

const CANAS = ['#a9a8a4', 0, 0.9]; const NEGRO = ['#241812', 0, 0.9]; const CASTANO = ['#4a2c1b', 0, 0.9];
const JEAN = ['#34506f', 0, 0.9];
// Colores de ropa: se turnan para que dos clientes seguidos no se vean iguales
const RUANAS = [['#7b5638', '#dccba6'], ['#4b5a4a', '#cfd3bd'], ['#5a5d63', '#c9ccd0'], ['#6e3a2c', '#e0c9a0']];
const CHALES = [['#8f2f3f', '#3a3f58'], ['#2f5f63', '#4a3340'], ['#7a5a8c', '#2f3b46'], ['#b0622f', '#39423a']];
const CAMISAS = ['#c4413a', '#2f7a68', '#e0a83a', '#4467a8'];
const tono = (h, r = 0.92) => [h, 0, r];

const hombro = 1.35; const ALTO_CARA = 1.472;
const TORSO = [[0.8, 0.02], [0.83, 0.12], [0.89, 0.158], [1.0, 0.15], [1.14, 0.158], [1.26, 0.176], [1.345, 0.168], [1.4, 0.12], [1.435, 0.062], [1.455, 0.052]];
const TORSO_M = [[0.8, 0.02], [0.83, 0.125], [0.9, 0.162], [1.03, 0.126], [1.15, 0.138], [1.25, 0.158], [1.33, 0.142], [1.385, 0.1], [1.42, 0.054], [1.44, 0.046]];

function piernas(c, tela, zapatos, abre = 0.09) {
  for (const s of [-1, 1]) {
    tramo(c, [abre * s, 0.9, 0], [abre * 1.06 * s, 0.47, 0.012], 0.08, 0.058, tela, 0.03);
    tramo(c, [abre * 1.06 * s, 0.47, 0.012], [abre * 1.1 * s, 0.115, -0.006], 0.058, 0.05, tela, 0.05);
    zapato(c, [abre * 1.1 * s, 0, 0], zapatos);
  }
}
// Brazo que cuelga (va aparte para poder saludar). Origen en el hombro.
function brazo(tela, largo = true, piel = PIEL) {
  const c = new Constructor();
  tramo(c, [0, 0, 0], [-0.03, -0.26, -0.01], 0.05, 0.041, tela, 0.04);
  tramo(c, [-0.03, -0.26, -0.01], [-0.02, -0.475, 0.055], largo ? 0.041 : 0.036, largo ? 0.034 : 0.027, largo ? tela : piel, largo ? 0.05 : 0);
  mano(c, [-0.02, -0.488, 0.06], piel, -1);
  return c;
}
function otroBrazo(c, tela, largo = true) { // el izquierdo, apoyado en la cintura
  tramo(c, [0.185, hombro, 0], [0.295, 1.13, -0.05], 0.05, 0.041, tela, 0.04);
  tramo(c, [0.295, 1.13, -0.05], [0.185, 0.985, 0.075], largo ? 0.041 : 0.036, largo ? 0.034 : 0.027, largo ? tela : PIEL, largo ? 0.05 : 0);
  c.esfera(0.034, PIEL, [0.168, 0.968, 0.092], [1.15, 0.8, 1], 10);
}

const cuello = (c, r = 0.045) => c.cil(r, r + 0.005, 0.1, PIEL, [0, 1.47, -0.004], 'y', 14);

// Cada figura dice cómo se dibuja: abajo (piernas), arriba (tronco) y cara. manga y larga: el brazo que saluda.
const FIGURAS = {
  // Campesino de ruana y sombrero
  don(i) {
    const [lana, raya] = RUANAS[i].map((h) => tono(h, 0.96)); const camisa = tono('#dfe3e4');
    return {
      manga: camisa, larga: true, pantalon: tono(['#33404d', '#4a4238', '#2e3a33', '#3f3a45'][i]),
      abajo(c) { piernas(c, this.pantalon, ['#2c2119', 0, 0.55]); },
      arriba(c) {
        const vuelo = (v0, v1, a) => c.lamina((u, w) => {
          const g = u * Math.PI * 2 + Math.PI / 2; const v = v0 + (v1 - v0) * w; const abre = v ** 0.62;
          const r = 0.062 + 0.235 * abre + 0.02 * v * Math.sin(g * 9 + Math.sin(g * 2)) + 0.03 * v * Math.cos(g * 4);
          return [Math.sin(g) * r * 1.04, 1.45 - 0.075 * Math.min(1, v * 5) - v * (0.5 + 0.055 * Math.cos(g * 2) + 0.03 * Math.cos(g * 4)), Math.cos(g) * r * 0.8];
        }, 56, Math.max(2, Math.round((v1 - v0) * 18)), a);
        vuelo(0, 0.8, lana); vuelo(0.8, 0.87, raya); vuelo(0.87, 0.92, lana); vuelo(0.92, 0.965, raya); vuelo(0.965, 1, lana);
        c.aro(0.06, 0.013, lana, [0, 1.447, 0], 'y', 20); cuello(c);
      },
      cara: { pelo: i % 3 === 1 ? NEGRO : CANAS, bigote: i % 2 === 0, sombrero: tono(['#e6dcc0', '#d8cdb0', '#6b5a48', '#efe8d6'][i]), sonrisa: true },
    };
  },
  // Señora de falda, chal y moño
  dona(i) {
    const [chal, falda] = CHALES[i].map((h) => tono(h, 0.95)); const blusa = tono('#ece6da');
    return {
      manga: blusa, larga: true, pantalon: falda,
      abajo(c) {
        for (const s of [-1, 1]) { tramo(c, [0.07 * s, 0.6, 0], [0.075 * s, 0.1, -0.004], 0.05, 0.034, ['#8a6149', 0, 0.7]); zapato(c, [0.076 * s, 0, 0], ['#2a2020', 0, 0.45], A.caucho, 0.86); }
        c.lamina((u, v) => { const g = u * Math.PI * 2 + Math.PI / 2; const r = 0.13 + 0.115 * v ** 0.7 + 0.013 * v * Math.sin(g * 12); return [Math.sin(g) * r, 1.02 - 0.62 * v, Math.cos(g) * r * 0.86]; }, 60, 10, falda);
      },
      arriba(c) {
        const t = new Tronco(c, TORSO_M, 0.68); t.tela(blusa, 0.9, 1.44, 0.002, undefined, 18).tela(falda, 1.0, 1.035, 0.008, undefined, 2);
        c.lamina((u, v) => { // chal sobre los hombros, cerrado con un prendedor
          const g = 0.2 + u * (Math.PI * 2 - 0.4); const cae = 0.25 - 0.04 * Math.cos(g); const r = 0.066 + 0.148 * v ** 0.55 + 0.005 * v * Math.sin(g * 9);
          return [Math.sin(g) * r * 1.07, 1.43 - 0.03 * Math.min(1, v * 5) - v * cae, Math.cos(g) * r * 0.82];
        }, 48, 8, chal);
        c.esfera(0.016, A.laton, [0, 1.36, 0.108], [1, 1, 0.5], 10); otroBrazo(c, blusa); cuello(c, 0.04);
      },
      cara: { pelo: i % 2 ? CANAS : CASTANO, corte: 'mono', sonrisa: true },
    };
  },
  // Muchacho de gorra, camiseta y jean
  joven(i) {
    const camisa = tono(CAMISAS[i]);
    return {
      manga: camisa, larga: false, pantalon: JEAN,
      abajo(c) { piernas(c, JEAN, ['#e8e8e4', 0, 0.6]); },
      arriba(c) {
        const t = new Tronco(c, TORSO); t.tela(JEAN, 0.8, 1.0, 0.002, undefined, 10).tela(camisa, 0.93, 1.455, 0.009, (g, y) => 0.004 * Math.sin(g * 5) * Math.max(0, 1.1 - y) * 5, 22).parche(tono('#f1efe8'), -0.55, 0.55, 1.2, 1.235, 0.013);
        otroBrazo(c, camisa, false); cuello(c);
      },
      cara: { pelo: NEGRO, gorra: tono(['#27323c', '#c4301f', '#1f4e8c', '#3a5a3a'][i]), sonrisa: true },
    };
  },
  // Muchacha de chaqueta y jean
  mujer(i) {
    const saco = tono(['#3f7a86', '#a5566b', '#c08a35', '#5b6aa0'][i]); const blusa = tono('#f1ece2');
    return {
      manga: saco, larga: true, pantalon: JEAN,
      abajo(c) { piernas(c, JEAN, ['#7a3b2a', 0, 0.55], 0.078); },
      arriba(c) {
        const t = new Tronco(c, TORSO_M, 0.68); t.tela(JEAN, 0.8, 1.0, 0.002, undefined, 10).tela(blusa, 0.98, 1.44, 0.004, undefined, 16);
        c.lamina((u, v) => t.p(0.24 + u * (Math.PI * 2 - 0.48), 0.93 + v * 0.49, 0.012 + 0.006 * Math.max(0, 0.4 - v)), 36, 16, saco); // chaqueta abierta
        otroBrazo(c, saco); cuello(c, 0.039);
      },
      cara: { pelo: [CASTANO, NEGRO][i % 2], corte: i % 2 ? 'largo' : 'cola', lazo: saco, sonrisa: true },
    };
  },
};
const armar = (dibujar) => { const c = new Constructor(); dibujar(c); return c.geometria(); };

// Quienes van en la cabina: se ven desde afuera cuando manejas. Miran hacia +X, sentados.
export function crearOcupantes(camioneta) {
  const sentado = (z, dibujar) => armar(dibujar).rotateY(Math.PI / 2).translate(-0.06, -0.215, z);
  const muslos = (c, a) => { for (const s of [-1, 1]) tramo(c, [0.09 * s, 0.9, 0.02], [0.1 * s, 0.93, 0.42], 0.085, 0.062, a); };
  const chofer = new THREE.Mesh(sentado(-0.36, (c) => {
    overol(c); cabeza(c, 1.6, MECANICO); muslos(c, ['#d9701f', 0, 0.85]);
    for (const s of [-1, 1]) { const codo = [0.255 * s, 1.13, 0.17]; const puño = [0.155 * s, 1.2, 0.4]; tramo(c, [0.188 * s, 1.35, 0], codo, 0.054, 0.045, ['#d9701f', 0, 0.85], 0.04); tramo(c, codo, puño, 0.045, 0.036, ['#d9701f', 0, 0.85], 0.04); c.esfera(0.036, PIEL, [0.148 * s, 1.215, 0.43], [0.9, 0.9, 1.1], 10); }
  }), mat.base);
  const pasajero = new THREE.Mesh(new THREE.BufferGeometry(), mat.base); const hechas = {};
  for (const m of [chofer, pasajero]) { m.visible = false; m.raycast = () => {}; camioneta.add(m); }
  let lleva = false; const v = new THREE.Vector3();
  return {
    // figura: a quién llevas al lado (null = vas solo)
    subir(figura, i = 0) {
      lleva = Boolean(figura); if (!lleva) return;
      const f = FIGURAS[figura](i % 4);
      pasajero.geometry = hechas[`${figura}${i % 4}`] ||= sentado(0.36, (c) => { f.arriba(c); cabeza(c, 1.587, f.cara); muslos(c, f.pantalon); });
    },
    // Adentro no se dibujan: la cámara son los ojos del conductor.
    ver(si, camara) {
      const lejos = si && camioneta.worldToLocal(v.copy(camara)).distanceTo(OJO) > 1.1;
      chofer.visible = lejos; pasajero.visible = lejos && lleva;
    },
  };
}
const OJO = new THREE.Vector3(...OJOS);

export function crearCliente(escena) {
  const m = new THREE.Mesh(new THREE.BufferGeometry(), mat.base); const cara = new THREE.Mesh(m.geometry, mat.base); const br = new THREE.Mesh(m.geometry, mat.base);
  cara.position.y = ALTO_CARA; br.position.set(-0.178, hombro, 0);
  cara.raycast = br.raycast = () => {};
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), mat.sombra);
  sombra.rotation.x = -Math.PI / 2; sombra.position.y = 0.012; sombra.renderOrder = 2; sombra.raycast = () => {};
  m.add(cara, br, sombra); escena.add(m);
  m.userData = { clase: 'cliente', id: 'cliente', partes: [cara, br], alto: 1.95 }; // alto: dónde va la señal, por encima del sombrero
  const hechas = {};
  // figura: don, dona, joven o mujer. i: qué ropa le toca
  m.vestir = (figura = 'don', i = 0) => {
    const clave = `${figura}${i % 4}`;
    if (!hechas[clave]) { const f = FIGURAS[figura](i % 4); hechas[clave] = [armar((c) => { f.abajo(c); f.arriba(c); }), armar((c) => cabeza(c, 0.115, f.cara)), brazo(f.manga, f.larga).geometria()]; }
    [m.geometry, cara.geometry, br.geometry] = hechas[clave];
  };
  const v = new THREE.Vector3(); let alza = 0;
  // Te mira, respira y, si saluda, levanta el brazo.
  m.animar = (dt, tiempo, ojos, saluda) => {
    if (!m.visible) return;
    m.worldToLocal(v.copy(ojos));
    const giro = THREE.MathUtils.clamp(Math.atan2(v.x, v.z), -1.1, 1.1); const k = 1 - Math.exp(-dt * 5);
    cara.rotation.y += (giro - cara.rotation.y) * k; cara.rotation.x = Math.sin(tiempo * 1.7) * 0.02;
    cara.position.y = ALTO_CARA + Math.sin(tiempo * 1.9) * 0.003;
    alza += ((saluda ? 1 : 0) - alza) * k;
    br.rotation.set(-0.25 * alza, 0, -(2.55 + Math.sin(tiempo * 7) * 0.26) * alza - 0.05);
  };
  m.vestir();
  return m;
}
