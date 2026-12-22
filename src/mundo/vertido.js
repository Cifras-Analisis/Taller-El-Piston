// Echar un líquido en el 3D: el galón que se inclina, el chorro, el embudo que se va llenando y la jeringa que saca lo que sobra.
// Aquí no hay niveles ni reglas: eso está en juego/llenado.js.
import * as THREE from 'three';
import { Constructor, A } from '../nucleo/constructor.js';
import { mat } from '../nucleo/materiales.js';
import { Trozo } from './trozos.js';

const TONO = { aceite: 0xb06a0c, refrigerante: 0x2c9a55, acpm: 0xd6a23e };
const SUBE = new THREE.Vector3(0, 1, 0);
const VUELTA = Math.PI * 2;
// Puntos del galón en sus propias medidas: ver galon() en muebles.js
const GALON = { boca: new THREE.Vector3(0.0468, 0.136, 0), asa: new THREE.Vector3(-0.028, 0.121, 0), fondo: new THREE.Vector3(0.02, -0.122, 0) };
const ANILLOS = 10; const LADOS = 8; // del chorro
const TUBO = { de: 0.072, largo: 0.15, r: 0.0205 }; // por dentro de la jeringa

const X = new THREE.Vector3(); const Y = new THREE.Vector3(); const Z = new THREE.Vector3(); const P = new THREE.Vector3(); const V = new THREE.Vector3(); const M = new THREE.Matrix4();

function moldeChorro() {
  const n = (ANILLOS + 1) * (LADOS + 1); const normal = new Float32Array(n * 3); const idx = [];
  for (let i = 0, k = 0; i <= ANILLOS; i++) for (let j = 0; j <= LADOS; j++, k += 3) {
    const w = (j / LADOS) * VUELTA; normal[k] = Math.cos(w); normal[k + 2] = Math.sin(w);
    if (i < ANILLOS && j < LADOS) { const a = k / 3; const b = a + LADOS + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  const g = new THREE.BufferGeometry().setIndex(idx);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  return g;
}

// Jeringa grande con manguerita. El origen es por donde chupa y queda a lo largo de Y.
function crearJeringa() {
  const { de, largo, r } = TUBO; const fin = de + largo;
  const c = new Constructor().tubo([[0, -0.2, 0], [0, -0.05, 0], [0, 0.055, 0]], 0.0036, ['#8fa3ad', 0, 0.3], 10).torno([[0.004, 0.045], [0.0075, 0.05], [0.0085, 0.062], [0.0235, 0.068], [0.0245, 0.074], [0.022, 0.076]], A.azul, [0, 0, 0], 'y', 24);
  c.aro(0.0232, 0.0022, A.azul, [0, fin, 0], 'y', 26).caja(0.085, 0.006, 0.026, A.azul, [0, fin + 0.002, 0], [0, 0, 0], 0.0025);
  for (let i = 1; i < 6; i++) c.lamina((u, v) => { const w = u * (i % 2 ? 1.1 : 1.8); return [Math.sin(w) * 0.0228, de + (largo * i) / 6 + v * 0.0014, Math.cos(w) * 0.0228]; }, 8, 1, A.negro); // rayitas de medida
  const e = new Constructor().cil(r, r, 0.008, A.negro, [0, 0.004, 0], 'y', 22).cil(0.0052, 0.0052, largo + 0.05, A.blanco, [0, largo / 2 + 0.028, 0], 'y', 12).capsula([-0.034, largo + 0.056, 0], [0.034, largo + 0.056, 0], 0.0085, A.blanco, 12);
  const g = new THREE.Group(); const lleno = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 22).translate(0, 0.5, 0), mat.liquido); lleno.position.y = de;
  const vaso = new THREE.Mesh(new THREE.CylinderGeometry(0.0232, 0.0232, largo, 24, 1, true).translate(0, de + largo / 2, 0), mat.vidrioMotor); const embolo = e.malla();
  g.add(c.malla(), embolo, lleno, vaso); g.traverse((o) => { o.raycast = () => {}; }); g.userData = { embolo, lleno }; g.visible = false;
  return g;
}

export class Vertido {
  constructor(mundo) {
    this.mundo = mundo; this.puesto = false;
    const malla = (geo) => { const m = new THREE.Mesh(geo, mat.liquido); m.visible = false; m.frustumCulled = false; m.raycast = () => {}; mundo.escena.add(m); return m; };
    this.chorro = malla(moldeChorro());
    this.espejo = malla(new THREE.CircleGeometry(1, 30).rotateX(-Math.PI / 2)); // superficie del líquido
    this.jeringa = crearJeringa(); mundo.escena.add(this.jeringa);
  }

  // galon: qué se echa · embudo: si se usa · boca: punto del mundo · eje: hacia dónde abre esa boca · hacia: para qué lado se voltea el galón
  poner({ galon, embudo, boca, eje, hacia, liquido }) {
    const { herramientas, escena } = this.mundo; mat.liquido.color.set(TONO[liquido]); this.puesto = true;
    Object.assign(this, { boca: boca.clone(), eje: eje.clone(), hacia: hacia.clone(), galon: herramientas[galon], embudo: embudo ? herramientas.embudo : null, labio: new THREE.Vector3() });
    this.tapa = Trozo.de(this.galon, this.galon.geometry.userData.trozos.tapa); this.tapa.esconder();
    for (const m of [this.galon, this.embudo]) if (m) { escena.add(m); m.scale.setScalar(1); m.visible = true; }
    if (this.embudo) { this.embudo.quaternion.setFromUnitVectors(SUBE, eje); this.embudo.position.copy(boca).addScaledVector(eje, 0.04); }
    this.inclinar(0); this.fluir(0, 0);
  }

  // k: 0 derecho … 1 volteado del todo
  inclinar(k) {
    const a = k * 1.95; const c = Math.cos(a); const s = Math.sin(a); const { hacia, galon: g } = this;
    X.copy(hacia).multiplyScalar(c).addScaledVector(SUBE, -s); Y.copy(hacia).multiplyScalar(s).addScaledVector(SUBE, c); Z.crossVectors(X, Y);
    g.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
    P.copy(this.boca).addScaledVector(this.eje, this.embudo ? 0.14 : 0.01).addScaledVector(SUBE, 0.095 - 0.045 * k).addScaledVector(hacia, 0.1 * k - 0.125);
    g.position.copy(P).sub(V.copy(GALON.boca).applyQuaternion(g.quaternion)); this.labio.copy(P).addScaledVector(X, 0.02);
  }

  // Por dónde se agarra: el asa y el fondo, con el rumbo del asa y hacia dónde mira el fondo
  get agarres() {
    const { position: p, quaternion: q } = this.galon; const en = (v) => v.clone().applyQuaternion(q).add(p);
    return { asa: en(GALON.asa), largo: new THREE.Vector3(1, 0, 0).applyQuaternion(q), fondo: en(GALON.fondo), abajo: new THREE.Vector3(0, -1, 0).applyQuaternion(q) };
  }

  // f: cuánto sale del galón · lleno: qué tan lleno está el embudo (los dos de 0 a 1)
  fluir(f, lleno) {
    const cae = P.copy(this.boca); this.espejo.visible = Boolean(this.embudo) && lleno > 0.01;
    if (this.embudo) {
      const y = 0.01 + 0.078 * lleno; cae.copy(this.embudo.position).addScaledVector(this.eje, y);
      this.espejo.position.copy(cae); this.espejo.quaternion.copy(this.embudo.quaternion); this.espejo.scale.setScalar(Math.min(0.0715, 0.0125 + (y - 0.004) * 0.8));
    }
    this.chorro.visible = f > 0.01; if (this.chorro.visible) this.#hilo(this.labio, cae, 0.003 + 0.0055 * f);
  }

  // Chorro de "a" hasta "b": sale acostado, se dobla al caer y se adelgaza
  #hilo(a, b, r) {
    const { position: p } = this.chorro.geometry.attributes; let k = 0;
    for (let i = 0; i <= ANILLOS; i++) {
      const s = i / ANILLOS; const x = a.x + (b.x - a.x) * s; const y = a.y + (b.y - a.y) * s * s; const z = a.z + (b.z - a.z) * s; const g = r * (1 - 0.4 * s);
      for (let j = 0; j <= LADOS; j++, k++) { const w = (j / LADOS) * VUELTA; p.setXYZ(k, x + Math.cos(w) * g, y, z + Math.sin(w) * g); }
    }
    p.needsUpdate = true;
  }

  // Quita de la vista el galón y el embudo. nivel: a qué altura de la boca se ve el líquido, en metros (sin él, no se ve)
  descubrir(nivel) {
    this.chorro.visible = false; for (const m of [this.galon, this.embudo]) if (m) m.visible = false;
    this.espejo.visible = nivel !== undefined; if (nivel === undefined) return;
    this.espejo.position.copy(this.boca).addScaledVector(SUBE, nivel); this.espejo.quaternion.identity(); this.espejo.scale.setScalar(0.0215);
  }

  // Jeringa puesta: chupa por "base" y queda hacia "eje"
  ponerJeringa(base, eje) { const j = this.jeringa; j.visible = true; j.position.copy(base); j.quaternion.setFromUnitVectors(SUBE, eje); this.chupar(0); }

  // k: 0 vacía … 1 llena
  chupar(k) { const { embolo, lleno } = this.jeringa.userData; embolo.position.y = TUBO.de + TUBO.largo * k; lleno.scale.y = Math.max(0.001, TUBO.largo * k); }

  get embolo() { this.jeringa.updateWorldMatrix(true, true); return this.jeringa.userData.embolo.localToWorld(new THREE.Vector3(0, TUBO.largo + 0.056, 0)); }

  get cuello() { return this.jeringa.localToWorld(new THREE.Vector3(0, 0.045, 0)); }

  get largo() { return TUBO.largo; }

  // Guarda todo. Devuelve true si había algo puesto: el galón y el embudo vuelven al cinturón.
  quitar() {
    const habia = this.puesto; this.puesto = false; this.tapa?.volver(); this.tapa = null;
    for (const m of [this.chorro, this.espejo, this.jeringa]) m.visible = false;
    return habia;
  }
}
