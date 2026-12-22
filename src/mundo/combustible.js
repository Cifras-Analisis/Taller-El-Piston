// Alimentación de ACPM: filtro, separador de agua, bomba de inyección, inyectores y calentadores.
// Distribución tomada de una foto real; formas parecidas pero esquemáticas: verificar en manual de taller Isuzu 4JB1T.
import * as THREE from 'three';
import { Constructor, A } from '../nucleo/constructor.js';
import { mat } from '../nucleo/materiales.js';
import { Trozo } from './trozos.js';
import { ronda, rosca, hueco, brida, muelle, tuerca, filtroEnroscable } from './formas.js';

const G = Math.PI / 2;
const FILTRO = { abajo: [1.45, -1.25], arriba: [1.45, -0.85] };
const FUNDIDO = ['#858b8d', 0.75, 0.42]; const ZINC = ['#cfd3c4', 0.85, 0.3]; const CABEZA = ['#7c858c', 0.88, 0.38];
const NEGRO = ['#1c1f22', 0.05, 0.42];

export function crearCombustible(registrar) {
  const c = () => new Constructor();

  // ---------- Filtro de ACPM con bomba de cebado ----------
  const F = [0.08, -0.5]; // x, z del filtro
  const cb = c();
  cb.torno([[0, 0], [0.046, 0], [0.051, 0.008], [0.051, 0.024], [0.045, 0.034], [0.034, 0.04], [0, 0.04]], FUNDIDO, [F[0], 0.96, F[1]], 'y', 28);
  cb.torno([[0.035, 0], [0.043, 0.004], [0.043, 0.012], [0.032, 0.018], [0.028, 0.021], [0.027, 0.036], [0.021, 0.043], [0, 0.044]], ZINC, [F[0], 1.0, F[1]], 'y', 28).marcar('perilla');
  for (const [x, z] of [[0.15, -0.478], [0.012, -0.514]]) { // salidas con tornillo hueco
    cb.capsula([F[0], 0.978, F[1]], [x, 0.978, z], 0.0125, FUNDIDO, 12);
    cb.cil(0.0145, 0.0145, 0.02, ZINC, [x, 0.98, z], 'y', 20); cb.cil(0.0105, 0.0105, 0.034, ZINC, [x, 0.98, z], 'y', 6);
  }
  cb.caja(0.115, 0.135, 0.007, NEGRO, [F[0] + 0.005, 0.925, F[1] + 0.056], [0, 0, 0], 0.003); // soporte negro
  cb.caja(0.007, 0.135, 0.05, NEGRO, [F[0] + 0.062, 0.925, F[1] + 0.035], [0, 0, 0], 0.003);
  for (const y of [0.885, 0.965]) cb.cil(0.0075, 0.0075, 0.01, ZINC, [F[0] - 0.03, y, F[1] + 0.061], 'z', 6);
  cb.tubo([[0.15, 0.978, -0.47], [0.185, 0.972, -0.42], [0.2, 0.93, -0.33], [0.172, 0.895, -0.262], [0.148, 0.879, -0.232]], 0.0085, A.caucho, 24);
  registrar('bomba-cebado', cb.malla([F[0], 1.0, F[1]]), { ...FILTRO, vista: [0.55, 0.9, -0.12], radio: 0.7 });

  const fc = filtroEnroscable(c(), F, 0.826, 0.959, 0.0455, ['#e9edef', 0.05, 0.38], [0.062, 0.09]);
  fc.torno([[0.0457, 0.872], [0.0461, 0.872], [0.0461, 0.877], [0.0457, 0.877]], A.azul, [F[0], 0, F[1]], 'y', 32);
  registrar('filtro-combustible', fc.malla([F[0], 0.892, F[1]]), { ...FILTRO, vista: [0.75, 0.8, -0.12], radio: 0.72, salida: [0, -0.13, -0.05], giro: 'y', mesa: [0.1, 0.05, [0, 0, 0]] });

  // Separador: vaso que deja ver el agua (pesa más y se queda abajo) y un aro rojo que flota sobre ella
  const [sx, sz] = [-0.045, -0.53]; const sp = c(); const VASO = { fondo: 0.853, boca: 0.938 };
  const radioVaso = (y) => { const u = (y - VASO.fondo) / (VASO.boca - VASO.fondo); return u < 0.18 ? 0.022 + 0.0085 * Math.sin((u / 0.18) * G) : 0.0305 + 0.0035 * ((u - 0.18) / 0.82); };
  sp.torno([[0, 0], [0.0365, 0], [0.0385, 0.003], [0.0385, 0.0125], [0.0365, 0.019], [0.026, 0.0275], [0, 0.0295]], FUNDIDO, [sx, 0.938, sz], 'y', 30);
  sp.capsula([sx, 0.957, sz], [sx - 0.022, 0.957, sz], 0.0082, FUNDIDO, 12).capsula([sx, 0.957, sz], [sx + 0.027, 0.957, sz + 0.002], 0.0082, FUNDIDO, 12);
  sp.torno([[0, VASO.fondo], ...Array.from({ length: 33 }, (_, i) => { const y = VASO.fondo + (i / 32) * (VASO.boca - VASO.fondo); return [radioVaso(y), y]; })], ['#d8b45a', 0, 0.12], [sx, 0, sz], 'y', 30).marcar('vaso');
  sp.torno([[1, -0.0022], [1.03, -0.0022], [1.03, 0.0022], [1, 0.0022]], A.rojo, [sx, 0.862, sz], 'y', 30, [0.0312, 1, 0.0312]).marcar('aro');
  sp.torno([[radioVaso(0.902) + 0.0002, 0.9012], [radioVaso(0.902) + 0.0004, 0.9012], [radioVaso(0.902) + 0.0004, 0.9026], [radioVaso(0.902) + 0.0002, 0.9026]], ['#f4f6f6', 0, 0.5], [sx, 0, sz], 'y', 30); // raya: si el aro sube hasta aquí, toca drenar
  sp.cil(0.011, 0.012, 0.012, NEGRO, [sx, 0.8495, sz], 'y', 14).cil(0.0095, 0.0095, 0.012, NEGRO, [sx, 0.8395, sz], 'y', 10).caja(0.032, 0.0085, 0.0055, NEGRO, [sx, 0.8365, sz], [0, 0, 0], 0.002).cil(0.0035, 0.0045, 0.01, NEGRO, [sx, 0.829, sz], 'y', 10).marcar('tapon', 3);
  sp.tubo([[-0.02, 0.957, -0.528], [-0.006, 0.97, -0.523], [0.01, 0.978, -0.515]], 0.007, A.caucho, 8);
  const mSep = sp.malla([sx, 0.9, sz]); const agua = new THREE.Color('#a9c3cd'); const acpm = new THREE.Color('#d8b45a'); const estira = new THREE.Matrix4();
  // n: 0 casi sin agua, 1 el aro en la raya. Pinta el agua desde el fondo y sube el aro
  mSep.userData.nivel = (n) => {
    const y = 0.862 + n * 0.04 - 0.9; const { vaso, aro } = mSep.geometry.userData.trozos; const { position: p, color: k } = mSep.geometry.attributes;
    for (let i = vaso.ini; i < vaso.ini + vaso.n; i++) { const t = p.getY(i) < y ? agua : acpm; k.setXYZ(i, t.r, t.g, t.b); } k.needsUpdate = true;
    const r = radioVaso(y + 0.9) / 0.0312; Trozo.de(mSep, aro).mover(estira.makeScale(r, 1, r).setPosition(0, y + 0.038, 0));
  };
  mSep.userData.nivel(0.12);
  registrar('separador', mSep, { ...FILTRO, abajo: [1.3, -1.25], arriba: [1.3, -0.85], vista: [0.1, 0.9, -0.3], radio: 0.65 });

  const mc = c();
  mc.ducto([[-0.066, 0.955, -0.53], [-0.095, 0.94, -0.522], [-0.115, 0.88, -0.505], [-0.13, 0.76, -0.48], [-0.2, 0.62, -0.46], [-0.32, 0.55, -0.45]], () => 0.0105, A.caucho, 34, 12);
  mc.abrazadera(0.0112, [-0.082, 0.949, -0.527], [1, 0.5, -0.2]);
  registrar('manguera-acpm', mc.malla([-0.12, 0.85, -0.5]), { ...FILTRO, abajo: [1.2, -1.25], arriba: [1.2, -0.85], vista: [-0.12, 1.0, -0.33], radio: 0.72, salida: [0.03, 0.12, -0.05], mesa: [0.3, 0.1, [G, 0, 0]] });

  // ---------- Bomba de inyección rotativa con tres tubos de alta ----------
  // De adelante hacia atrás: brida que la une a los piñones, cuerpo con el avance (cruzado abajo) y la tapa del gobernador (arriba),
  // y la cabeza de acero de donde salen los cuatro tubos, uno por cilindro
  const bi = c(); const [by, bz] = [0.82, -0.2]; const sale = (i) => { const a = Math.PI / 4 + i * G; return [by + Math.cos(a) * 0.0215, bz + Math.sin(a) * 0.0215]; };
  const patas = []; ronda(3, (s, t) => patas.push({ y: by + s * 0.067, z: bz + t * 0.067, r: 0.0125 }), 0.45);
  brida(bi, { y: by, z: bz, r: 0.055 }, patas, 0.012, FUNDIDO, [0.2575, 0, 0]);
  for (const { y, z } of patas) { bi.cil(0.0112, 0.0112, 0.0015, ZINC, [0.251, y, z], 'x', 16); tuerca(bi, 0.0085, 0.0075, ZINC, [0.2465, y, z], 'x'); rosca(bi, 0.0044, 0.012, ZINC, [0.2385, y, z], 'x'); }
  bi.torno([[0.0535, 0.037], [0.053, 0.022], [0.0475, 0.012], [0.0455, -0.05], [0.041, -0.056], [0, -0.056]], FUNDIDO, [0.215, by, bz], 'x', 32);
  bi.caja(0.1, 0.036, 0.08, FUNDIDO, [0.2, 0.862, bz], [0, 0, 0], 0.008).caja(0.104, 0.0045, 0.085, ['#3d4247', 0.2, 0.7], [0.2, 0.8815, bz], [0, 0, 0], 0.001).caja(0.103, 0.024, 0.084, FUNDIDO, [0.2, 0.895, bz], [0, 0, 0], 0.0095); // cuerpo, empaque y tapa del gobernador
  for (const s of [-1, 1]) for (const t of [-1, 1]) bi.cil(0.0044, 0.0044, 0.0035, ZINC, [0.2 + s * 0.043, 0.9075, bz + t * 0.033], 'y', 10);
  bi.torno([[0.032, 0], [0.034, 0.006], [0.034, 0.012], [0.022, 0.02], [0.0085, 0.0215], [0.0085, 0.026], [0, 0.026]], ZINC, [0.212, 0.9065, -0.215], 'y', 26); // compensador: siente la presión del turbo
  ronda(4, (s, t) => bi.cil(0.0045, 0.0045, 0.006, ZINC, [0.212 + s * 0.0275, 0.9215, -0.215 + t * 0.0275], 'y', 10), 0.7);
  bi.cil(0.0185, 0.0185, 0.108, FUNDIDO, [0.212, 0.777, bz], 'z', 24); // avance: adelanta la inyección cuando el motor acelera
  for (const s of [-1, 1]) { bi.caja(0.046, 0.041, 0.0065, FUNDIDO, [0.212, 0.777, bz + s * 0.057], [0, 0, 0], 0.0025); for (const t of [-1, 1]) bi.cil(0.0038, 0.0038, 0.0035, ZINC, [0.212 + t * 0.0165, 0.777 + t * 0.013, bz + s * 0.0618], 'z', 10); }
  bi.torno([[0, -0.045], [0.0155, -0.045], [0.0165, -0.041], [0.0345, -0.0385], [0.0375, -0.034], [0.0375, 0.0], [0.042, 0.003], [0.042, 0.011], [0, 0.011]], CABEZA, [0.15, by, bz], 'x', 30); // cabeza
  tuerca(bi, 0.0098, 0.0085, ZINC, [0.1015, by, bz], 'x');
  for (let i = 0; i < 4; i++) { const [y, z] = sale(i); tuerca(bi, 0.0098, 0.0125, CABEZA, [0.1085, y, z], 'x'); bi.cil(0.0078, 0.0078, 0.012, CABEZA, [0.099, y, z], 'x', 16).cil(0.0078, 0.0078, 0.012, ZINC, [0.0895, y, z], 'x', 6); }
  tuerca(bi, 0.0135, 0.009, ZINC, [0.142, 0.861, bz + 0.002], 'y'); bi.cil(0.0112, 0.0112, 0.026, ZINC, [0.142, 0.878, bz + 0.002], 'y', 20).cil(0.0078, 0.0095, 0.006, NEGRO, [0.142, 0.894, bz + 0.002], 'y', 14); rosca(bi, 0.0024, 0.011, A.laton, [0.142, 0.902, bz + 0.002]); // solenoide: corta el ACPM al apagar
  bi.capsula([0.15, 0.862, -0.225], [0.148, 0.874, -0.232], 0.0085, FUNDIDO, 12); tuerca(bi, 0.0088, 0.011, ZINC, [0.142, 0.865, -0.2335], 'z'); // entrada de ACPM
  bi.cil(0.0098, 0.0098, 0.009, ZINC, [0.24, 0.9105, -0.176], 'y', 16); tuerca(bi, 0.0078, 0.008, ZINC, [0.24, 0.919, -0.176], 'y'); // retorno
  bi.cil(0.0072, 0.0072, 0.026, A.acero, [0.176, 0.893, -0.2475], 'z', 14); // palanca del acelerador, con su resorte y sus topes
  brida(bi, { y: 0, z: 0, r: 0.0115 }, [{ y: 0.04, z: 0.011, r: 0.0068 }], 0.004, ZINC, [0.176, 0.893, -0.2595], [{ y: 0.04, z: 0.011, r: 0.0026 }], [0, -G, 0]); tuerca(bi, 0.0066, 0.005, ZINC, [0.176, 0.893, -0.264], 'z');
  muelle(bi, 0.0102, 0.0012, 3.2, 0.0085, A.acero, [0.176, 0.893, -0.2515], 'z');
  for (const [x, s] of [[0.153, -1], [0.206, 1]]) { bi.caja(0.009, 0.012, 0.012, FUNDIDO, [x, 0.9, -0.2435], [0, 0, 0], 0.002); rosca(bi, 0.0029, 0.026, ZINC, [x - s * 0.003, 0.902, -0.2465], 'x'); tuerca(bi, 0.0058, 0.004, ZINC, [x + s * 0.0062, 0.902, -0.2465], 'x'); }
  bi.caja(0.04, 0.019, 0.0012, ['#d3dade', 0.8, 0.35], [0.2, 0.858, -0.2405], [0, 0, 0]); // placa
  const alta = (k, i) => { // sube por detrás del múltiple y cae sobre su inyector
    const x = -0.21 + i * 0.14; const [y, z] = sale(i);
    k.tubo([[0.09, y, z], [0.066, y, z], [0.046, y + 0.02 + i * 0.006, bz + (z - bz) * 0.5 + 0.004], [x + 0.035, 0.945, -0.186], [x + 0.008, 1.0, -0.17], [x, 1.028, -0.146], [x, 1.018, -0.123]], 0.0042, ['#c8ced1', 0.95, 0.24], 40);
    return k.cil(0.0085, 0.0085, 0.014, ZINC, [x, 1.013, -0.1215], 'y', 6);
  };
  for (let i = 0; i < 3; i++) alta(bi, i);
  registrar('bomba-inyeccion', bi.malla([0.18, 0.84, -0.2]), { vista: [0.45, 0.95, -0.75], radio: 1, abajo: [1.6, -1.25], arriba: [1.5, -0.85] });

  // ---------- Inyectores: el 1 se puede sacar ----------
  // Cada uno va hundido en la culata y lo aprieta una brida con dos tuercas
  const IN = { abajo: [1.6, -1.25], arriba: [1.4, -0.85] };
  const forma = () => {
    const k = c().torno([[0.0078, -0.042], [0.0112, -0.036], [0.0118, -0.03], [0.0118, 0.0035], [0.0102, 0.0065], [0.0102, 0.013], [0.0078, 0.0155]], CABEZA, [0, 0, 0], 'y', 22);
    tuerca(k, 0.0142, 0.0105, ZINC, [0, 0.0085, 0]); rosca(k, 0.0068, 0.014, CABEZA, [0, 0.0215, 0]); k.cil(0.0045, 0.0045, 0.004, CABEZA, [0, 0.0295, 0], 'y', 14);
    k.capsula([0, 0.008, 0.008], [0, 0.03, 0.0125], 0.0038, A.laton, 10); // por aquí se devuelve lo que sobra
    brida(k, { y: 0, z: 0, r: 0.0152 }, [-1, 1].map((s) => ({ y: s * 0.0245, z: 0, r: 0.0086 })), 0.0075, A.hierro, [0, -0.0085, 0], [], [0, 0, G]);
    for (const s of [-1, 1]) { rosca(k, 0.0036, 0.022, ZINC, [s * 0.0245, -0.001, 0]); k.cil(0.0072, 0.0072, 0.0066, ZINC, [s * 0.0245, -0.0012, 0], 'y', 6); }
    return k;
  };
  const im = new THREE.InstancedMesh(forma().geometria(), mat.base, 3);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 3; i++) im.setMatrixAt(i, m.makeTranslation(-0.21 + i * 0.14, 0, 0));
  im.position.set(0, 0.985, -0.118);
  registrar('inyectores', im, { ...IN, vista: [0.9, 1.3, -0.5], radio: 0.9 });
  const i1 = forma();
  i1.torno([[0, -0.1015], [0.0019, -0.101], [0.0031, -0.0985], [0.0034, -0.097], [0.0034, -0.0815], [0.0071, -0.0795], [0.0086, -0.0765], [0.0086, -0.0525], [0.0074, -0.049], [0.0074, -0.041]], ['#aeb6bb', 0.92, 0.3], [0, 0, 0], 'y', 24); // tuerca de la tobera y la punta
  ronda(5, (s, t) => i1.esfera(0.00062, ['#07080a', 0, 1], [s * 0.0024, -0.0995, t * 0.0024], [1, 1, 1], 7)); // huequitos por donde rocía
  i1.torno([[0.0036, -0.0815], [0.0088, -0.0815], [0.0088, -0.0795], [0.0036, -0.0795]], ['#b5622e', 0.85, 0.32], [0, 0, 0], 'y', 22).aro(0.0114, 0.0016, A.caucho, [0, -0.026, 0], 'y', 22); // arandela de cobre y anillo de caucho
  const inyector = i1.malla();
  inyector.position.set(0.21, 0.985, -0.118);
  registrar('inyector', inyector, { ...IN, vista: [0.35, 1.8, -0.7], radio: 0.6, salida: [0, 0.16, -0.03], mesa: [0.1, 0.1, [0, 0, G]] });
  registrar('tubo-alta', alta(c(), 3).malla([0.17, 0.95, -0.18]), { ...IN, vista: [0.45, 1.1, -0.75], radio: 0.7, salida: [0.1, 0.07, -0.02], mesa: [-0.2, 0.1, [0, 0, 0]] });
  const rt = c();
  rt.tubo([[0.235, 1.024, -0.11], [0.21, 1.028, -0.107], [0.14, 1.03, -0.104], [0.07, 1.028, -0.107], [0, 1.03, -0.104], [-0.07, 1.028, -0.107], [-0.14, 1.03, -0.104], [-0.21, 1.028, -0.107], [-0.262, 1.01, -0.12], [-0.31, 0.95, -0.15]], 0.0045, A.caucho, 44);
  registrar('retorno', rt.malla([0, 1.028, -0.107]), { ...IN, vista: [0.35, 1.5, -0.6], radio: 0.75, salida: [0, 0.07, -0.03], quieto: true });

  // ---------- Calentadores: punta delgada que se pone roja, rosca, tuerca y el borne por donde entra la corriente ----------
  const cl = c();
  for (let i = 0; i < 4; i++) {
    const x = -0.165 + i * 0.125; const y = 0.963;
    cl.torno([[0, 0.046], [0.0018, 0.0455], [0.0025, 0.044], [0.0025, 0.018], [0.0036, 0.0165], [0.0036, 0.008]], ['#59524e', 0.75, 0.42], [x, y, -0.135], 'z', 14);
    rosca(cl, 0.0052, 0.016, ZINC, [x, y, -0.1215], 'z'); cl.cil(0.0085, 0.0085, 0.0095, ZINC, [x, y, -0.1345], 'z', 6).cil(0.006, 0.0066, 0.004, ZINC, [x, y, -0.141], 'z', 16).cil(0.0042, 0.0042, 0.0035, ['#8c2f25', 0, 0.5], [x, y, -0.1445], 'z', 14);
    rosca(cl, 0.0025, 0.031, A.laton, [x, y, -0.1615], 'z');
  }
  registrar('calentadores', cl.malla([0.02, 0.963, -0.13]), { ...IN, vista: [0.55, 1.5, -0.4], radio: 0.65, salida: [0, 0.12, -0.03], mesa: [0.25, 0.05, [0, 0, 0]] });
  const br = c();
  br.caja(0.4, 0.011, 0.003, A.laton, [0.022, 0.963, -0.1645]);
  for (let i = 0; i < 4; i++) br.cil(0.0068, 0.0068, 0.005, A.acero, [-0.165 + i * 0.125, 0.963, -0.169], 'z', 6);
  br.tubo([[0.215, 0.963, -0.168], [0.26, 0.965, -0.2], [0.27, 0.94, -0.28], [0.2, 0.9, -0.36], [-0.1, 0.84, -0.42]], 0.005, A.amarillo, 18);
  registrar('barra-calentadores', br.malla([0.02, 0.963, -0.167]), { ...IN, vista: [0.55, 1.5, -0.4], radio: 0.65, salida: [0, 0.1, -0.02], quieto: true });
}
