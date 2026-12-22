// Aire y gases: filtro, turbo, admisión, múltiple de escape y sus mangueras.
// Distribución tomada de una foto real; formas esquemáticas: verificar en manual de taller Isuzu 4JB1T.
import * as THREE from 'three';
import { Constructor, A } from '../nucleo/constructor.js';
import { ruedaTurbo } from './mecanica.js';
import { ronda, brida } from './formas.js';

const G = Math.PI / 2;
const OXIDO = ['#54392c', 0.45, 0.72];
const TURBO = { abajo: [1.35, 1.25], arriba: [1.35, 0.85] };
const FUNDIDO = ['#858b8d', 0.75, 0.42]; const ZINC = ['#cfd3c4', 0.85, 0.3];
const NEGRO = ['#1c1f22', 0.05, 0.42]; const GOMA = ['#202326', 0, 0.62];

// Carcasa de turbo: caracol que se va abriendo hasta su boca.
function caracol(k, [x, y, z], R, r1, r2, desde, boca, a) {
  const pts = [];
  for (let i = 0; i <= 14; i++) { const t = desde + (i / 14) * Math.PI * 1.8; pts.push([x, y + Math.sin(t) * R, z + Math.cos(t) * R]); }
  k.ducto([...pts, boca], (u) => r1 + (r2 - r1) * u, a, 44, 16);
  k.torno([[0, -r2 * 0.75], [R, -r2 * 0.75], [R, r2 * 0.75], [0, r2 * 0.75]], a, [x, y, z], 'x', 26);
}

export function crearAire(registrar, atlas) {
  const c = () => new Constructor();

  // ---------- Múltiple de escape, turbo y bajante ----------
  const mu = c();
  for (let i = 0; i < 4; i++) {
    mu.ducto([[-0.21 + i * 0.14, 0.92, 0.125], [-0.21 + i * 0.135, 0.928, 0.165], [-0.17 + i * 0.105, 0.92, 0.2]], () => 0.022, OXIDO, 10, 14);
    brida(mu, { y: 0, z: 0, r: 0.0275 }, [-1, 1].map((s) => ({ y: s * 0.022, z: s * 0.026, r: 0.0115 })), 0.011, OXIDO, [-0.21 + i * 0.14, 0.92, 0.1325], [], [0, -G, 0]);
    for (const s of [-1, 1]) mu.cil(0.0068, 0.0068, 0.009, ZINC, [-0.21 + i * 0.14 - s * 0.026, 0.92 + s * 0.022, 0.1425], 'z', 6);
  }
  mu.capsula([-0.19, 0.918, 0.2], [0.18, 0.918, 0.2], 0.03, OXIDO, 16);
  mu.ducto([[-0.05, 0.918, 0.2], [-0.05, 0.92, 0.245]], () => 0.027, OXIDO, 4, 14);
  mu.caja(0.074, 0.074, 0.012, OXIDO, [-0.05, 0.92, 0.24], [0, 0, 0], 0.004);
  registrar('multiple-escape', mu.malla([0, 0.92, 0.18]), { ...TURBO, vista: [0.1, 0.9, 0.9], radio: 0.9 });

  const tu = c();
  caracol(tu, [-0.05, 0.93, 0.302], 0.046, 0.013, 0.029, 0.4, [-0.05, 0.92, 0.262], OXIDO);
  tu.caja(0.074, 0.074, 0.013, OXIDO, [-0.05, 0.92, 0.2545], [0, 0, 0], 0.004);
  for (const [sy, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) tu.cil(0.006, 0.006, 0.03, ZINC, [-0.05 + sz * 0.029, 0.92 + sy * 0.029, 0.256], 'z', 6);
  tu.torno([[0.036, -0.035], [0.036, -0.026], [0.026, -0.02], [0.026, 0.02], [0.05, 0.024], [0.05, 0.032]], A.hierro, [0.002, 0.93, 0.302], 'x', 24);
  caracol(tu, [0.055, 0.93, 0.302], 0.044, 0.011, 0.027, -4.1, [0.055, 0.975, 0.342], FUNDIDO);
  tu.torno([[0.048, 0.0], [0.043, 0.014], [0.036, 0.02], [0.036, 0.05], [0.039, 0.052], [0.039, 0.058], [0.031, 0.058], [0.029, 0.03], [0.012, 0.02], [0, 0.034]], FUNDIDO, [0.07, 0.93, 0.302], 'x', 28);
  ruedaTurbo(tu, 0.094, 0.0275, 0.021, 10, 1, ['#d3d8db', 0.9, 0.25], 0.93, 0.302).cil(0.005, 0.005, 0.007, A.acero, [0.1205, 0.93, 0.302], 'x', 8); // rueda del compresor: la mueve la turbina, al otro lado del eje
  tu.marcar('eje', 12);
  tu.torno([[0, 0], [0.022, 0.002], [0.024, 0.016], [0.018, 0.024], [0, 0.026]], ZINC, [0.005, 0.99, 0.352], 'y', 20); // válvula de descarga
  tu.capsula([0.005, 0.99, 0.352], [-0.045, 0.965, 0.35], 0.0045, A.acero, 8);
  registrar('turbo', tu.malla([0.02, 0.93, 0.3]), { ...TURBO, vista: [0.45, 0.85, 0.9], radio: 0.8, salida: [0, 0.05, 0.2], mesa: [0.05, 0, [0, 0, 0]], carga: true });

  const ta = c();
  ta.tubo([[0, 0.9, 0.3], [0, 0.75, 0.24], [0.01, 0.62, 0.17], [0, 0.56, 0.14]], 0.0095, A.acero, 20);
  ta.cil(0.014, 0.014, 0.012, A.laton, [0, 0.893, 0.298], 'y', 6);
  ta.cil(0.013, 0.013, 0.02, A.laton, [0.001, 0.575, 0.147], 'z', 6);
  registrar('tubo-aceite-turbo', ta.malla([0, 0.73, 0.23]), { ...TURBO, vista: [0.5, 0.2, 1], radio: 0.8, salida: [0.03, -0.04, 0.16], mesa: [0.4, 0.1, [G, 0, 0]] });

  const bj = c();
  bj.ducto([[-0.085, 0.925, 0.302], [-0.13, 0.905, 0.306], [-0.18, 0.8, 0.312], [-0.23, 0.64, 0.31], [-0.34, 0.5, 0.29]], () => 0.028, OXIDO, 26);
  const tres = []; ronda(3, (s, t) => tres.push({ y: 0.923 + s * 0.0385, z: 0.302 + t * 0.0385, r: 0.0118 }), 0.5);
  brida(bj, { y: 0.923, z: 0.302, r: 0.0345 }, tres, 0.01, OXIDO, [-0.088, 0, 0]);
  for (const { y, z } of tres) bj.cil(0.0068, 0.0068, 0.01, ZINC, [-0.0975, y, z], 'x', 6);
  registrar('bajante', bj.malla([-0.2, 0.72, 0.3]), { ...TURBO, vista: [-0.3, 0.6, 1], radio: 0.95, salida: [-0.04, -0.05, 0.14], quieto: true });

  // ---------- Admisión: cámara fundida grande al lado izquierdo, por encima de los tubos ----------
  const AD = { abajo: [1.3, -1.25], arriba: [1.3, -0.85] };
  const ad = c();
  ad.lamina((u, v) => { // cuerpo: alto y redondo atrás, más angosto y caído hacia el frente
    const a = v * Math.PI * 2; const punta = Math.min(1, Math.sin(Math.PI * Math.min(0.5, Math.min(u, 1 - u) * 3.2)) ** 0.55);
    const alto = 0.058 - 0.016 * u; const ancho = 0.063 - 0.012 * u; const p = (t) => Math.sign(t) * Math.abs(t) ** 0.72;
    return [-0.3 + 0.42 * u, 1.008 - 0.022 * u * u + p(Math.sin(a)) * alto * punta, -0.268 + p(Math.cos(a)) * ancho * punta];
  }, 30, 26, FUNDIDO);
  for (let i = 0; i < 4; i++) { const x = -0.21 + i * 0.14; ad.ducto([[Math.min(x, 0.09), 0.975, -0.262], [x * 0.98, 0.935, -0.235], [x, 0.918, -0.19], [x, 0.915, -0.13]], () => 0.0225, FUNDIDO, 12, 14); ad.caja(0.062, 0.05, 0.012, FUNDIDO, [x, 0.915, -0.133], [0, 0, 0], 0.005); }
  ad.caja(0.09, 0.012, 0.075, FUNDIDO, [-0.235, 1.066, -0.268], [0, 0, 0], 0.005); // brida trasera
  for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) ad.cil(0.0065, 0.0065, 0.009, ZINC, [-0.235 + sx * 0.035, 1.074, -0.268 + sz * 0.028], 'y', 6);
  ad.ducto([[-0.005, 1.03, -0.255], [0.002, 1.045, -0.225], [0.01, 1.052, -0.198]], (u) => 0.034 - 0.006 * u, FUNDIDO, 8); // boca de entrada
  ad.capsula([-0.225, 0.985, -0.33], [-0.225, 1.03, -0.345], 0.012, NEGRO); // válvula de vacío zincada
  ad.torno([[0, 0], [0.034, 0.002], [0.039, 0.009], [0.039, 0.013], [0.03, 0.022], [0.014, 0.027], [0.013, 0.036], [0, 0.037]], ZINC, [-0.225, 1.033, -0.345], 'y', 26);
  registrar('admision', ad.malla([0, 0.98, -0.25]), { ...AD, vista: [0.35, 1.1, -0.7], radio: 1.1 });

  // Tubo de presión: codo de goma, tubo fundido "DIESEL TURBO" y manguera a la cámara
  const mp = c();
  mp.ducto([[0.055, 0.968, 0.342], [0.053, 1.015, 0.338], [0.045, 1.058, 0.302], [0.037, 1.073, 0.24], [0.033, 1.074, 0.176]], (u) => 0.0335 + 0.0008 * Math.sin(u * 120), GOMA, 60, 20);
  mp.ducto([[0.033, 1.074, 0.19], [0.03, 1.074, 0.05], [0.025, 1.071, -0.09]], (u) => 0.0295 + 0.004 * (u < 0.06 || u > 0.94), FUNDIDO, 18, 22);
  mp.ducto([[0.025, 1.071, -0.075], [0.02, 1.068, -0.13], [0.012, 1.056, -0.195], [0.008, 1.05, -0.212]], (u) => 0.0345 + 0.002 * Math.sin(u * Math.PI), GOMA, 16, 20);
  for (const [r, p, d] of [[0.0345, [0.0545, 0.985, 0.3415], [0, 1, 0]], [0.0345, [0.0335, 1.074, 0.187], [0, 0, 1]], [0.0358, [0.0245, 1.0705, -0.09], [0, 0, 1]], [0.0355, [0.0125, 1.057, -0.19], [0, 0.2, 1]]]) mp.abrazadera(r, p, d);
  mp.caja(0.05, 0.02, 0.112, NEGRO, [0.036, 1.095, 0.05], [0, 0, -0.32], 0.005); // placa
  const mPres = mp.malla([0.03, 1.05, 0.08]);
  registrar('manguera-presion', mPres, { abajo: [1.45, 1.25], arriba: [1.45, 0.85], vista: [0.75, 0.95, 0.35], radio: 0.9, salida: [0.0, 0.2, 0.05], mesa: [0.45, -0.05, [0, 0, 0]] });
  mPres.add(atlas.calca('dieselturbo', 0.106, 0.046, [0.036 + 0.0035 - 0.03, 1.095 + 0.0104 - 1.05, 0.05 - 0.08], [-G, 0.32, G]));

  const cp = c();
  cp.tubo([[0.105, 0.985, -0.268], [0.15, 0.995, -0.278], [0.195, 0.99, -0.268], [0.212, 0.962, -0.236], [0.212, 0.93, -0.215]], 0.0062, ['#2c3b52', 0, 0.8], 24);
  registrar('manguera-compensador', cp.malla([0.16, 0.97, -0.26]), { ...AD, abajo: [1.55, -1.25], arriba: [1.5, -0.85], vista: [0.4, 1.0, -0.75], radio: 0.55, salida: [0, 0.07, -0.08], mesa: [0.2, 0.1, [0, 0, 0]] });

  // ---------- Filtro de aire: olla redonda, adelante a la izquierda ----------
  const FA = { abajo: [1.95, -1.25], arriba: [1.85, -0.95] };
  const O = [0.52, 0.83, -0.44];
  const fi = c();
  fi.torno([[0, -0.1], [0.115, -0.1], [0.138, -0.09], [0.148, -0.065], [0.15, 0.062], [0.161, 0.068], [0.161, 0.08], [0.143, 0.08], [0.14, 0.07], [0.138, -0.075], [0.125, -0.086], [0, -0.086]], NEGRO, O, 'y', 40);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; fi.capsula([O[0] + Math.cos(a) * 0.15, 0.77, O[2] + Math.sin(a) * 0.15], [O[0] + Math.cos(a) * 0.151, 0.88, O[2] + Math.sin(a) * 0.151], 0.004, NEGRO, 6); }
  for (let i = 0; i < 5; i++) { // ganchos de alambre
    const a = 0.35 + (i / 5) * Math.PI * 2; const ca = Math.cos(a); const sa = Math.sin(a);
    const p = (r, y, l) => [O[0] + ca * r - sa * l, y, O[2] + sa * r + ca * l];
    fi.tubo([p(0.156, 0.875, -0.013), p(0.168, 0.905, -0.014), p(0.17, 0.94, -0.012), p(0.158, 0.955, 0), p(0.17, 0.94, 0.012), p(0.168, 0.905, 0.014), p(0.156, 0.875, 0.013)], 0.0023, ZINC, 26);
    fi.capsula(p(0.158, 0.876, -0.014), p(0.158, 0.876, 0.014), 0.005, ZINC, 8);
  }
  registrar('filtro-aire', fi.malla(O), { ...FA, vista: [0.55, 1.2, -0.45], radio: 1, salida: [0, 0.35, 0], mesa: [-0.4, 0.05, [0, 0, 0]] });

  const ef = c();
  ef.lamina((u, v) => { const a = v * Math.PI * 2; const r = Math.round(v * 144) % 2 ? 0.104 : 0.097; return [O[0] + Math.cos(a) * r, 0.75 + 0.14 * u, O[2] - Math.sin(a) * r]; }, 1, 144, ['#e3cf8f', 0, 0.9]);
  ef.cil(0.06, 0.06, 0.14, ['#8a8f93', 0.4, 0.6], [O[0], 0.82, O[2]], 'y', 28);
  for (const y of [0.744, 0.89]) ef.torno([[0.05, 0], [0.108, 0], [0.112, 0.006], [0.108, 0.013], [0.05, 0.013]], ['#c8622a', 0, 0.7], [O[0], y, O[2]], 'y', 32);
  registrar('elemento-aire', ef.malla([O[0], 0.82, O[2]]), { ...FA, vista: [0.45, 1.5, -0.4], radio: 0.85, salida: [0, 0.24, 0], mesa: [0.05, 0, [0, 0, 0]] });

  const tf = c();
  tf.torno([[0.158, 0], [0.16, 0.012], [0.15, 0.021], [0.13, 0.024], [0.118, 0.031], [0.092, 0.034], [0.083, 0.04], [0.083, 0.05]], NEGRO, [O[0], 0.911, O[2]], 'y', 40);
  for (let i = 0; i < 5; i++) { const a = 0.35 + (i / 5) * Math.PI * 2; tf.caja(0.026, 0.012, 0.036, NEGRO, [O[0] + Math.cos(a) * 0.152, 0.93, O[2] + Math.sin(a) * 0.152], [0, -a, 0], 0.004); }
  // Codo grande en forma de domo
  tf.agregar(new THREE.SphereGeometry(0.083, 30, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), NEGRO, [O[0], 0.968, O[2]], [0, 0, 0], [1, 1.03, 1]);
  tf.ducto([[0.525, 0.965, -0.446], [0.495, 0.978, -0.41], [0.458, 0.99, -0.365], [0.425, 0.997, -0.325], [0.412, 0.999, -0.309]], (u) => 0.078 - 0.041 * Math.min(1, u * 1.1), NEGRO, 20, 26);
  tf.torno([[0.085, 0], [0.0862, 0], [0.0862, 0.012], [0.085, 0.012]], ['#8d959b', 0.8, 0.35], [O[0], 0.955, O[2]], 'y', 36);
  tf.capsula([0.6, 0.961, -0.45], [0.6, 0.961, -0.425], 0.006, A.azul, 8);
  registrar('tapa-filtro-aire', tf.malla([O[0], 0.95, O[2]]), { ...FA, vista: [0.75, 1.0, -0.3], radio: 0.9, salida: [0.02, 0.2, 0], mesa: [0.42, 0.05, [0, 0, 0]] });

  // Manguera de admisión: fuelle, curva sobre el frente de la culata y bajada al turbo
  const ma = c();
  ma.ducto([[0.424, 0.997, -0.324], [0.395, 1.002, -0.285], [0.345, 1.012, -0.2], [0.318, 1.022, -0.1], [0.309, 1.032, 0.0], [0.3, 1.043, 0.09], [0.268, 1.046, 0.17], [0.226, 1.025, 0.242], [0.2, 0.975, 0.288], [0.165, 0.938, 0.302], [0.118, 0.93, 0.302]],
    (u) => 0.0375 + 0.0034 * Math.min(1, Math.max(0, (0.055 - u) / 0.02)) + (u > 0.13 && u < 0.41 ? 0.0036 * Math.sin((u - 0.13) / 0.28 * Math.PI * 2 * 10 - G) : 0), GOMA, 150, 20);
  for (const [p, d] of [[[0.408, 0.999, -0.303], [-1, 0, 1.3]], [[0.361, 1.008, -0.23], [-0.5, 0, 1]], [[0.247, 1.038, 0.208], [-0.5, -0.4, 1]], [[0.133, 0.931, 0.302], [1, 0, 0]]]) ma.abrazadera(p[2] < -0.29 ? 0.0414 : 0.0384, p, d, undefined, p[2] < -0.29 ? A.azul : undefined);
  const mAdm = ma.malla([0.29, 1.0, 0.0]);
  registrar('manguera-admision', mAdm, { ...TURBO, abajo: [2.05, 1.25], arriba: [1.75, 0.85], vista: [0.9, 1.0, 0.25], radio: 0.95, salida: [0.03, 0.18, 0], mesa: [-0.05, -0.2, [0, 0, 0]] });
  mAdm.add(atlas.calca('isuzu', 0.095, 0.024, [0.312 - 0.29, 1.0765 - 1.0, 0.045], [-G, 0.2, G], (x, y) => 0.0012 - 0.12 * x - y * y * 14));
}
