// Paisaje de la vía: cielo, montañas y tramos de carretera que se repiten a medida que avanzas.
import * as THREE from 'three';
import { Constructor, A } from '../nucleo/constructor.js';
import { mat } from '../nucleo/materiales.js';
import { moverVia, giroVia, subidaVia } from './camino.js';
import { pino, eucalipto, arbusto, frailejon, vaca, casa, cerca, poste, piedra } from './decorado.js';
import { fachada } from './fachada.js';
import { Trafico, gruaPlataforma } from './trafico.js';

export const HORIZONTE = 0xcfe0e8;
export const TRAMO = 44;      // largo de cada pedazo de vía, en metros
export const META = 252;      // dónde se frena para entrar al taller
const TALLER = 6;             // número del tramo que tiene la fachada

const semilla = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Ruido suave de dos dimensiones, entre -1 y 1
function ruido(x, z) {
  const h = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
  const i = Math.floor(x); const j = Math.floor(z); const u = suave(0, 1, x - i); const v = suave(0, 1, z - j);
  return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
}

// Altura del suelo. En los bordes del tramo todas las variantes coinciden y así empatan.
function altura(x, z, v) {
  const w = suave(0, 10, TRAMO / 2 - Math.abs(x)); // 0 en los bordes, 1 adentro
  if (z > 2) {
    const d = z - (6.4 + ((v.plano || 6.4) - 6.4) * w);
    if (d < 0) return -0.012 + 0.02 * w * ruido(x * 0.9, z * 0.9) * suave(2.2, 4.5, z);
    return -0.012 + 0.075 * d + 0.0013 * d * d + w * suave(0, 12, d) * (1.6 * ruido(x * 0.09 + v.n * 9, z * 0.09) + 0.4 * ruido(x * 0.3, z * 0.3)) + w * (v.corte || 0) * suave(0, 3.4, d);
  }
  const d = -9.9 - z;
  return -0.012 - 0.24 * d + 0.0021 * d * d + w * suave(0, 14, d) * 1.5 * ruido(x * 0.08 + v.n * 5, z * 0.08);
}

const PASTO = ['#74934f', 0, 1];
const CULTIVOS = ['#7f9c55', '#6b8b49', '#93a65e', '#5f8248', '#a3a766', '#89785a', '#6f9150'];

function suelo(c, v) {
  const der = [2.2, 3, 4, 5, 6.2, 7.2, 8.4, 9.8, 11.5, 13.5, 16, 19, 22.5, 27, 32, 38, 46, 56, 68, 84, 104];
  const izq = [9.9, 10.6, 11.6, 13, 15, 17.5, 20.5, 24, 28, 33, 38, 44, 51, 59, 68, 79, 92, 108].map((z) => -z);
  const punto = (zs) => (u, w) => { const x = (w - 0.5) * TRAMO; const z = zs[Math.round(u * (zs.length - 1))]; return [x, altura(x, z, v), z]; };
  const tono = (x, y, z) => 0.95 + 0.13 * ruido(x * 0.35, z * 0.35) + 0.08 * ruido(x * 1.7, z * 1.7);
  c.lamina(punto(der), der.length - 1, 32, v.pasto || PASTO).matiz(tono);
  // El valle del otro lado se ve como una colcha de cultivos
  c.lamina((u, w) => { const p = punto(izq)(u, w); return p; }, izq.length - 1, 32, PASTO);
  c.pintar((x, y, z) => { if (z > -17) return PASTO[0]; const i = Math.floor((x + z * 0.35 + 200) / 11); const j = Math.floor((z - x * 0.18) / 13); return CULTIVOS[Math.abs((i * 7 + j * 13 + v.n * 3) % CULTIVOS.length)]; }, true).matiz((x, y, z) => 0.93 + 0.12 * ruido(x * 0.4, z * 0.4) + (z < -17 ? 0.05 * Math.sin(x * 5) : 0));
}

// La calzada: franjas pegadas una a la otra (sin nada encimado, para que no parpadeen a lo lejos).
function calzada(c) {
  const ASF = ['#565c62', 0, 0.92]; const HUELLA = ['#4a5056', 0, 0.86]; const BERMA = ['#958c7d', 0, 1]; const BL = ['#e8ebea', 0, 0.8]; const AM = ['#e9ac22', 0, 0.75];
  const franjas = [[2.3, BERMA], [0.6, ['#8d8576', 0, 1]], [-1.66, BL], [-1.78, ASF], [-2.35, HUELLA], [-2.95, ASF], [-3.85, HUELLA], [-4.45, ASF], [-5.05, AM], [-5.15, ASF], [-5.25, 'corta'], [-5.35, ASF], [-5.95, HUELLA], [-6.55, ASF], [-7.45, HUELLA], [-8.05, ASF], [-8.62, BL], [-8.74, BERMA], [-10, null]];
  for (let i = 0; i < franjas.length - 1; i++) {
    const [z1, col] = franjas[i]; const z2 = franjas[i + 1][0];
    if (col === 'corta') { // línea a trazos
      for (let k = 0; k < TRAMO / 2; k++) c.lamina((u, v) => [(k + v) * 2 - TRAMO / 2, 0, z2 + (z1 - z2) * u], 1, 1, k % 4 < 2 ? AM : ASF);
      continue;
    }
    const tierra = col[2] === 1;
    c.lamina((u, v) => { const z = z2 + (z1 - z2) * u; return [(v - 0.5) * TRAMO, tierra ? -0.004 - 0.008 * Math.abs(ruido(v * 90, z)) : 0, z]; }, tierra ? 5 : 1, tierra ? 40 : 22, col);
    c.matiz((x, y, z) => 1 + 0.06 * ruido(x * 0.6, z * 2) + (tierra ? 0.12 * ruido(x * 3, z * 3) : 0));
  }
}

// Defensa metálica en forma de W, del lado del valle
function defensa(c) {
  const perfil = [[0.5, 0], [0.55, 0.05], [0.6, 0.0], [0.65, 0], [0.7, 0.05], [0.75, 0]];
  c.lamina((u, v) => { const [y, s] = perfil[Math.round(u * 5)]; return [(0.5 - v) * TRAMO, y, -9.62 + s]; }, 5, 14, ['#b9c1c6', 0.75, 0.4]);
  for (let x = -TRAMO / 2 + 2; x < TRAMO / 2; x += 4) c.caja(0.09, 0.85, 0.12, ['#8f989e', 0.6, 0.5], [x, 0.32, -9.72], [0, 0, 0], 0.015);
}

// Qué lleva cada tramo. La "estación" es donde está varada la camioneta.
const VARIANTES = {
  estacion: { n: 1, plano: 7.4 },
  potrero: { n: 2 },
  bosque: { n: 3, corte: 1.7 },
  finca: { n: 4, plano: 14 },
  papa: { n: 5, plano: 9 },
  taller: { n: 6, plano: 16 },
};
const ORDEN = ['potrero', 'bosque', 'finca', 'papa', 'potrero', 'bosque'];
const variante = (i) => (i === 0 ? 'estacion' : i === TALLER ? 'taller' : i === TALLER + 1 ? 'bosque' : ORDEN[((i - 1) % 6 + 6) % 6]);

function tramo(nombre) {
  const v = VARIANTES[nombre]; const c = new Constructor(); const azar = semilla(v.n * 977 + 13);
  const y = (x, z) => altura(x, z, v); const en = (x, z) => [x, y(x, z), z]; const M = TRAMO / 2;
  suelo(c, v); calzada(c); defensa(c);
  // Valle: pinos y eucaliptos ladera abajo
  for (let i = 0; i < 9; i++) { const x = -M + 3 + azar() * (TRAMO - 6); const z = -17 - azar() * 42; if (azar() > 0.45) pino(c, en(x, z), 4 + azar() * 4, azar); else eucalipto(c, en(x, z), 6 + azar() * 4, azar); }
  for (let i = 0; i < 8; i++) arbusto(c, en(-M + 2 + azar() * (TRAMO - 4), -11 - azar() * 5), 0.4 + azar() * 0.6, azar);
  if (nombre !== 'taller') poste(c, -M, nombre === 'finca' ? 7 : 7, y(-M, 7), TRAMO);

  if (nombre === 'estacion') {
    for (let i = 0; i < 13; i++) frailejon(c, en(-19 + i * 3.1 + azar() * 1.6, 8.2 + azar() * 9), 0.6 + azar() * 1.1, azar);
    for (let i = 0; i < 9; i++) piedra(c, en(-20 + azar() * 40, 7.4 + azar() * 6), 0.2 + azar() * 0.45, azar);
    for (let i = 0; i < 7; i++) arbusto(c, en(-20 + azar() * 40, 11 + azar() * 14), 0.5 + azar() * 0.7, azar);
    for (const x of [-18, -14.5, 15, 19]) pino(c, en(x, 20 + azar() * 9), 6 + azar() * 3, azar);
  } else if (nombre === 'potrero') {
    cerca(c, -M + 0.5, M - 0.5, 5.2, (x) => y(x, 5.2));
    for (const [x, z, g] of [[-12, 11, 0.6], [-7.5, 13.5, 2.4], [6, 10.5, -0.9], [13, 16, 3.6]]) vaca(c, en(x, z), g, azar);
    for (let i = 0; i < 4; i++) eucalipto(c, en(-17 + i * 11 + azar() * 4, 24 + azar() * 8), 9 + azar() * 4, azar);
    for (let i = 0; i < 6; i++) arbusto(c, en(-19 + azar() * 38, 8 + azar() * 16), 0.4 + azar() * 0.6, azar);
  } else if (nombre === 'bosque') {
    for (let i = 0; i < 17; i++) pino(c, en(-20 + (i % 9) * 5 + azar() * 2.4, 11 + Math.floor(i / 9) * 7 + azar() * 4), 5.5 + azar() * 4.5, azar);
    for (let i = 0; i < 9; i++) piedra(c, en(-19 + azar() * 38, 6.4 + azar() * 2.4), 0.25 + azar() * 0.6, azar);
    for (let i = 0; i < 6; i++) arbusto(c, en(-19 + azar() * 38, 5.2 + azar() * 2), 0.3 + azar() * 0.4, azar);
  } else if (nombre === 'finca') {
    casa(c, [2, y(2, 11.5), 11.5], Math.PI - 0.12, ['#1f6f8b', '#a3352b'][0], azar);
    cerca(c, -M + 0.5, -3.5, 5, (x) => y(x, 5)); cerca(c, 8, M - 0.5, 5, (x) => y(x, 5));
    vaca(c, en(-14, 9), 1.2, azar); vaca(c, en(-11, 12), 2.9, azar);
    for (const [x, z] of [[-9, 18], [11, 17], [16, 20], [-17, 22]]) eucalipto(c, en(x, z), 9 + azar() * 3, azar);
    for (let i = 0; i < 5; i++) arbusto(c, en(9.5 + azar() * 9, 8 + azar() * 6), 0.5 + azar() * 0.5, azar);
  } else if (nombre === 'papa') {
    // Surcos de papa: lomos de tierra con matas verdes
    for (let k = 0; k < 9; k++) {
      const z = 10 + k * 1.25;
      c.lamina((u, w) => { const x = (w - 0.5) * (TRAMO - 9); const zz = z + (u - 0.5) * 1.15; return [x, y(x, zz) + 0.03 + 0.24 * Math.sin(Math.PI * u), zz]; }, 4, 16, ['#6b5138', 0, 1]);
      for (let i = 0; i < 17; i++) { const x = -16.5 + i * 2.05 + azar() * 0.5; c.esfera(0.3 + azar() * 0.1, [i % 2 ? '#4f8a43' : '#5d9a4a', 0, 1], [x, y(x, z) + 0.36, z], [1.25, 0.66, 0.9], 8); }
    }
    for (let i = 0; i < 5; i++) eucalipto(c, en(-18 + i * 9 + azar() * 3, 27 + azar() * 6), 9 + azar() * 4, azar);
  } else fachada(c);
  const g = c.geometria();
  g.computeBoundingSphere(); g.boundingSphere.radius += 34; // al doblarse en las curvas se corre
  return g;
}

// Cielo, nubes y tres filas de montañas en una sola malla que acompaña a la cámara.
function fondo() {
  const c = new Constructor(); const azar = semilla(41); const mezcla = new THREE.Color(); const otro = new THREE.Color();
  c.agregar(new THREE.SphereGeometry(480, 40, 36), ['#ffffff', 0, 1]);
  c.pintar((x, y) => { const t = suave(0, 0.62, y / 480); return mezcla.set(HORIZONTE).lerp(otro.set('#4f93d2'), t); });
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * 6.28 + azar(); const r = 380; const y = 70 + azar() * 110; const w = 26 + azar() * 34;
    for (let k = 0; k < 5; k++) c.esfera(1, ['#ffffff', 0, 1], [Math.cos(a) * r + (k - 2) * w * 0.42 * -Math.sin(a), y + azar() * 7 - Math.abs(k - 2) * 3, Math.sin(a) * r + (k - 2) * w * 0.42 * Math.cos(a)], [w * 0.55, 6 + (2 - Math.abs(k - 2)) * 4.5, w * 0.55], 14).matiz((p, q) => 0.88 + 0.12 * suave(y - 8, y + 9, q));
  }
  for (const [r, base, alto, f, cima, pie] of [[350, 34, 46, 1, '#8eb0c4', '#c3d7e0'], [320, 16, 34, 2.3, '#76988f', '#b5cbd0'], [290, 5, 20, 4.1, '#5f8656', '#9fbaa8']]) {
    const h = (a) => base + alto * (0.5 + 0.28 * Math.sin(a * 3 + f) + 0.22 * Math.sin(a * 7 + f * 3) + 0.12 * Math.sin(a * 17 + f * 5) + 0.05 * Math.sin(a * 41 + f)) * (0.45 + 0.55 * Math.abs(Math.sin(a))); // más bajas hacia donde va la vía
    const filas = [-70, -8, 0, 4, 9, 14, 20, 27, 35, 45, 56, 70, 90]; // más seguidas donde cambia el color
    c.lamina((u, v) => { const a = u * Math.PI * 2; return [Math.cos(a) * r, Math.min(h(a), filas[Math.round(v * 12)]), Math.sin(a) * r]; }, 260, 12, [cima, 0, 1]);
    c.pintar((x, y, z) => { const a = Math.atan2(z, x); const t = suave(-6, h(a), y); const falda = Math.sin(a * 60 + y * 0.25 + 2 * Math.sin(a * 23)); const luz = 1 + Math.min(0.07, Math.max(-0.07, (h(a + 0.02) - h(a - 0.02)) * 0.02)) + 0.035 * falda * t; return mezcla.set(pie).lerp(otro.set(cima), t).multiplyScalar(luz); });
  }
  const m = c.malla([0, 0, 0], new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, depthWrite: false, toneMapped: false }));
  m.renderOrder = 2; m.frustumCulled = false; m.scale.setScalar(1.4); // de último y más allá del último tramo: solo pinta donde no hay nada más
  return m;
}

export function crearPaisaje(escena, letreros) {
  const grupo = new THREE.Group(); grupo.visible = false; escena.add(grupo);
  const cielo = fondo(); grupo.add(cielo);
  const formas = Object.fromEntries(Object.keys(VARIANTES).map((k) => [k, tramo(k)]));
  const piezas = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(formas.potrero, mat.via); m.renderOrder = 1; grupo.add(m); return m; });
  const aviso = letreros.enVia([['fachada', 9.2, 1.8, [0, 4.35, 5.16], [0, Math.PI, 0]],
    ['fachada', 7.4, 1.45, [-7.6, 3.9, 9.7], [0, -Math.PI / 2, 0]], ['fachada', 2.9, 0.62, [-6.56, 4.3, 1.9], [0, -Math.PI / 2, 0]], ['fachada', 2.9, 0.62, [-6.44, 4.3, 1.9], [0, Math.PI / 2, 0]]]); // al frente, al costado y en el poste
  aviso.position.x = TALLER * TRAMO; grupo.add(aviso);
  // Valla del taller y señales de tránsito a lo largo del viaje
  const GIRO = -Math.PI / 2; const anuncio = letreros.enVia([['anuncio', 2.9, 1.22, [122, 2.5, 3.5], [0, GIRO + 0.1, 0]], ['curva', 0.85, 0.85, [66, 2.05, 2.9], [0, GIRO + 0.08, 0]], ['limite', 0.8, 0.8, [34, 2.05, 2.9], [0, GIRO + 0.08, 0]]]);
  const pt = new Constructor(); const poste1 = (x, z, h) => pt.cil(0.035, 0.035, h, A.acero, [x, h / 2, z], 'y', 8);
  poste1(66.05, 2.9, 2.2); poste1(34.05, 2.9, 2.2); poste1(122.1, 2.4, 2.9); poste1(122.1, 4.5, 2.9); pt.caja(0.05, 1.3, 3.0, ['#3b4650', 0.2, 0.7], [122.05, 2.5, 3.5], [0, 0.1, 0], 0.02);
  const pata = new THREE.Mesh(pt.geometria(), mat.via); grupo.add(anuncio, pata);
  pata.frustumCulled = anuncio.frustumCulled = aviso.frustumCulled = false;
  const grua = gruaPlataforma(); grua.visible = false; grua.frustumCulled = false; grupo.add(grua);
  const trafico = new Trafico(grupo, letreros);
  let metro = 0;
  const p = {
    grupo, trafico, grua,
    ver(si) { grupo.visible = si; if (si) p.poner(0); },
    // La camioneta va por el metro s: se reacomodan los tramos y se dobla la vía
    poner(s) {
      metro = s; moverVia(s);
      const i0 = Math.round(s / TRAMO);
      piezas.forEach((m, k) => { const i = i0 - 2 + k; m.geometry = formas[variante(i)]; m.position.x = i * TRAMO; });
      const lejos = Math.abs(s - TALLER * TRAMO) < 290; aviso.visible = lejos;
      anuncio.visible = pata.visible = s < 128;
      cielo.rotation.set(0, Math.atan(giroVia(s)), -Math.atan(subidaVia(s)));
    },
    actualizar(dt, camara) {
      if (!grupo.visible) return;
      cielo.position.set(camara.position.x, 0, camara.position.z);
      trafico.actualizar(dt, metro);
    },
  };
  return p;
}
