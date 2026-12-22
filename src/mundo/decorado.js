// Lo que se ve a los lados de la vía: pinos, eucaliptos, frailejones, vacas, casas y cercas.
// Cada función agrega su dibujo al constructor que recibe, en el punto [x, y, z].
import * as THREE from 'three';
import { A, bulto } from '../nucleo/constructor.js';

const TRONCO = ['#5e4a35', 0, 0.95]; const TEJA = ['#b0583a', 0, 0.85]; const CAL = ['#f1eee4', 0, 0.9];
const VERDES = ['#3d6b41', '#4a7a45', '#557f49', '#39613f'];

// Bola de hojas con bultos: cada una sale distinta.
function copa(c, [x, y, z], r, alto, col, giro) {
  const g = bulto((v) => 1 + 0.13 * Math.sin(v.x * 5 + giro) * Math.sin(v.y * 6 + giro * 2) + 0.1 * Math.sin(v.z * 7 + giro) * Math.cos(v.x * 6), r > 0.9 ? 3 : 2);
  c.agregar(g, [col, 0, 0.95], [x, y, z], [0, giro, 0], [r, alto, r]);
  c.matiz((a, b) => 0.72 + 0.4 * Math.min(1, Math.max(0, (b - y + alto) / (alto * 2)))); // más clara arriba
}

export function pino(c, [x, y, z], h, azar) {
  const col = VERDES[Math.floor(azar() * 2) * 3]; const gira = azar() * 6;
  c.cil(0.05 * h * 0.35, 0.075 * h * 0.35, h * 0.3, TRONCO, [x, y + h * 0.13, z], 'y', 7);
  for (let i = 0; i < 5; i++) {
    const t = i / 5; const r = h * 0.2 * (1 - t * 0.8); const y1 = y + h * (0.16 + t * 0.68);
    const g = new THREE.ConeGeometry(r, h * 0.3, 11, 2); const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const w = Math.atan2(p.getZ(k), p.getX(k)); const f = 1 + 0.13 * Math.sin(w * 5 + i + gira); p.setX(k, p.getX(k) * f); p.setZ(k, p.getZ(k) * f); }
    g.computeVertexNormals();
    c.agregar(g, [col, 0, 0.95], [x, y1 + h * 0.12, z], [0, gira + i, 0]).matiz((a, b) => 0.7 + 0.45 * Math.min(1, Math.max(0, (b - y1) / (h * 0.3))));
  }
}

export function eucalipto(c, [x, y, z], h, azar) {
  const dx = (azar() - 0.5) * 0.12 * h; const dz = (azar() - 0.5) * 0.1 * h;
  c.ducto([[x, y - 0.1, z], [x + dx * 0.3, y + h * 0.35, z], [x + dx, y + h * 0.8, z + dz]], (u) => h * 0.018 * (1.25 - u), ['#b9ab96', 0, 0.9], 8, 7);
  for (const [a, b, d, r] of [[0, 0.62, 0.1, 0.15], [0.09, 0.74, -0.06, 0.16], [-0.08, 0.83, 0.02, 0.14], [0.03, 0.95, 0.03, 0.11]]) copa(c, [x + dx + a * h, y + b * h, z + dz + d * h], r * h, r * h * 0.85, ['#6d8f68', '#7c9c70', '#668a66'][Math.floor(azar() * 3)], azar() * 6);
}

export function arbusto(c, [x, y, z], r, azar) { copa(c, [x, y + r * 0.45, z], r, r * 0.72, VERDES[1 + Math.floor(azar() * 2)], azar() * 6); }

// Frailejón del páramo: tronco con hojas secas, roseta plateada y flores amarillas.
export function frailejon(c, [x, y, z], h, azar) {
  c.ducto([[x, y - 0.05, z], [x + 0.02, y + h * 0.5, z], [x, y + h, z]], (u) => 0.1 + 0.035 * Math.sin(u * 3), ['#7a6547', 0, 1], 6, 9);
  const gira = azar() * 6;
  for (let i = 0; i < 22; i++) {
    const cae = 0.25 + (i % 11) * 0.12; const w = gira + i * 2.4; const l = 0.42 + azar() * 0.12;
    const hoja = new THREE.SphereGeometry(1, 5, 4); hoja.scale(0.045, l * 0.5, 0.014); hoja.translate(0, l * 0.5, 0); hoja.rotateX(cae); hoja.rotateY(w);
    c.agregar(hoja, [i % 3 ? '#a8b98c' : '#c0cba4', 0, 0.95], [x, y + h - 0.03, z]);
  }
  for (let i = 0; i < 4; i++) { const w = gira + i * 1.6; const p = [x + Math.sin(w) * 0.16, y + h + 0.42, z + Math.cos(w) * 0.16]; c.capsula([x, y + h, z], p, 0.008, ['#8f9f74', 0, 1], 5); c.esfera(0.035, ['#e9b92a', 0, 0.8], p, [1, 0.6, 1], 6); }
}

export function vaca(c, [x, y, z], giro, azar) {
  const s = Math.sin(giro); const k = Math.cos(giro); const p = (a, b, d) => [x + a * k + d * s, y + b, z - a * s + d * k];
  const negra = ['#26211f', 0, 0.9]; const blanca = ['#efeae0', 0, 0.9]; const [base, mancha] = azar() > 0.4 ? [blanca, negra] : [['#8a5a3a', 0, 0.9], ['#d8c3a5', 0, 0.9]];
  c.capsula(p(-0.5, 1.02, 0), p(0.5, 1.06, 0), 0.34, base, 14);
  for (const [a, b, d, r] of [[-0.35, 1.2, 0.17, 0.24], [0.28, 1.1, -0.2, 0.25], [0.05, 1.26, 0.1, 0.18]]) c.esfera(r, mancha, p(a, b, d), [1, 0.75, 0.75], 10);
  for (const a of [-0.55, 0.52]) for (const d of [-0.18, 0.18]) c.capsula(p(a, 0.72, d), p(a, 0.06, d), 0.065, base, 8);
  c.capsula(p(0.75, 1.2, 0), p(1.0, 0.72, 0), 0.13, base, 10); c.capsula(p(1.0, 0.62, 0), p(1.12, 0.4, 0), 0.1, mancha, 10); // pastando
  c.capsula(p(-0.84, 1.1, 0), p(-0.9, 0.5, 0), 0.02, mancha, 5);
  for (const d of [-0.14, 0.14]) c.capsula(p(0.95, 0.82, d), p(0.93, 0.84, d * 1.9), 0.035, mancha, 6);
}

// Casa campesina: muros de cal con zócalo de color, corredor y techo de teja.
export function casa(c, [x, y, z], giro, zocalo, azar) {
  const s = Math.sin(giro); const k = Math.cos(giro); const p = (a, b, d) => [x + a * k + d * s, y + b, z - a * s + d * k]; const r = [0, giro, 0];
  c.caja(8, 2.7, 4.6, CAL, p(0, 1.15, 0), r, 0.04); c.caja(8.06, 0.85, 4.66, [zocalo, 0, 0.85], p(0, 0.3, 0), r, 0.03);
  c.caja(9, 0.14, 1.9, ['#a39a8b', 0, 0.95], p(0, 0.0, 3.1), r, 0.03);
  c.caja(0.95, 1.95, 0.08, [zocalo, 0, 0.7], p(-0.6, 1.0, 2.32), r, 0.02);
  for (const a of [-2.7, 1.5, 3.0]) { c.caja(1.05, 1.0, 0.1, [zocalo, 0, 0.7], p(a, 1.45, 2.32), r, 0.02); c.caja(0.8, 0.76, 0.06, ['#2b3b45', 0.4, 0.15], p(a, 1.45, 2.36), r); c.caja(0.04, 0.76, 0.07, CAL, p(a, 1.45, 2.37), r); }
  for (let i = 0; i < 5; i++) { const a = -4.1 + i * 2.05; c.cil(0.06, 0.07, 2.25, [zocalo, 0, 0.7], p(a, 1.15, 3.9), 'y', 9); }
  // Aguas del techo con ondas de teja
  for (const d of [-1, 1]) {
    const f = (u, v) => { const a = (u - 0.5) * 9.4; const cae = d > 0 ? 4.35 : 2.9; return p(a, 3.75 - v * (d > 0 ? 1.55 : 1.3) + 0.035 * Math.sin(u * 150) + 0.02, d * v * cae); };
    c.lamina((u, v) => f(d > 0 ? u : 1 - u, v), 96, 5, TEJA).matiz((a, b, e) => 0.86 + 0.2 * Math.abs(Math.sin(a * 3.1 + b * 7 + e * 2.3)));
  }
  c.capsula(p(-4.7, 3.78, 0), p(4.7, 3.78, 0), 0.09, TEJA, 8);
  for (const a of [-1, 1]) c.agregar(new THREE.ExtrudeGeometry(new THREE.Shape([[-2.3, 0], [2.3, 0], [0, 1.2]].map((q) => new THREE.Vector2(...q))), { depth: 0.1, bevelEnabled: false }), CAL, p(a * 3.95 - 0.05, 2.45, 0), [0, giro + Math.PI / 2, 0]);
  for (const a of [-3.4, 0.5, 2.3]) { c.torno([[0.12, 0], [0.17, 0.2], [0.19, 0.22]], TEJA, p(a, 0.08, 3.75), 'y', 12); copa(c, p(a, 0.42, 3.75), 0.22, 0.2, '#4f8a4c', azar() * 6); for (let i = 0; i < 5; i++) c.esfera(0.04, [i % 2 ? '#d6336c' : '#f2c230', 0, 0.8], p(a + Math.sin(i * 1.3) * 0.18, 0.52 + (i % 3) * 0.05, 3.75 + Math.cos(i * 1.3) * 0.18), [1, 1, 1], 6); }
}

// Cerca de madera y alambre a lo largo de x. alto(x): altura del suelo.
export function cerca(c, x1, x2, z, alto) {
  for (let x = x1; x <= x2; x += 3.2) c.cil(0.045, 0.055, 1.25, ['#7d6a50', 0, 1], [x, alto(x) + 0.55, z], 'y', 7);
  for (const h of [0.45, 0.75, 1.05]) c.tubo(Array.from({ length: 13 }, (_, i) => { const x = x1 + ((x2 - x1) * i) / 12; return [x, alto(x) + h, z]; }), 0.009, ['#8b9196', 0.6, 0.5], 24);
}

// Poste de la luz con el cable colgando hasta el siguiente.
export function poste(c, x, z, y, siguiente) {
  c.cil(0.085, 0.13, 7.6, ['#a9aaa5', 0, 0.9], [x, y + 3.7, z], 'y', 10); c.caja(0.09, 0.09, 1.5, TRONCO, [x, y + 7.1, z]);
  for (const d of [-0.6, 0, 0.6]) {
    c.cil(0.035, 0.045, 0.12, A.blanco, [x, y + 7.2, z + d], 'y', 8);
    c.tubo(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [x + siguiente * t, y + 7.27 - 0.9 * Math.sin(Math.PI * t), z + d]; }), 0.012, ['#2b2f33', 0, 0.8], 16);
  }
}

// Piedra redonda y despareja
export function piedra(c, [x, y, z], r, azar) {
  const f = azar() * 9; const g = bulto((v) => (1 + 0.16 * Math.sin(v.x * 3 + f) + 0.12 * Math.cos(v.z * 4 + f)) * (1 - 0.3 * Math.abs(v.y)));
  c.agregar(g, ['#8b8a84', 0, 0.95], [x, y + r * 0.25, z], [0, f, 0], [r, r, r]);
}
