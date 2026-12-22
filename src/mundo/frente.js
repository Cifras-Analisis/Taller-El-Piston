// Frente del motor: ventilador, correa, alternador y batería.
// Distribución tomada de una foto real; formas esquemáticas: verificar en manual de taller Isuzu 4JB1T.
import * as THREE from 'three';
import { Constructor, A } from '../nucleo/constructor.js';
import { ronda, brida } from './formas.js';

const G = Math.PI / 2;
const DER = { abajo: [1.8, 1.25], arriba: [1.8, 0.85] };
const FUNDIDO = ['#858b8d', 0.75, 0.42]; const PERNO = ['#c9cdb9', 0.9, 0.32];
const NEGRO = ['#1a1d20', 0.1, 0.48]; const BRONCE = ['#a88948', 0.7, 0.5];

// Recorrido de una correa: la envolvente de varias poleas [y, z, radio].
function vuelta(poleas, n = 96) {
  const pts = poleas.flatMap(([y, z, r]) => Array.from({ length: 72 }, (_, i) => [z + Math.cos((i / 72) * Math.PI * 2) * r, y + Math.sin((i / 72) * Math.PI * 2) * r]));
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const giro = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const mitad = (l) => { const h = []; for (const p of l) { while (h.length > 1 && giro(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  const borde = [...mitad(pts), ...mitad([...pts].reverse())];
  const curva = new THREE.CurvePath();
  borde.forEach((p, i) => { const q = borde[(i + 1) % borde.length]; curva.add(new THREE.LineCurve(new THREE.Vector2(...p), new THREE.Vector2(...q))); });
  return Array.from({ length: n + 1 }, (_, i) => curva.getPointAt((i % n) / n));
}

export function crearFrente(registrar, atlas) {
  const c = () => new Constructor();

  // ---------- Ventilador (la correa mueve su polea) ----------
  const ve = c();
  const ASPA = ['#2c3339', 0, 0.42];
  for (let i = 0; i < 7; i++) { // aspas de plástico: anchas, torcidas, con lomo y punta redonda
    const k = c().lamina((u, v) => {
      const w = v * Math.PI * 2; const punta = Math.sqrt(1 - Math.max(0, (u - 0.8) / 0.2) ** 2); const giro = 0.75 - 0.33 * u;
      const a = Math.cos(w) * (0.033 + 0.012 * u) * (0.45 + 0.55 * punta) + 0.012 * u * u; const e = -Math.sin(w) * (0.0034 - 0.0018 * u) * (0.1 + 0.9 * punta) + 0.008 * (1 - (a / 0.05) ** 2);
      return [Math.sin(giro) * a + Math.cos(giro) * e, 0.05 + 0.14 * u, Math.cos(giro) * a - Math.sin(giro) * e];
    }, 12, 14, ASPA);
    ve.agregar(k.geometria(), ASPA, [0.462, 0.8, 0], [(i / 7) * Math.PI * 2, 0, 0]);
  }
  ve.torno([[0.052, -0.02], [0.066, -0.016], [0.066, 0.01], [0.05, 0.018], [0.03, 0.022], [0, 0.024]], FUNDIDO, [0.465, 0.8, 0], 'x', 32);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; ve.capsula([0.484, 0.8 + Math.cos(a) * 0.028, Math.sin(a) * 0.028], [0.477, 0.8 + Math.cos(a) * 0.056, Math.sin(a) * 0.056], 0.0028, FUNDIDO, 6); } // aletas del embrague
  for (let i = 0; i < 4; i++) ve.cil(0.008, 0.008, 0.012, PERNO, [0.49, 0.8 + Math.cos(i * G) * 0.018, Math.sin(i * G) * 0.018], 'x', 6);
  registrar('ventilador', ve.malla([0.46, 0.8, 0]), { ...DER, abajo: [2.05, 1.25], arriba: [2.0, 0.85], vista: [0.55, 1.0, 0.75], radio: 0.95, salida: [0.07, 0.3, 0], mesa: [-0.45, 0.05, [0, 0, G]] });

  const canal = (k, r, x, y, z, a = NEGRO) => k.torno([[0.0, -0.014], [r + 0.006, -0.014], [r - 0.006, -0.004], [r - 0.006, 0.004], [r + 0.006, 0.014], [r * 0.7, 0.012], [r * 0.55, 0.0], [0, 0.0]], a, [x, y, z], 'x', 32);
  const po = c();
  canal(po, 0.057, 0.402, 0.8, 0, A.hierro);
  po.cil(0.035, 0.035, 0.04, A.acero, [0.425, 0.8, 0], 'x', 22);
  registrar('polea-ventilador', po.malla([0.41, 0.8, 0]), { ...DER, abajo: [2.05, 1.25], arriba: [2.0, 0.85], vista: [0.5, 1.4, 0.75], radio: 0.85, salida: [0.1, 0.12, 0], mesa: [-0.1, -0.2, [0, 0, G]] });

  // ---------- Correa: da la vuelta por cigüeñal, bomba de agua y alternador ----------
  const co = c(); const via = vuelta([[0.58, 0, 0.074], [0.8, 0, 0.054], [0.8, 0.24, 0.033]]); const nv = via.length - 1;
  co.lamina((u, v) => {
    const i = Math.round(u * nv) % nv; const p = via[i]; const q = via[(i + 1) % nv]; const o = via[(i + nv - 1) % nv];
    const t = q.clone().sub(o).normalize(); // hacia afuera: (t.y, -t.x)
    const [dx, dr] = [[-0.01, 0], [-0.0085, 0.006], [0.0085, 0.006], [0.01, 0], [0, -0.003], [-0.01, 0]][Math.round(v * 5)];
    return [0.4 + dx, p.y - t.x * dr, p.x + t.y * dr];
  }, nv, 5, A.caucho);
  registrar('correa', co.malla([0.4, 0.72, 0.1]), { ...DER, abajo: [2.05, 1.25], vista: [0.75, 1.3, 0.6], radio: 0.95, salida: [0.05, 0.35, 0], mesa: [0.55, 0.15, [0, 0, G]] });

  // ---------- Alternador ----------
  // Dos tapas de aluminio con ventanas (por ellas se ve el cobre), el núcleo de láminas en el medio, ventilador y polea.
  // Atrás lleva pegada la bomba de vacío, la que ayuda al freno.
  const al = c(); const [ax, ay, az] = [0.29, 0.8, 0.24]; const alrededor = (n, r, fn, desde) => ronda(n, (s, t, a, i) => fn(ay + s * r, az + t * r, a, i), desde);
  al.cil(0.0545, 0.0545, 0.098, ['#6e4128', 0.45, 0.6], [ax, ay, az], 'x', 26);
  al.torno([[0.05, -0.0165], ...Array.from({ length: 23 }, (_, i) => [i % 2 ? 0.0676 : 0.0664, -0.0165 + i * 0.0015]), [0.05, 0.0165]], ['#8d959b', 0.85, 0.42], [ax, ay, az], 'x', 36);
  for (const s of [1, -1]) {
    al.torno([[0.062, 0.016], [0.0672, 0.018], [0.0668, 0.031], [0.0635, 0.041], [0.057, 0.0475], [0.051, 0.0495], [0.0505, 0.044], [0.056, 0.04]], FUNDIDO, [ax, ay, az], 'x', 36, [1, s, 1]);
    al.torno([[0.026, 0.04], [0.026, 0.049], [0.021, 0.054], [0, 0.0545]], FUNDIDO, [ax, ay, az], 'x', 26, [1, s, 1]);
    alrededor(9, 0.0375, (y, z, a) => al.caja(0.0065, 0.034, 0.0098, FUNDIDO, [ax + s * 0.046, y, z], [a, 0, 0], 0.003), 0.2);
  }
  alrededor(4, 0.0685, (y, z) => al.capsula([ax - 0.043, y, z], [ax + 0.043, y, z], 0.0034, PERNO, 8), 0.5); // los pernos largos que lo cierran
  brida(al, { y: 0.755, z: 0.236, r: 0.02 }, [{ y: 0.7245, z: 0.23, r: 0.0135 }], 0.03, FUNDIDO, [0.3, 0, 0], [{ y: 0.7245, z: 0.23, r: 0.0052 }]);
  brida(al, { y: 0.858, z: 0.237, r: 0.018 }, [{ y: 0.889, z: 0.228, r: 0.0118 }], 0.013, FUNDIDO, [0.321, 0, 0], [{ y: 0.889, z: 0.228, r: 0.0045 }]); // oreja de templar
  al.cil(0.0275, 0.0285, 0.028, FUNDIDO, [0.226, 0.781, 0.235], 'x', 24).cil(0.0305, 0.0305, 0.006, FUNDIDO, [0.2095, 0.781, 0.235], 'x', 24); // bomba de vacío
  ronda(3, (s, t) => al.cil(0.0036, 0.0036, 0.004, PERNO, [0.205, 0.781 + s * 0.0235, 0.235 + t * 0.0235], 'x', 10), 2.6);
  al.capsula([0.222, 0.762, 0.214], [0.222, 0.747, 0.196], 0.0058, A.laton, 10).capsula([0.226, 0.76, 0.256], [0.226, 0.741, 0.268], 0.0045, A.laton, 10);
  al.cil(0.0135, 0.0135, 0.03, NEGRO, [0.234, 0.82, 0.25], 'x', 16).cil(0.009, 0.009, 0.02, A.laton, [0.21, 0.82, 0.25], 'x', 6); // salida de corriente
  al.cil(0.012, 0.012, 0.09, A.acero, [0.36, 0.8, 0.24], 'x', 14);
  al.torno([[0.0135, -0.0012], [0.034, -0.0012], [0.034, 0.0012], [0.0135, 0.0012]], A.acero, [0.3665, ay, az], 'x', 26);
  alrededor(10, 0.0425, (y, z, a) => al.caja(0.0135, 0.026, 0.0018, A.acero, [0.3635, y, z], [a, 0.55, 0], 0.0008)); // aspas que lo refrescan
  canal(al, 0.036, 0.4, 0.8, 0.24).cil(0.0095, 0.0095, 0.012, A.acero, [0.417, 0.8, 0.24], 'x', 6);
  for (let i = 0; i < 3; i++) al.cil(0.0042, 0.0042, 0.002, NEGRO, [0.4125, 0.8 + Math.cos(i * 2.09) * 0.021, 0.24 + Math.sin(i * 2.09) * 0.021], 'x', 10);
  al.marcar('polea', 16); // polea y aspas giran juntas; con los huecos se nota
  registrar('alternador', al.malla([0.3, 0.8, 0.24]), { ...DER, vista: [0.95, 1.1, 0.35], radio: 0.9, salida: [0, 0.06, 0.12], mesa: [0.1, 0, [0, 0, 0]], carga: true });

  const ca = c();
  ca.caja(0.03, 0.03, 0.034, A.negro, [0.195, 0.835, 0.255], [0, 0, 0], 0.008);
  ca.tubo([[0.185, 0.84, 0.255], [0.16, 0.87, 0.26], [0.17, 0.86, 0.35], [0.25, 0.8, 0.42]], 0.007, A.rojo, 16);
  registrar('cable-alternador', ca.malla([0.19, 0.835, 0.255]), { ...DER, vista: [0.8, 1.4, 0.5], radio: 0.75, salida: [0.03, 0.04, 0.02], quieto: true });

  // ---------- Batería (adelante a la derecha) y bornes ----------
  const B = [0.5, 0.86, 0.485]; const BAT = { abajo: [1.95, 1.25], arriba: [1.9, 0.95] };
  const ba = c();
  ba.caja(0.28, 0.17, 0.175, ['#c3c7c5', 0, 0.5], [0.5, 0.853, 0.485], [0, 0, 0], 0.012);
  ba.caja(0.286, 0.03, 0.181, ['#2f9a48', 0, 0.42], [0.5, 0.937, 0.485], [0, 0, 0], 0.01);
  for (let i = 0; i < 11; i++) ba.capsula([0.375 + i * 0.025, 0.79, 0.3965], [0.375 + i * 0.025, 0.91, 0.3965], 0.0035, ['#b4b8b6', 0, 0.55], 6);
  for (const x of [0.4, 0.6]) ba.torno([[0.0145, 0], [0.0125, 0.026], [0, 0.026]], ['#b9bcbb', 0.8, 0.45], [x, 0.95, 0.53], 'y', 18);
  // Sujetador con sus varillas
  ba.barra([0.5, 0.96, 0.378], [0.5, 0.96, 0.592], 0.024, 0.01, NEGRO);
  for (const z of [0.382, 0.588]) { ba.cil(0.0035, 0.0035, 0.2, A.acero, [0.5, 0.865, z], 'y', 8); ba.cil(0.009, 0.009, 0.01, A.laton, [0.5, 0.97, z], 'y', 6); }
  const mBat = ba.malla(B);
  registrar('bateria', mBat, { ...BAT, vista: [0.6, 0.95, 0.12], radio: 0.95, salida: [0, 0.35, 0.1], mesa: [0, 0, [0, 0, 0]], carga: true });
  mBat.add(atlas.calcas([
    ['bateria', 0.13, 0.062, [0.066, 0.0925, -0.032], [-G, 0, 0]],
    ['bateria', 0.15, 0.081, [0.1418, -0.008, 0], [0, G, 0]],
    ['bateria', 0.15, 0.081, [-0.03, -0.008, -0.0925], [0, Math.PI, 0]],
  ]));

  const borne = (id, x, col, puntos, salida, tapa) => {
    const b = c();
    b.aro(0.0155, 0.006, ['#c9b56a', 0.8, 0.35], [x, 0.968, 0.53], 'y', 18);
    b.caja(0.03, 0.013, 0.02, ['#c9b56a', 0.8, 0.35], [x, 0.968, 0.507], [0, 0, 0], 0.003);
    b.cil(0.005, 0.005, 0.036, A.acero, [x, 0.968, 0.502], 'x', 6);
    if (tapa) b.caja(0.05, 0.032, 0.058, col, [x, 0.976, 0.524], [0, 0, 0], 0.013);
    b.tubo(puntos, 0.0095, col, 26);
    registrar(id, b.malla([x, 0.97, 0.53]), { ...BAT, vista: [0.55, 0.95, 0.1], radio: 0.62, salida, quieto: true });
  };
  borne('borne-negativo', 0.4, A.negro, [[0.4, 0.97, 0.5], [0.37, 0.985, 0.45], [0.28, 0.93, 0.4], [0.21, 0.78, 0.36], [0.19, 0.7, 0.16]], [-0.05, 0.05, -0.07]);
  borne('borne-positivo', 0.6, ['#a32a1f', 0.05, 0.5], [[0.6, 0.972, 0.5], [0.585, 0.99, 0.44], [0.47, 0.96, 0.385], [0.3, 0.72, 0.37], [0.02, 0.62, 0.33], [-0.07, 0.645, 0.25], [-0.114, 0.668, 0.213]], [0.03, 0.06, -0.07], true);
}
