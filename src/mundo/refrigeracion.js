// Refrigeración: termostato con su caja, bomba de agua, radiador, tapa, depósito y mangueras.
// Formas parecidas a las reales pero esquemáticas: verificar en manual de taller Isuzu 4JB1T.
import * as THREE from 'three';
import { Constructor, A } from '../nucleo/constructor.js';
import { Trozo } from './trozos.js';
import { extruir, silueta, abrazo } from './mecanica.js';
import { ronda, rosca, hueco, brida, cinta, aletas, muelle } from './formas.js';

const G = Math.PI / 2;
const DER = { abajo: [1.8, 1.25], arriba: [1.8, 0.85] };
const FUNDIDO = ['#858b8d', 0.75, 0.42]; const PERNO = ['#c9cdb9', 0.9, 0.32]; const INOX = ['#c6cbce', 0.95, 0.24];
const NEGRO = ['#1a1d20', 0.1, 0.48]; const BRONCE = ['#a88948', 0.7, 0.5];

export function crearRefrigeracion(registrar, atlas) {
  const c = () => new Constructor();

  // ---------- Termostato ----------
  // Una puerta que se abre sola: la cápsula lleva cera que se hincha con el calor y empuja la válvula contra el resorte.
  const te = c(); const [tx, ty, tz] = [0.343, 0.945, 0.06];
  te.torno([[0.0158, -0.0008], [0.0262, -0.0008], [0.0262, 0.0008], [0.0178, 0.0008], [0.0168, 0.0034], [0.0152, 0.0034], [0.0158, -0.0008]], INOX, [tx, ty, tz], 'x', 32); // plato, con el asiento de la válvula
  te.aro(0.0264, 0.0031, A.caucho, [tx, ty, tz], 'x', 32); // empaque de caucho
  te.torno([[0, 0.0028], [0.0052, 0.0028], [0.0142, 0.001], [0.0163, -0.0012], [0.015, -0.0024], [0, -0.0026]], A.laton, [tx, ty, tz], 'x', 28); // válvula: la puerta
  cinta(te, [[tx + 0.0006, ty, tz - 0.0172], [tx + 0.0135, ty, tz - 0.0135], [tx + 0.0205, ty, tz - 0.005], [tx + 0.0205, ty, tz + 0.005], [tx + 0.0135, ty, tz + 0.0135], [tx + 0.0006, ty, tz + 0.0172]], 0.0085, 0.0014, INOX, [0, 1, 0], 26); // puente
  te.cil(0.0021, 0.0021, 0.021, A.acero, [tx + 0.0125, ty, tz], 'x', 10).esfera(0.0034, A.acero, [tx + 0.0218, ty, tz], [0.6, 1, 1], 12); // varilla que se apoya en el puente
  te.torno([[0, -0.0295], [0.0042, -0.0295], [0.0046, -0.0255], [0.0076, -0.0235], [0.0076, -0.0095], [0.0094, -0.0088], [0.0094, -0.0062], [0.0052, -0.005], [0.0052, -0.0024]], A.laton, [tx, ty, tz], 'x', 22); // cápsula de cera
  muelle(te, (u) => 0.0098 + 0.0038 * u, 0.00115, 4.2, 0.0165, ['#aab2b8', 0.95, 0.25], [tx - 0.0122, ty, tz]);
  for (const s of [-1, 1]) cinta(te, [[tx - 0.0006, ty + s * 0.0186, tz], [tx - 0.012, ty + s * 0.0172, tz], [tx - 0.0212, ty + s * 0.0108, tz]], 0.0075, 0.0013, INOX, [0, 0, 1], 12);
  te.torno([[0.0084, -0.0006], [0.0125, -0.0006], [0.0125, 0.0006], [0.0084, 0.0006], [0.0084, -0.0006]], INOX, [tx - 0.0212, ty, tz], 'x', 22);
  hueco(te, 0.0021, [tx + 0.0012, ty + 0.0212, tz]).esfera(0.0019, A.laton, [tx + 0.0032, ty + 0.0205, tz], [1, 1, 1], 10); // huequito con su pepita: por ahí sale el aire al llenar
  registrar('termostato', te.malla([tx, ty, tz]), { ...DER, vista: [1, 0.55, 0.9], radio: 0.65, salida: [0.09, 0.06, 0], mesa: [0.1, 0.05, [0, 0, G * 0.32]] });

  const ct = c(); const oreja = [0.012, 0.108].map((z) => ({ y: 0.945, z, r: 0.0128 }));
  brida(ct, { y: 0.945, z: 0.06, r: 0.0365 }, oreja, 0.0095, FUNDIDO, [0.3535, 0, 0], [{ y: 0.945, z: 0.06, r: 0.0265 }]);
  ct.torno([[0.0355, 0], [0.0352, 0.005], [0.0325, 0.013], [0.0265, 0.0225], [0.016, 0.029], [0, 0.0305]], FUNDIDO, [0.3575, 0.945, 0.06], 'x', 30);
  ct.ducto([[0.372, 0.95, 0.06], [0.4, 0.965, 0.052], [0.425, 0.985, 0.034], [0.449, 0.994, 0.017]], (u) => 0.0198 + (u > 0.82 && u < 0.95 ? 0.0014 : 0), FUNDIDO, 22);
  for (const { y, z } of oreja) ct.cil(0.0112, 0.0112, 0.0016, PERNO, [0.359, y, z], 'x', 18).cil(0.0078, 0.0078, 0.008, PERNO, [0.3635, y, z], 'x', 6);
  for (const s of [-1, 1]) ct.barra([0.36, 0.945, 0.06 + s * 0.04], [0.375, 0.945, 0.06 + s * 0.024], 0.006, 0.012, FUNDIDO); // nervios
  ct.cil(0.0098, 0.0098, 0.03, A.laton, [0.375, 0.982, 0.074], 'y', 18).cil(0.0072, 0.0082, 0.014, NEGRO, [0.375, 1.003, 0.074], 'y', 14); // sensor de temperatura con su conector
  registrar('caja-termostato', ct.malla([0.36, 0.95, 0.06]), { ...DER, vista: [1, 0.55, 0.9], radio: 0.7, salida: [0.1, 0.08, 0.02], mesa: [-0.12, 0.05, [0, 0, 0]] });

  // ---------- Bomba de agua ----------
  // Cuerpo fundido con cinco orejas, el plato donde se atornilla la polea y, por detrás, la rueda de aletas que empuja el líquido
  const bo = c(); const patas = []; ronda(5, (s, t) => patas.push({ y: 0.8 + s * 0.0635, z: t * 0.0635, r: 0.0118 }), 0.3);
  brida(bo, { y: 0.8, z: 0, r: 0.057 }, [...patas, { y: 0.757, z: -0.033, r: 0.028 }], 0.0125, FUNDIDO, [0.3572, 0, 0]);
  bo.torno([[0.0545, 0], [0.053, 0.0065], [0.045, 0.0115], [0.033, 0.0135], [0.0268, 0.0165], [0.0258, 0.0215], [0.022, 0.0225], [0, 0.0225]], FUNDIDO, [0.363, 0.8, 0], 'x', 30);
  for (const { y, z } of patas) bo.cil(0.0104, 0.0104, 0.0014, PERNO, [0.3642, y, z], 'x', 16).cil(0.0075, 0.0075, 0.009, PERNO, [0.369, y, z], 'x', 6);
  bo.cil(0.0305, 0.0305, 0.0042, ['#9fa6ab', 0.9, 0.35], [0.3865, 0.8, 0], 'x', 28).cil(0.0125, 0.0125, 0.03, A.acero, [0.4, 0.8, 0], 'x', 18); // plato y eje
  ronda(4, (s, t) => hueco(bo, 0.0036, [0.3889, 0.8 + s * 0.0215, t * 0.0215]), G / 2);
  bo.ducto([[0.362, 0.758, -0.032], [0.363, 0.715, -0.06], [0.374, 0.668, -0.087]], (u) => 0.0215 - 0.0015 * u + (u > 0.8 && u < 0.94 ? 0.0013 : 0), FUNDIDO, 20); // entrada: aquí llega la manguera de abajo
  hueco(bo, 0.0027, [0.381, 0.7743, 0], 'y'); // huequito testigo: si gotea por aquí, se gastó el sello
  aletas(bo, 6, 0.011, 0.043, -0.95, 0.0032, 0.0125, ['#6f787e', 0.8, 0.45], [0.3415, 0.8, 0]);
  bo.cil(0.044, 0.044, 0.0028, ['#6f787e', 0.8, 0.45], [0.3492, 0.8, 0], 'x', 32).cil(0.0115, 0.0115, 0.017, A.acero, [0.3405, 0.8, 0], 'x', 16).marcar('rodete', 8);
  registrar('bomba-agua', bo.malla([0.36, 0.79, -0.01]), { ...DER, abajo: [2.05, 1.25], arriba: [2.0, 0.85], vista: [0.05, 1.3, -0.2], radio: 0.8, salida: [0.12, 0.05, 0], mesa: [0.35, 0.1, [0, 2.4, 0]] }); // se mira desde arriba: el ventilador la tapa de frente

  // ---------- Radiador con su tolva, tapa, depósito y mangueras ----------
  const ra = c();
  ra.caja(0.045, 0.4, 0.58, ['#23282c', 0.5, 0.65], [0.78, 0.78, 0]);
  for (let i = 0; i < 31; i++) ra.caja(0.05, 0.0022, 0.57, ['#8d959b', 0.8, 0.4], [0.78, 0.592 + i * 0.01253, 0]); // aletas
  for (let i = 0; i < 24; i++) ra.caja(0.052, 0.39, 0.003, ['#4b5258', 0.6, 0.5], [0.78, 0.78, -0.276 + i * 0.024]);
  for (const y of [0.998, 0.565]) ra.caja(0.066, 0.05, 0.6, NEGRO, [0.78, y, 0], [0, 0, 0], 0.017);
  for (const z of [-0.3, 0.3]) ra.caja(0.055, 0.44, 0.018, NEGRO, [0.78, 0.78, z], [0, 0, 0], 0.005);
  for (let i = 0; i < 9; i++) { // nervios del tanque de arriba y pintura gastada que deja ver el bronce
    const z = -0.255 + i * 0.064;
    ra.capsula([0.75, 1.0, z], [0.755, 1.021, z + 0.012], 0.007, NEGRO, 8); ra.capsula([0.755, 1.021, z + 0.012], [0.805, 1.021, z + 0.012], 0.006, NEGRO, 8);
    ra.esfera(0.007, BRONCE, [0.752 + (i % 3) * 0.018, 1.0195 + (i % 2) * 0.001, z + 0.034], [1.4, 0.35, 0.6 + (i % 4) * 0.4]);
  }
  ra.torno([[0.024, 0], [0.024, 0.014], [0.031, 0.017], [0.031, 0.021], [0.02, 0.021]], A.laton, [0.78, 1.017, 0.1], 'y', 24);
  ra.ducto([[0.755, 0.985, -0.14], [0.728, 0.985, -0.14]], () => 0.022, NEGRO, 4); ra.ducto([[0.755, 0.575, -0.22], [0.728, 0.575, -0.22]], () => 0.022, NEGRO, 4);
  ra.cil(0.012, 0.012, 0.02, A.amarillo, [0.746, 0.545, 0.1], 'x', 12).caja(0.007, 0.009, 0.044, A.amarillo, [0.734, 0.545, 0.1], [0, 0, 0], 0.003).marcar('llave', 2); // llave de drenaje
  // Tolva: arco negro que cubre la mitad de arriba del ventilador
  ra.lamina((u, v) => { const a = -0.25 + (Math.PI + 0.5) * u; const r = 0.215 + 0.02 * v; return [0.61 + 0.14 * v, 0.79 + Math.sin(a) * Math.min(r, 0.205 + 0.03 * v), Math.cos(a) * (r + 0.03 * v)]; }, 36, 6, NEGRO);
  ra.lamina((u, v) => { const a = -0.25 + (Math.PI + 0.5) * u; const r = 0.215 - 0.012 * v; return [0.61, 0.79 + Math.sin(a) * Math.min(r, 0.205), Math.cos(a) * r]; }, 36, 1, NEGRO);
  const mRad = ra.malla([0.78, 0.78, 0]);
  registrar('radiador', mRad, { vista: [-0.75, 0.9, 0.55], radio: 1.35, abajo: [2.95, 0], arriba: [2.4, -0.85], salida: [0, 0.6, 0], mesa: [0, 0, [0, 0, 0]], carga: true });
  mRad.add(atlas.calca('warning', 0.3, 0.042, [0.68 - 0.78, 1.0 - 0.78, 0.0], [-G, 0, G], (x, y) => { const v = (0.07 - y) / 0.14; const r = 0.215 + 0.02 * v; return -0.21 + Math.min(r, 0.205 + 0.03 * v) * Math.sqrt(1 - (x / (r + 0.03 * v)) ** 2) + 0.004; }));

  const tr = c();
  tr.torno([[0.033, 0], [0.033, 0.008], [0.027, 0.012], [0.012, 0.012], [0.01, 0.015], [0, 0.015]], ['#c4bd9c', 0.75, 0.4], [0.78, 1.036, 0.1], 'y', 28);
  for (const s of [-1, 1]) tr.caja(0.018, 0.008, 0.024, ['#c4bd9c', 0.75, 0.4], [0.78 + s * 0.034, 1.04, 0.1 + s * 0.012], [0, 0.4, 0], 0.003);
  tr.cil(0.017, 0.017, 0.002, ['#7a5236', 0.5, 0.6], [0.78, 1.05, 0.1], 'y', 20);
  // Por debajo: caucho que sella, resorte que aguanta la presión y una valvulita en el centro que deja volver el líquido
  tr.aro(0.0185, 0.0024, A.caucho, [0.78, 1.0345, 0.1], 'y', 26).cil(0.0035, 0.0035, 0.024, A.acero, [0.78, 1.026, 0.1], 'y', 10);
  muelle(tr, 0.0098, 0.0011, 3.6, 0.0165, A.acero, [0.78, 1.0265, 0.1], 'y');
  tr.torno([[0, -0.0015], [0.0145, -0.0015], [0.0152, 0], [0.0145, 0.0022], [0, 0.0022]], ['#c4bd9c', 0.75, 0.4], [0.78, 1.0165, 0.1], 'y', 24).aro(0.0118, 0.0021, A.caucho, [0.78, 1.0148, 0.1], 'y', 22).cil(0.0052, 0.0052, 0.0032, A.laton, [0.78, 1.0142, 0.1], 'y', 14);
  registrar('tapa-radiador', tr.malla([0.78, 1.042, 0.1]), { ...DER, abajo: [2.1, 1.25], vista: [-0.35, 0.9, 0.8], radio: 0.7, salida: [0, 0.14, 0], giro: 'y', mesa: [0.2, -0.22, [Math.PI, 0, 0]] }); // en la mesa queda boca arriba, para verle el caucho

  // Depósito lechoso junto al guardabarros izquierdo y su manguera delgada desde el radiador
  const de = c(); const LECHE = ['#dcdcc6', 0, 0.4];
  de.caja(0.2, 0.2, 0.115, LECHE, [-0.33, 0.9, -0.595], [0, 0, 0], 0.036);
  const borde = (u) => { // contorno de esquinas redondas, un milímetro por fuera del plástico
    const i = Math.round(u * 28) % 28; const lado = Math.floor(i / 7); const a = (lado + (i % 7) / 6) * G; return [(lado < 2 ? 0.064 : -0.064) + 0.0372 * Math.sin(a), (lado % 3 ? -0.0215 : 0.0215) + 0.0372 * Math.cos(a)];
  };
  de.lamina((u, v) => { const [x, z] = borde(u); return [-0.33 + x, 0.835 + v * 0.09, -0.595 + z]; }, 28, 1, ['#57b78a', 0, 0.3]).marcar('nivel'); // el líquido, que se ve a través del plástico
  de.cil(0.0225, 0.0225, 0.003, ['#14181b', 0, 0.8], [-0.285, 0.9995, -0.59], 'y', 20); // hueco de la boca
  de.torno([[0.026, 0], [0.03, 0.006], [0.03, 0.02], [0.024, 0.026], [0.006, 0.028], [0, 0.028]], NEGRO, [-0.285, 0.998, -0.59], 'y', 26);
  de.capsula([-0.285, 1.02, -0.59], [-0.255, 1.028, -0.585], 0.005, LECHE).marcar('tapa', 2);
  de.tubo([[0.765, 1.03, 0.075], [0.738, 1.036, 0.0], [0.725, 1.02, -0.12], [0.725, 0.97, -0.27], [0.71, 0.93, -0.45], [0.6, 0.965, -0.6], [0.35, 0.975, -0.625], [0.05, 0.95, -0.6], [-0.12, 0.89, -0.585], [-0.23, 0.86, -0.58]], 0.0075, A.caucho, 70);
  const mDep = de.malla([-0.33, 0.9, -0.595]); const trozo = (n) => Trozo.de(mDep, mDep.geometry.userData.trozos[n]); const estira = new THREE.Matrix4();
  // n: 0 en la raya de abajo, 1 en la de arriba. El líquido se estira desde el fondo.
  mDep.userData.nivel = (n) => { const k = Math.min(1.4, Math.max(0.01, (0.862 + 0.068 * n - 0.835) / 0.09)); trozo('nivel').mover(estira.makeScale(1, k, 1).setPosition(0, (1 - k) * (0.835 - 0.9), 0)); };
  mDep.userData.destapar = (si) => { if (si) trozo('tapa').esconder(); else trozo('tapa').volver(); };
  mDep.add(atlas.calcas([['nivel', 0.0917, 0.1, [0.1018, -0.0033, 0], [0, G, 0]], ['nivel', 0.0917, 0.1, [0.02, -0.0033, 0.0594]]])); // las rayas de mínimo y máximo, por los dos lados que se ven
  registrar('deposito', mDep, { abajo: [1.02, -1.25], arriba: [1.0, -0.95], vista: [0.4, 1.0, 0.35], radio: 0.9 });

  const ms = c(); const pms = [[0.432, 0.989, 0.028], [0.47, 1.004, 0.012], [0.53, 1.008, -0.03], [0.6, 0.985, -0.085], [0.66, 0.972, -0.125], [0.745, 0.985, -0.14]];
  ms.ducto(pms, (u) => 0.0265 + 0.002 * Math.sin(u * Math.PI), A.caucho, 36);
  ms.abrazadera(0.0275, [0.452, 0.998, 0.02], [1, 0.3, -0.45]); ms.abrazadera(0.0275, [0.722, 0.98, -0.138], [1, 0.1, -0.1]);
  registrar('manguera-superior', ms.malla([0.58, 0.995, -0.06]), { ...DER, abajo: [2.05, 1.25], arriba: [1.9, 0.85], vista: [0.25, 1.0, 0.75], radio: 0.85, salida: [0, 0.2, 0.05], mesa: [0.5, -0.2, [0, 0, 0]] });

  const mi = c();
  mi.ducto([[0.372, 0.68, -0.08], [0.39, 0.645, -0.1], [0.46, 0.57, -0.14], [0.6, 0.54, -0.21], [0.74, 0.575, -0.22]], () => 0.0245, A.caucho, 32);
  mi.abrazadera(0.025, [0.392, 0.643, -0.102], [0.5, -0.8, -0.35]); mi.abrazadera(0.025, [0.715, 0.567, -0.22], [1, 0.25, 0]);
  registrar('manguera-inferior', mi.malla([0.55, 0.58, -0.17]), { abajo: [2.05, -1.25], arriba: [2.0, -0.85], vista: [0.5, 0.3, -1], radio: 0.95, salida: [0, -0.15, -0.1], mesa: [-0.4, -0.2, [0, 0, 0]] });
}
