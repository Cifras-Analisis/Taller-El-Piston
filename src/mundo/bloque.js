// Bloque y culata: la fundición del motor. El bloque es hueco de verdad: sin el cárter se ven el cigüeñal, las bielas y los pistones.
// La distribución de afuera se copió de una foto real; las formas son esquemáticas: verificar en manual de taller Isuzu 4JB1T.
import * as THREE from 'three';
import { Constructor, A } from '../nucleo/constructor.js';
import { extruir, silueta, abrazo, poleaCiguenal, PINONES, CILINDROS, VALV, TROCOIDE } from './mecanica.js';

const HIERRO = ['#41474c', 0.6, 0.6]; const ADENTRO = ['#565d62', 0.55, 0.6]; const CULATA = ['#5b6166', 0.65, 0.55]; const LISO = ['#9aa2a8', 0.85, 0.3];
const FUNDIDO = ['#858b8d', 0.75, 0.42]; const COBRE = ['#79583f', 0.85, 0.36]; const PERNO = ['#c9cdb9', 0.9, 0.32]; const TUERCA = ['#9da5ab', 0.9, 0.3];

// Pared del bloque, de abajo hacia arriba: [y, z]. A la derecha se abomba porque ahí adentro va el árbol de levas.
const DER = [[0.505, 0.15], [0.519, 0.15], [0.524, 0.1385], [0.57, 0.138], [0.615, 0.142], [0.66, 0.1455], [0.7, 0.141], [0.735, 0.1345], [0.85, 0.135], [0.858, 0.133]];
const DER_ADENTRO = [[0.505, 0.122], [0.6, 0.124], [0.645, 0.1355], [0.68, 0.134], [0.705, 0.122], [0.846, 0.121]];
const IZQ = [[0.505, -0.15], [0.519, -0.15], [0.524, -0.1385], [0.6, -0.1365], [0.735, -0.1345], [0.85, -0.135], [0.858, -0.133]];
const IZQ_ADENTRO = [[0.505, -0.122], [0.7, -0.121], [0.846, -0.121]];
const U = (gordo = 0, fondo) => { // la U al revés que forman las dos paredes. Con fondo, solo el nervio que las abraza por fuera
  const crece = (l, d) => l.map(([y, z]) => [y, z + Math.sign(z) * d]);
  return silueta([...crece(DER, gordo), ...crece([...IZQ].reverse(), gordo), ...(fondo ? crece(IZQ, -fondo) : IZQ_ADENTRO), ...(fondo ? crece([...DER].reverse(), -fondo) : [...DER_ADENTRO].reverse())]);
};

function bloque() {
  const b = new Constructor(); const lleno = [...DER, ...[...IZQ].reverse()]; const C = PINONES.ciguenal;
  b.agregar(extruir(U(), 0.56, 0.003), HIERRO);
  for (const x of [0.273, -0.273]) b.agregar(extruir(silueta(lleno, [{ ...C, r: 0.034 }]), 0.013, 0.002), HIERRO, [x, 0, 0]);
  for (const x of [-0.235, -0.14, 0, 0.14, 0.235]) b.agregar(extruir(U(0.0045, 0.004), 0.013, 0.003), HIERRO, [x, 0, 0]); // nervios
  // Techo del cárter con los cuatro cilindros: por ahí asoman los pistones
  const techo = new THREE.Shape([[-0.27, -0.121], [0.27, -0.121], [0.27, 0.122], [-0.27, 0.122]].map((p) => new THREE.Vector2(...p)));
  for (const x of CILINDROS) { const h = new THREE.Path(); h.absarc(x, 0, 0.0474, 0, Math.PI * 2, true); techo.holes.push(h); }
  b.agregar(new THREE.ExtrudeGeometry(techo, { depth: 0.008, bevelEnabled: false, curveSegments: 18 }).rotateX(Math.PI / 2), ADENTRO, [0, 0.704, 0]);
  for (const x of CILINDROS) b.torno([[0.0472, 0.857], [0.0472, 0.676], [0.0515, 0.676], [0.0515, 0.857]], LISO, [x, 0, 0], 'y', 34);
  // Bancadas: sostienen el cigüeñal por arriba; las tapas, con dos pernos cada una, por abajo
  const bancada = extruir(silueta([[0.697, 0.121], [0.68, 0.134], [0.645, 0.1355], [0.6, 0.123], [0.574, 0.122], [0.574, 0.058], [0.537, 0.058], [0.527, 0.034], [0.527, -0.034], [0.537, -0.058], [0.574, -0.058], [0.574, -0.121], [0.697, -0.12]], [{ ...C, r: 0.0325 }, { ...PINONES.levas, r: 0.0213 }]), 0.026, 0.002);
  for (const x of [0.262, 0.14, 0, -0.14, -0.262]) {
    b.agregar(bancada, ADENTRO, [x, 0, 0]).caja(0.0266, 0.0014, 0.114, ['#22272b', 0.3, 0.7], [x, 0.58, 0]);
    for (const z of [-0.046, 0.046]) b.cil(0.0095, 0.0095, 0.012, TUERCA, [x, 0.53, z], 'y', 6).cil(0.0125, 0.0125, 0.003, TUERCA, [x, 0.5365, z], 'y', 16);
  }
  // Bomba de aceite: cuelga adelante y manda el aceite al bloque por un tubo
  const T = TROCOIDE;
  b.torno([[0.0055, -0.012], [0.037, -0.012], [0.0385, -0.009], [0.0385, 0.0085], [0.036, 0.0115], [0.0055, 0.0115]], FUNDIDO, [T.x, T.y, T.z], 'y', 30);
  for (let i = 0; i < 4; i++) { const a = 0.78 + i * 1.571; b.cil(0.0055, 0.0055, 0.006, PERNO, [T.x + Math.cos(a) * 0.032, T.y - 0.0145, T.z + Math.sin(a) * 0.032], 'y', 6); }
  b.capsula([T.x + 0.02, 0.488, 0.034], [T.x + 0.034, 0.516, 0.112], 0.011, FUNDIDO, 10).tubo([[T.x + 0.028, 0.485, -0.026], [T.x + 0.045, 0.484, -0.07], [T.x + 0.045, 0.5, -0.108], [T.x + 0.045, 0.54, -0.119]], 0.0085, A.acero, 18);

  // ---------- Por fuera ----------
  b.capsula([-0.262, 0.73, -0.133], [0.15, 0.73, -0.133], 0.0125, HIERRO, 14); // galería de aceite: el conducto principal
  b.torno([[0.021, 0], [0.021, 0.014], [0.017, 0.018], [0, 0.018]], HIERRO, [-0.2, 0.73, -0.133], 'z', 20, [1, -1, 1]); // donde enrosca el sensor
  for (const [x, z] of [[-0.19, 1], [0, 1], [0.19, 1], [-0.19, -1], [0, -1], [0.19, -1]]) b.torno([[0.025, 0], [0.025, 0.0045], [0.021, 0.0025], [0, 0.0025]], A.laton, [x, 0.795, 0.1345 * z], 'z', 20, [1, z, 1]); // tapones de agua
  b.caja(0.1, 0.024, 0.006, HIERRO, [0.19, 0.836, -0.137], [0, 0, 0], 0.002).caja(0.088, 0.015, 0.002, LISO, [0.19, 0.836, -0.1402]); // placa con el número del motor
  for (const z of [-1, 1]) { // soportes del motor
    b.caja(0.1, 0.09, 0.012, HIERRO, [0.06, 0.6, 0.149 * z], [0, 0, 0], 0.004).caja(0.075, 0.05, 0.085, HIERRO, [0.06, 0.59, 0.19 * z], [0, 0, 0], 0.016);
    for (const [dx, dy] of [[-0.039, 0.033], [0.039, 0.033], [-0.039, -0.033], [0.039, -0.033]]) b.cil(0.0075, 0.0075, 0.009, PERNO, [0.06 + dx, 0.6 + dy, 0.158 * z], 'z', 6);
    b.torno([[0, 0.032], [0.036, 0.03], [0.042, 0.016], [0.042, -0.016], [0.047, -0.03], [0, -0.03]], A.caucho, [0.06, 0.54, 0.25 * z], 'y', 22);
    b.caja(0.1, 0.02, 0.2, A.negro, [0.06, 0.505, 0.33 * z], [0, 0, 0], 0.006);
  }
  // Placa de atrás, donde se atornilla la campana de la caja, y la brida del cigüeñal
  const placa = Array.from({ length: 41 }, (_, i) => { const a = -1.95 + (i / 40) * 3.9; return [0.58 + Math.cos(a) * 0.206, Math.sin(a) * 0.206]; });
  b.agregar(extruir(silueta(placa, [{ ...C, r: 0.056 }]), 0.009, 0.001), HIERRO, [-0.2845, 0, 0]);
  b.cil(0.043, 0.043, 0.05, A.acero, [-0.3, C.y, 0], 'x', 26);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; b.cil(0.0058, 0.0058, 0.002, ['#15181b', 0, 0.9], [-0.3255, C.y + Math.cos(a) * 0.03, Math.sin(a) * 0.03], 'x', 10); }
  frente(b);
  accesorios(b);
  return b;
}

// Tapa de la distribución, con la forma de los piñones que cubre, y polea del cigüeñal
function frente(b) {
  const { ciguenal: C, levas: L, bomba: I, locoA, locoB } = PINONES; const centro = { y: 0.7, z: -0.03, r: 0.05 }; const tapan = [{ ...C, r: 0.052 }, { ...L, r: L.r + 0.011 }, { ...I, r: I.r + 0.011 }, { ...locoA, r: locoA.r + 0.011 }, { ...locoB, r: locoB.r + 0.011 }];
  const borde = abrazo(centro, tapan, 110, 0.009);
  b.agregar(extruir(silueta(borde), 0.008, 0.0015), FUNDIDO, [0.2845, 0, 0]).agregar(extruir(silueta(abrazo(centro, tapan, 110)), 0.05, 0.011), FUNDIDO, [0.3135, 0, 0]);
  let lejos = 1; let antes = borde[0]; // tornillos repartidos por todo el borde
  for (const [y, z] of borde) { lejos += Math.hypot(y - antes[0], z - antes[1]); antes = [y, z]; if (lejos < 0.062) continue; lejos = 0; const w = Math.atan2(z - centro.z, y - centro.y); b.cil(0.0068, 0.0068, 0.009, PERNO, [0.2925, y - Math.cos(w) * 0.0055, z - Math.sin(w) * 0.0055], 'x', 6); }
  b.torno([[0.052, 0], [0.052, 0.004], [0.046, 0.008], [0.018, 0.008], [0.014, 0.004], [0, 0.004]], FUNDIDO, [0.338, I.y, I.z], 'x', 30); // tapa redonda del piñón de la bomba
  for (let i = 0; i < 3; i++) { const a = 0.4 + i * 2.094; b.cil(0.006, 0.006, 0.008, PERNO, [0.347, I.y + Math.cos(a) * 0.04, I.z + Math.sin(a) * 0.04], 'x', 6); }
  b.torno([[0.05, 0], [0.047, 0.005], [0.04, 0.005], [0.038, 0]], FUNDIDO, [0.338, L.y, L.z], 'x', 28).torno([[0.043, 0], [0.043, 0.012], [0.036, 0.016], [0.031, 0.016], [0.031, 0.004]], FUNDIDO, [0.338, C.y, C.z], 'x', 28).torno([[0.031, 0], [0.031, 0.013], [0.02, 0.013]], ['#7c3524', 0, 0.6], [0.338, C.y, C.z], 'x', 26); // retén delantero
  b.torno([[0.074, -0.031], [0.073, 0.028], [0.0705, 0.031], [0.052, 0.031], [0.05, 0.012], [0.02, 0.01], [0, 0.01]], HIERRO, [0.312, 0.8, 0], 'x', 34).caja(0.05, 0.1, 0.09, HIERRO, [0.302, 0.85, 0.02], [0, 0, 0], 0.014); // donde se apoya la bomba de agua
  b.caja(0.004, 0.05, 0.012, PERNO, [0.374, 0.665, 0.012], [0, 0, 0], 0.001).caja(0.035, 0.008, 0.012, PERNO, [0.358, 0.69, 0.012]); // aguja para poner a tiempo el motor
  poleaCiguenal(b, [0.4, C.y, C.z]).marcar('ciguenal', 2);
}

// Lo que va colgado del bloque y no se desarma en el juego
function accesorios(b) {
  // Platina ranurada que templa el alternador, y el brazo donde se apoya
  const ranura = (t, lado) => [0.333, 0.866 + 0.024 * Math.sin(t * 1.9) + lado * 0.0075, 0.072 + 0.172 * t]; const T = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1];
  b.tubo([...T.map((t) => ranura(t, 1)), ...[...T].reverse().map((t) => ranura(t, -1)), ranura(0, 1)], 0.0052, A.hierro, 48);
  b.cil(0.0085, 0.0085, 0.02, A.acero, [0.337, 0.889, 0.228], 'x', 6).cil(0.0085, 0.0085, 0.02, A.acero, [0.337, 0.868, 0.082], 'x', 6);
  b.caja(0.075, 0.02, 0.1, HIERRO, [0.262, 0.728, 0.185], [0, 0, 0], 0.006);
  // Bandeja de la batería (adelante a la derecha)
  b.caja(0.32, 0.016, 0.23, A.negro, [0.5, 0.758, 0.485], [0, 0, 0], 0.006);
  // Compresor del aire acondicionado, abajo del alternador, con sus dos tubos de aluminio
  b.capsula([0.26, 0.62, 0.26], [0.32, 0.62, 0.26], 0.052, FUNDIDO, 18);
  b.torno([[0.02, -0.012], [0.058, -0.012], [0.058, 0.012], [0.045, 0.014], [0.03, 0.006], [0, 0.008]], A.negro, [0.39, 0.62, 0.26], 'x', 28);
  for (const [dz, dx] of [[0, 0], [0.035, 0.03]]) {
    b.tubo([[0.27 + dx, 0.67, 0.27 + dz], [0.27 + dx, 0.76, 0.33 + dz], [0.3 + dx, 0.93, 0.335 + dz], [0.31 + dx, 0.97, 0.32 + dz], [0.26 + dx, 0.985, 0.33 + dz], [0.12 + dx, 0.95, 0.4 + dz], [-0.1, 0.9, 0.46 + dz]], 0.0095, ['#aab0b4', 0.9, 0.3], 40);
    b.cil(0.0145, 0.0145, 0.022, PERNO, [0.3 + dx, 0.93, 0.335 + dz], 'y', 6);
  }
  // Bomba de la dirección hidráulica con su polea, adelante a la izquierda
  b.capsula([0.29, 0.66, -0.245], [0.34, 0.66, -0.245], 0.038, FUNDIDO, 16);
  b.torno([[0.0, -0.01], [0.052, -0.01], [0.046, 0], [0.052, 0.01], [0.036, 0.008], [0.026, -0.002], [0, -0.002]], A.negro, [0.385, 0.66, -0.245], 'x', 26);
  // Tubo de agua color cobre que pasa por encima, atrás del motor
  b.tubo([[-0.24, 0.95, 0.125], [-0.27, 1.03, 0.12], [-0.287, 1.078, 0.09], [-0.29, 1.088, 0], [-0.287, 1.08, -0.11], [-0.285, 1.02, -0.165], [-0.295, 0.93, -0.16]], 0.0135, COBRE, 40);
  for (const p of [[-0.275, 1.045, 0.115], [-0.285, 1.04, -0.16]]) b.abrazadera(0.0145, p, [0, 1, 0]);
  // Tubo guía de la varilla, inclinado hacia afuera
  b.capsula([-0.06, 0.63, -0.15], [-0.06, 0.93, -0.352], 0.0075, PERNO, 10);
  b.cil(0.011, 0.011, 0.014, PERNO, [-0.06, 0.925, -0.349], 'y', 12);
  // Base del filtro y enfriador de aceite
  b.caja(0.13, 0.08, 0.09, FUNDIDO, [0.07, 0.72, -0.18], [0, 0, 0], 0.018);
  for (let i = 0; i < 5; i++) b.caja(0.118, 0.006, 0.094, FUNDIDO, [0.07, 0.693 + i * 0.0135, -0.181], [0, 0, 0], 0.002); // aletas del enfriador
  for (const [dx, dy] of [[-0.057, 0.031], [0.057, 0.031], [-0.057, -0.031], [0.057, -0.031]]) b.cil(0.0065, 0.0065, 0.01, PERNO, [0.07 + dx, 0.72 + dy, -0.227], 'z', 6);
  b.cil(0.047, 0.05, 0.03, FUNDIDO, [0.07, 0.71, -0.24], 'y', 24);
}

// Culata: tapa los cilindros por arriba. Por dentro lleva los conductos del aire y de los gases, y las válvulas.
function culata() {
  const b = new Constructor();
  b.caja(0.57, 0.005, 0.266, ['#9b8a5e', 0.6, 0.5], [0, 0.8595, 0]); // empaque de culata
  b.agregar(extruir(silueta([[0.8618, 0.124], [0.868, 0.127], [0.948, 0.127], [0.956, 0.124], [0.9705, 0.122], [0.9705, -0.127], [0.956, -0.13], [0.868, -0.13], [0.8618, -0.127]]), 0.56, 0.004), CULATA);
  for (const x of CILINDROS) {
    b.caja(0.074, 0.064, 0.012, CULATA, [x, 0.918, 0.1245], [0, 0, 0], 0.005).caja(0.074, 0.06, 0.012, CULATA, [x, 0.915, -0.1275], [0, 0, 0], 0.005); // bocas de escape y de admisión
    b.torno([[0.021, -0.01], [0.021, 0.004], [0.017, 0.008], [0, 0.008]], CULATA, [x, 0.97, -0.1165], 'y', 20); // asiento del inyector
    const [ve, va] = [x + VALV.x[0], x + VALV.x[1]]; // conductos: solo se ven con el motor de vidrio
    b.ducto([[ve, 0.864, VALV.z], [ve, 0.89, VALV.z + 0.008], [x + 0.008, 0.914, 0.045], [x, 0.918, 0.12]], () => 0.0165, CULATA, 9, 12);
    b.ducto([[va, 0.864, VALV.z], [va, 0.89, VALV.z - 0.008], [x - 0.008, 0.912, -0.055], [x, 0.915, -0.124]], () => 0.0175, CULATA, 9, 12);
  }
  for (const z of [-0.112, 0.112]) for (let i = 0; i < 5; i++) { const x = -0.25 + i * 0.125; b.cil(0.0125, 0.0125, 0.003, TUERCA, [x, 0.9715, z], 'y', 16).cil(0.0085, 0.0085, 0.012, PERNO, [x, 0.977, z], 'y', 6); } // pernos de culata
  for (let i = 0; i < 4; i++) { const x = -0.165 + i * 0.125; b.torno([[0.0055, 0], [0.0095, 0], [0.0095, 0.0025], [0.0055, 0.0025]], CULATA, [x, 0.963, -0.1278], 'z', 16, [1, -1, 1]); b.cil(0.0056, 0.0056, 0.0008, ['#0b0c0d', 0, 0.9], [x, 0.963, -0.1297], 'z', 14); } // roscas de los calentadores
  for (const x of [0.24, -0.24]) { b.aro(0.02, 0.006, A.acero, [x, 0.985, 0.1], 'z', 18); b.caja(0.02, 0.04, 0.008, A.acero, [x, 0.955, 0.128], [0, 0, 0], 0.002); } // orejas para izar el motor
  b.torno([[0.036, -0.035], [0.034, 0.01], [0.038, 0.02], [0.038, 0.033], [0.03, 0.034]], FUNDIDO, [0.31, 0.945, 0.06], 'x', 20); // salida de agua
  for (const x of [-0.2, 0.06]) b.torno([[0.018, 0], [0.018, 0.004], [0.015, 0.002], [0, 0.002]], A.laton, [x + 0.07, 0.965, 0.1265], 'z', 18);
  return b;
}

export function crearBloque(registrar, sitio) {
  registrar('bloque', bloque().malla([0, 0.7, 0]), { ...sitio, vista: [0.9, 0.35, -1], radio: 1.5 });
  registrar('culata', culata().malla([0, 0.915, 0]), { ...sitio, vista: [0.8, 0.9, -1], radio: 1.2 });
}
