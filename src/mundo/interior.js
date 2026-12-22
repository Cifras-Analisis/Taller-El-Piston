// Lo que trabaja adentro del motor: cigüeñal, bielas, pistones, levas, válvulas, piñones, bomba de aceite y ruedas del turbo.
// Todo va amarrado, como en el motor de verdad: dos vueltas del cigüeñal hacen los cuatro tiempos, en el orden 1-3-4-2.
// Proporciones del manual del 4JB1: pistón de 93 mm y recorrido de 102 mm. Los detalles son esquemáticos.
import * as THREE from 'three';
import { Constructor, A } from '../nucleo/constructor.js';
import { mat } from '../nucleo/materiales.js';
import { pinon, engrana, poleaCiguenal, ruedaTurbo, silueta, extruir, formaBalancin, resorte, rotorTrocoide, TROCOIDE, PINONES, CILINDROS, VALV } from './mecanica.js';

const G = Math.PI / 2; const VUELTA = Math.PI * 2; const grados = (g) => (g * Math.PI) / 180;
const DESFASE = [0, 540, 180, 360];                  // cuántos grados después del 1 trabaja cada cilindro
const EJE = PINONES.ciguenal.y; const R = 0.051; const L = 0.177; // centro del cigüeñal, codo (medio recorrido) y largo de la biela
const TECHO = 0.861; const CORONA = 0.05;            // hasta dónde sube el pistón, y de su pasador a su cara de arriba
const LEVA = { y: PINONES.levas.y, z: PINONES.levas.z, r: 0.0155, sube: 0.0082 };
const EMPUJE = new THREE.Vector3(0, 0.9867, -0.1628); // hacia dónde empujan las levas: por ahí va la varilla
const ABRE = [[252, 122], [466, 122]];               // válvula de escape y de admisión: cuándo están más abiertas y cuánto duran (grados)
const FRENTE = 0.305;                                // dónde van los piñones de adelante
// En qué grado del cilindro 1 empieza cada tiempo
export const TIEMPOS = { fuerza: 0, escape: 180, admision: 360, compresion: 540 };

const FORJA = ['#737b82', 0.8, 0.42]; const PULIDO = ['#c3cacf', 0.95, 0.2]; const ALU = ['#c0c7cb', 0.85, 0.3]; const BRONCE = ['#a9814a', 0.85, 0.35]; const HUECO = ['#15181b', 0, 0.9];
const EX = new THREE.Vector3(1, 0, 0); const EY = new THREE.Vector3(0, 1, 0);
const vuelta = (g) => ((g % 720) + 720) % 720;

// Cuánto abre una válvula (0 a 1) con el cilindro en el grado g
function abierta(g, [centro, dura]) { const d = Math.abs(((g - centro + 1080) % 720) - 360); return d < dura ? Math.cos((d / dura) * G) ** 2 : 0; }

// Altura del pasador del pistón sobre el cigüeñal, en el ángulo g
const altura = (g) => R * Math.cos(g) + Math.sqrt(L * L - (R * Math.sin(g)) ** 2);

// ---------- Piezas ----------
function ciguenal() {
  const c = new Constructor(); const alma = [];
  for (let i = 0; i <= 14; i++) { const a = grados(-105 + (i / 14) * 210); alma.push([R + Math.cos(a) * 0.035, Math.sin(a) * 0.035]); } // redondea el codo
  for (let i = 0; i <= 18; i++) { const a = grados(112 + (i / 18) * 136); alma.push([Math.cos(a) * 0.08, Math.sin(a) * 0.08]); }           // contrapeso
  const brazo = extruir(silueta(alma), 0.019, 0.003);
  for (const x of [0.28, 0.14, 0, -0.14, -0.28]) c.cil(0.032, 0.032, 0.062, PULIDO, [x, 0, 0], 'x', 28);
  CILINDROS.forEach((x, i) => {
    const g = i % 3 ? Math.PI : 0; // 1 y 4 arriba cuando 2 y 3 están abajo
    c.cil(0.0265, 0.0265, 0.036, PULIDO, [x, Math.cos(g) * R, 0], 'x', 26);
    for (const s of [-1, 1]) { c.agregar(brazo, FORJA, [x + s * 0.0275, 0, 0], [g, 0, 0]); c.cil(0.004, 0.004, 0.0008, HUECO, [x + s * 0.0145, Math.cos(g) * (R + 0.0262), 0], 'x', 8); }
  });
  c.cil(0.02, 0.02, 0.11, PULIDO, [0.35, 0, 0], 'x', 20).cil(0.043, 0.043, 0.03, PULIDO, [-0.312, 0, 0], 'x', 30); // punta y brida del volante
  for (let i = 0; i < 6; i++) { const a = (i / 6) * VUELTA; c.cil(0.0058, 0.0058, 0.002, HUECO, [-0.3275, Math.cos(a) * 0.03, Math.sin(a) * 0.03], 'x', 10); }
  pinon(c, PINONES.ciguenal, 0.022, [FRENTE, 0, 0], PULIDO, 0.021);
  return c.malla();
}

function piston() {
  const c = new Constructor();
  // De afuera hacia el centro: falda, ranuras de los anillos y la taza donde se quema el ACPM
  c.torno([[0.041, -0.03], [0.041, -0.036], [0.0455, -0.036], [0.0458, -0.02], [0.0456, 0.0215], [0.0432, 0.0216], [0.0432, 0.0252], [0.0455, 0.0253], [0.0455, 0.0285], [0.0432, 0.0286], [0.0432, 0.0318], [0.0454, 0.0319], [0.0454, 0.0362], [0.0432, 0.0363], [0.0432, 0.0395], [0.0452, 0.0396], [0.0452, CORONA], [0.0262, CORONA], [0.0245, 0.0465], [0.0255, 0.036], [0.019, 0.0312], [0.009, 0.0355], [0, 0.0385]], ALU, [0, 0, 0], 'y', 34);
  for (const y of [0.0234, 0.0302, 0.0379]) c.torno([[0.0432, -0.0014], [0.0463, -0.0014], [0.0463, 0.0014], [0.0432, 0.0014]], ['#4e565d', 0.9, 0.3], [0, y, 0], 'y', 34);
  c.cil(0.0412, 0.0412, 0.002, ALU, [0, 0.0205, 0], 'y', 30); // por debajo es hueco hasta aquí
  for (const s of [-1, 1]) c.cil(0.0165, 0.0165, 0.004, PULIDO, [s * 0.0445, 0, 0], 'x', 20).cil(0.0095, 0.0095, 0.0045, ['#23282c', 0.3, 0.7], [s * 0.0445, 0, 0], 'x', 16); // puntas del pasador
  return c.geometria();
}

function biela() {
  const c = new Constructor(); const aro = (y, r, h, ancho) => c.torno([[h, -ancho / 2], [r, -ancho / 2], [r, ancho / 2], [h, ancho / 2], [h, -ancho / 2]], FORJA, [0, y, 0], 'x', 28);
  aro(0, 0.0232, 0.0165, 0.03); aro(-L, 0.0375, 0.0272, 0.031);
  c.torno([[0.0148, -0.0153], [0.0172, -0.0153], [0.0172, 0.0153], [0.0148, 0.0153]], BRONCE, [0, 0, 0], 'x', 22); // buje de bronce
  c.torno([[0.0262, -0.0156], [0.028, -0.0156], [0.028, 0.0156], [0.0262, 0.0156]], ['#b9bfc3', 0.9, 0.25], [0, -L, 0], 'x', 26); // casquetes
  c.agregar(extruir(silueta([[-0.018, -0.0125], [-L + 0.03, -0.0165], [-L + 0.03, 0.0165], [-0.018, 0.0125]]), 0.0085, 0.0015), FORJA); // el alma delgada…
  for (const s of [-1, 1]) c.barra([0, -0.018, s * 0.0118], [0, -L + 0.032, s * 0.0158], 0.018, 0.0052, FORJA); // …y sus dos nervios: por eso se ve como una I
  for (const s of [-1, 1]) c.cil(0.0082, 0.0082, 0.056, FORJA, [0, -L + 0.002, s * 0.0345], 'y', 12).cil(0.0068, 0.0068, 0.009, PULIDO, [0, -L - 0.03, s * 0.0345], 'y', 6);
  c.caja(0.0318, 0.0012, 0.086, ['#2a2f34', 0.4, 0.6], [0, -L, 0]); // por aquí se parte para poder montarla
  return c.geometria();
}

function arbolDeLevas(fase) {
  const c = new Constructor().cil(0.0115, 0.0115, 0.56, FORJA, [0.01, 0, 0], 'x', 18);
  for (const x of [0.262, 0.14, 0, -0.14, -0.262]) c.cil(0.021, 0.021, 0.022, PULIDO, [x, 0, 0], 'x', 26);
  const empuja = Math.atan2(EMPUJE.z, EMPUJE.y);
  CILINDROS.forEach((x, i) => ABRE.forEach(([centro, dura], v) => {
    const nariz = empuja + grados(DESFASE[i] + centro) / 2 - fase; const p = []; // hacia dónde apunta la barriga de la leva para empujar justo a tiempo
    for (let k = 0; k < 40; k++) { const a = (k / 40) * VUELTA - Math.PI; const g = (Math.abs(a) * 360) / Math.PI; const r = LEVA.r + (g < dura ? LEVA.sube * Math.cos((g / dura) * G) ** 2 : 0); p.push([Math.cos(a + nariz) * r, Math.sin(a + nariz) * r]); }
    c.agregar(extruir(silueta(p), 0.015, 0.001), PULIDO, [x + VALV.x[v], 0, 0]);
  }));
  pinon(c, PINONES.levas, 0.02, [FRENTE, 0, 0], FORJA, 0.018, 6);
  return c.malla();
}

function ejeDelTurbo() {
  const c = new Constructor().cil(0.0052, 0.0052, 0.15, PULIDO, [0.02, 0, 0], 'x', 14);
  ruedaTurbo(c, 0.064, 0.031, 0.026, 12, 1, ALU); ruedaTurbo(c, -0.04, 0.032, 0.022, 11, -1, ['#6d5648', 0.7, 0.45]);
  c.cil(0.0052, 0.0052, 0.009, PULIDO, [0.0965, 0, 0], 'x', 6);
  return c.malla();
}

export class Interior {
  constructor(motor) {
    this.grupo = new THREE.Group(); motor.add(this.grupo); this.th = 40; this.todo = false; this.tiempo = null; this.espera = 0;
    const fija = (m) => { m.raycast = () => {}; m.frustumCulled = false; this.grupo.add(m); return m; };
    const varias = (geo, n, material = mat.base) => fija(new THREE.InstancedMesh(geo, material, n));

    // Piñones de adelante. Cada uno arranca corrido lo justo para que sus dientes entren en los del otro.
    const P = PINONES; const fA = engrana(P.ciguenal, 0, P.locoA); const fL = engrana(P.locoA, fA, P.levas); const fB = engrana(P.locoA, fA, P.locoB); const fI = engrana(P.locoB, fB, P.bomba);
    const suelto = (p, ventanas) => { const c = new Constructor(); pinon(c, p, 0.02, [0, 0, 0], FORJA, 0.018, ventanas); c.cil(0.0185, 0.0185, 0.03, PULIDO, [0, 0, 0], 'x', 20); const m = fija(c.malla()); m.position.set(FRENTE, p.y, p.z); return m; };
    this.ciguenal = fija(ciguenal()); this.ciguenal.position.y = EJE;
    const po = poleaCiguenal(new Constructor(), [0, 0, 0]); for (let i = 0; i < 5; i++) { const a = (i / 5) * VUELTA; po.cil(0.007, 0.007, 0.002, HUECO, [0.0145, Math.cos(a) * 0.05, Math.sin(a) * 0.05], 'x', 12); }
    this.polea = fija(po.caja(0.003, 0.012, 0.004, A.amarillo, [0.018, 0.071, 0]).malla()); this.polea.position.set(0.4, EJE, 0); // la rayita amarilla deja ver cómo gira
    this.levas = fija(arbolDeLevas(fL)); this.levas.position.set(0, LEVA.y, LEVA.z);
    this.locoA = suelto(P.locoA, 0); this.locoB = suelto(P.locoB, 5); this.pBomba = suelto(P.bomba, 6);
    this.gira = [[this.ciguenal, -1, 0], [this.polea, -1, 0], [this.levas, -0.5, fL], [this.locoA, 24 / 36, fA], [this.locoB, -24 / 38, fB], [this.pBomba, 0.5, fI]]; // cuánto gira cada uno por cada vuelta del cigüeñal

    this.pistones = varias(piston(), 4); this.bielas = varias(biela(), 4);
    const v = new Constructor().torno([[0, 0], [0.0175, 0.0006], [0.0182, 0.0035], [0.0085, 0.0092], [0.0036, 0.019], [0.0036, 0.128], [0, 0.129]], ['#b7a79a', 0.85, 0.3], [0, 0, 0], 'y', 22)
      .torno([[0.0036, 0.119], [0.0118, 0.119], [0.0118, 0.1235], [0.006, 0.126], [0.0036, 0.126]], PULIDO, [0, 0, 0], 'y', 20);
    this.valvulas = varias(v.geometria(), 8); this.resortes = varias(resorte().geometria(), 8); this.balancines = varias(formaBalancin().geometria(), 8);
    const em = new Constructor().torno([[0, 0], [0.0125, 0.0008], [0.0125, 0.034], [0.0095, 0.036], [0, 0.03]], PULIDO, [0, 0, 0], 'y', 20).cil(0.0042, 0.0042, 0.286, ['#9aa3aa', 0.9, 0.3], [0, 0.166, 0], 'y', 10).esfera(0.0058, PULIDO, [0, 0.309, 0], [1, 1, 1], 10);
    this.empujadores = varias(em.geometria(), 8);
    this.barra = fija(new Constructor().cil(0.0105, 0.0105, 0.5, A.acero, [0, VALV.eje.y, VALV.eje.z], 'x', 18).malla());

    // Lo que hay dentro de cada cilindro: aire, fuego o humo. Y el ACPM rociado cuando el pistón llega arriba.
    this.gases = varias(new THREE.CylinderGeometry(0.0452, 0.0452, 1, 28).translate(0, 0.5, 0), 4, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false })); this.gases.renderOrder = 3;
    for (let i = 0; i < 4; i++) this.gases.setColorAt(i, new THREE.Color(1, 1, 1));
    const chorro = new Constructor();
    for (let i = 0; i < 5; i++) { const a = (i / 5) * VUELTA; chorro.agregar(new THREE.ConeGeometry(0.0032, 0.024, 7).translate(0, -0.012, 0), ['#ffe9a0', 0, 1], [0, 0, 0], [Math.cos(a) * 1.15, 0, Math.sin(a) * 1.15]); }
    this.neblina = varias(chorro.geometria(), 4, new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.85, toneMapped: false })); this.neblina.renderOrder = 4;

    this.turbo = fija(ejeDelTurbo()); this.turbo.position.set(0.012, 0.93, 0.302);
    const ag = new Constructor().cil(0.0095, 0.0095, 0.1, PULIDO, [0.37, 0, 0], 'x', 14).cil(0.037, 0.037, 0.004, ALU, [0.352, 0, 0], 'x', 28);
    for (let i = 0; i < 7; i++) { const w = (i / 7) * VUELTA; ag.lamina((u, k) => { const q = 0.012 + 0.0245 * u; const g = w - u * 0.9; return [0.336 + 0.014 * k, Math.cos(g) * q, Math.sin(g) * q]; }, 6, 1, ALU); }
    this.agua = fija(ag.malla()); this.agua.position.set(0, 0.8, 0);
    const T = TROCOIDE; const rotor = (afuera, a) => { const m = fija(new Constructor().agregar(rotorTrocoide(afuera), a).malla()); m.position.set(T.x + (afuera ? 0 : T.e), T.y, T.z); return m; };
    this.anillo = rotor(true, ['#8d6f3c', 0.85, 0.35]); this.estrella = rotor(false, PULIDO);

    // El refrigerante que rodea los cilindros, por dentro del bloque
    const ca = new Constructor(); for (const x of CILINDROS) ca.torno([[0.0535, 0.72], [0.0675, 0.722], [0.0675, 0.846], [0.0535, 0.848]], ['#2fbf7c', 0, 1], [x, 0, 0], 'y', 30);
    this.camisas = fija(ca.malla([0, 0, 0], new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false }))); this.camisas.renderOrder = 2;

    // Partes con nombre: se pueden resaltar mientras lo demás queda de vidrio
    this.partes = {
      ciguenal: [this.ciguenal, this.bielas], polea: [this.polea], pistones: [this.pistones, this.bielas, this.gases, this.neblina], levas: [this.levas, this.empujadores], pinones: [this.ciguenal, this.levas, this.locoA, this.locoB, this.pBomba],
      balancines: [this.valvulas, this.resortes, this.balancines, this.barra, this.empujadores], turbo: [this.turbo], 'bomba-agua': [this.agua], 'bomba-aceite': [this.anillo, this.estrella],
    };
    this.abajo = [this.ciguenal, this.pistones, this.bielas, this.levas]; // lo que también se ve por debajo cuando no está el cárter
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.p = new THREE.Vector3(); this.e = new THREE.Vector3(); this.col = new THREE.Color(); this.col2 = new THREE.Color();
    this.poner(this.th); this.ver(false);
  }

  // todo: el motor de vidrio, con todo en movimiento. Si no, solo lo que se alcanza a ver al quitar el cárter.
  ver(todo, sinCarter = false) {
    this.todo = todo; this.grupo.visible = todo || sinCarter;
    for (const m of this.grupo.children) { m.visible = todo || this.abajo.includes(m); if (!todo && m.material === mat.interior) m.material = mat.base; }
    if (!todo) { this.tiempo = null; this.poner(40); }
  }

  // Cuáles se ven de metal y cuáles de vidrio. Sin lista, todas de metal. extra: 'fuego' y 'agua'
  destacar(ids, extra = []) {
    const si = ids && new Set(ids.flatMap((id) => this.partes[id] || []));
    for (const m of this.grupo.children) if (m.material === mat.base || m.material === mat.interior) m.material = !si || si.has(m) ? mat.base : mat.interior;
    this.gases.visible = this.neblina.visible = extra.includes('fuego'); this.camisas.visible = extra.includes('agua');
  }

  // Gira el cigüeñal hasta el grado th. Cada 720 (dos vueltas) se repiten los cuatro tiempos.
  poner(th) {
    const { m4, q, p, e } = this; this.th = th; const uno = (malla, i) => { malla.setMatrixAt(i, m4.compose(p, q, e)); malla.instanceMatrix.needsUpdate = true; };
    for (const [m, razon, fase] of this.gira) m.rotation.x = grados(th) * razon + fase;
    CILINDROS.forEach((x, i) => {
      const g = vuelta(th - DESFASE[i]); const w = grados(g); const y = EJE + altura(w);
      q.identity(); e.set(1, 1, 1); p.set(x, y, 0); uno(this.pistones, i);
      q.setFromAxisAngle(EX, Math.asin((R * Math.sin(w)) / L)); uno(this.bielas, i);
      ABRE.forEach((ab, v) => {
        const k = abierta(g, ab); const n = i * 2 + v; const vx = x + VALV.x[v]; const baja = k * VALV.abre;
        q.identity(); p.set(vx, TECHO - baja, VALV.z); uno(this.valvulas, n);
        p.set(vx, VALV.asiento, VALV.z); e.set(1, 1 - baja / VALV.alto, 1); uno(this.resortes, n); e.set(1, 1, 1);
        q.setFromAxisAngle(EX, -baja / (VALV.eje.z - VALV.z)); p.set(vx, VALV.eje.y, VALV.eje.z); uno(this.balancines, n);
        q.setFromUnitVectors(EY, EMPUJE); p.set(vx, LEVA.y, LEVA.z).addScaledVector(EMPUJE, LEVA.r + k * LEVA.sube); uno(this.empujadores, n);
      });
      this.#gas(i, x, g, y + CORONA);
    });
    this.gases.instanceColor.needsUpdate = true;
  }

  // Color de lo que hay en el cilindro según el tiempo en el que va
  #gas(i, x, g, piso) {
    const { m4, q, p, e, col, col2 } = this; q.identity(); p.set(x, piso - 0.012, 0); e.set(1, Math.max(0.004, TECHO - piso + 0.012), 1); this.gases.setMatrixAt(i, m4.compose(p, q, e)); this.gases.instanceMatrix.needsUpdate = true;
    if (g < 180) col.set(0xffc22e).lerp(col2.set(0xd6431a), Math.min(1, g / 90)).lerp(col2.set(0x7a5a50), Math.max(0, (g - 90) / 90));
    else if (g < 360) col.set(0x7a6d68);
    else if (g < 540) col.set(0x4fb0ff);
    else col.set(0x4fb0ff).lerp(col2.set(0xd9a2ff), (g - 540) / 180);
    this.gases.setColorAt(i, col);
    const k = g > 700 ? (g - 700) / 20 : g < 30 ? 1 - g / 30 : 0; p.set(x, TECHO + 0.002, 0); e.setScalar(Math.max(0.0001, k)); this.neblina.setMatrixAt(i, m4.compose(p, q, e)); this.neblina.instanceMatrix.needsUpdate = true;
  }

  // vel: grados por segundo. Con "tiempo", repite solo ese tiempo del cilindro 1 para mirarlo con calma.
  actualizar(dt, vel = 130) {
    this.turbo.rotation.x += dt * 13; this.agua.rotation.x -= grados(vel) * dt * 1.3; this.estrella.rotation.y += dt * 1.5; this.anillo.rotation.y += dt * 1.2; // el anillo gira 4 vueltas por cada 5 de la estrella
    if (!this.tiempo) { this.poner((this.th + vel * dt) % (720 * 57)); return; } // 57 ciclos: ahí vuelven a coincidir todos los dientes
    const de = TIEMPOS[this.tiempo]; let k = this.th - de;
    if (this.espera > 0) { this.espera -= dt; if (this.espera <= 0) this.poner(de + 0.01); return; }
    k = Math.min(179.9, k + 78 * dt); this.poner(de + k); if (k >= 179.9) this.espera = 0.9;
  }

  // Quédate en un tiempo: 'admision', 'compresion', 'fuerza' o 'escape'. null: que siga girando.
  repetir(tiempo) { this.tiempo = tiempo || null; this.espera = 0; if (tiempo) this.poner(TIEMPOS[tiempo] + 0.01); }
}
