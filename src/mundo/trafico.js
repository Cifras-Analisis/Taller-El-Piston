// Vehículos que pasan por la vía y la grúa de plataforma. Cada uno es una sola malla, con el frente hacia +X.
import { Constructor, A } from '../nucleo/constructor.js';
import { mat } from '../nucleo/materiales.js';

const VIDRIO = ['#24343f', 0.5, 0.08]; const LLANTA = ['#1a1c1e', 0, 0.9]; const RIN = ['#b9bfc3', 0.8, 0.35]; const NEGRO = ['#1f2428', 0, 0.7];

function llanta(c, x, z, r, ancho = 0.26) {
  const s = Math.sign(z);
  c.torno([[r * 0.55, -ancho / 2], [r * 0.9, -ancho / 2], [r, -ancho * 0.32], [r, ancho * 0.32], [r * 0.9, ancho / 2], [r * 0.55, ancho / 2]], LLANTA, [x, r, z], 'z', 22);
  c.torno([[0, 0.02], [r * 0.2, 0.025], [r * 0.4, -0.02], [r * 0.56, 0.03]], RIN, [x, r, z + s * ancho * 0.45], 'z', 18, [1, s, 1]);
}
const sombra = (c, largo, ancho, x = 0) => c.caja(largo, 0.006, ancho, ['#33383d', 0, 1], [x, 0.008, 0]);
const luces = (c, x, y, z, col, r = 0.09) => { for (const s of [-1, 1]) c.esfera(r, col, [x, y, z * s], [0.35, 1, 1.2]); };
const FAROLA = ['#f7f5e6', 0.2, 0.1]; const STOP = ['#b3140f', 0.1, 0.25];

// Flota intermunicipal con franjas de colores
function flota() {
  const c = new Constructor(); sombra(c, 8.6, 2.3);
  c.caja(8.4, 2.35, 2.3, ['#f3f1ea', 0.1, 0.4], [0, 1.68, 0], [0, 0, 0], 0.26);
  c.caja(8.42, 0.34, 2.32, ['#c4301f', 0.1, 0.4], [0, 1.02, 0], [0, 0, 0], 0.16); c.caja(8.43, 0.14, 2.33, ['#f2ae1c', 0.1, 0.4], [0, 1.3, 0], [0, 0, 0], 0.07);
  c.caja(7.3, 0.72, 2.325, VIDRIO, [-0.35, 2.06, 0], [0, 0, 0], 0.1);
  for (let i = 0; i < 6; i++) c.caja(0.07, 0.74, 2.34, ['#f3f1ea', 0.1, 0.4], [-3.2 + i * 1.2, 2.06, 0]);
  c.caja(0.1, 1.05, 2.0, VIDRIO, [4.17, 1.98, 0], [0, 0, 0.06], 0.045);
  c.caja(0.12, 0.3, 2.2, NEGRO, [4.17, 0.62, 0], [0, 0, 0], 0.05); luces(c, 4.2, 0.98, 0.86, FAROLA, 0.13); luces(c, -4.2, 1.25, 0.95, STOP, 0.12);
  for (const s of [-1, 1]) c.capsula([4.1, 2.35, 1.12 * s], [4.42, 2.1, 1.3 * s], 0.05, NEGRO, 7);
  for (const z of [-0.8, 0.8]) c.capsula([-3, 2.98, z], [1.6, 2.98, z], 0.03, A.acero, 6);
  for (const [x, w, d] of [[-2.2, 1, 1.3], [-0.8, 0.9, 1.2], [0.5, 0.8, 1]]) c.caja(w, 0.35, d, [x < -1 ? '#7a5a3c' : '#38618c', 0, 0.9], [x, 3.08, 0], [0, 0, 0], 0.08);
  for (const x of [2.7, -2.5]) for (const z of [-0.98, 0.98]) llanta(c, x, z, 0.48, 0.3);
  return c.malla([0, 0, 0], mat.via);
}

// Camión de estacas con bultos de papa
function camion() {
  const c = new Constructor(); const AZUL = ['#2c5f94', 0.25, 0.4]; const PALO = ['#a5773f', 0, 0.85]; sombra(c, 7.6, 2.2, -0.4);
  c.caja(1.75, 1.35, 2.1, AZUL, [2.45, 1.75, 0], [0, 0, 0], 0.2); c.caja(1.95, 0.75, 2.12, AZUL, [2.5, 1.05, 0], [0, 0, 0], 0.16);
  c.caja(0.09, 0.72, 1.86, VIDRIO, [3.27, 2.0, 0], [0, 0, 0.1], 0.04); c.caja(0.8, 0.58, 2.13, VIDRIO, [2.62, 2.02, 0], [0, 0, 0], 0.08);
  c.caja(0.08, 0.34, 1.2, ['#c9ced1', 0.9, 0.25], [3.47, 1.12, 0], [0, 0, 0], 0.03); luces(c, 3.46, 1.1, 0.8, FAROLA, 0.13); c.caja(0.2, 0.26, 2.15, ['#d8dcde', 0.9, 0.2], [3.44, 0.68, 0], [0, 0, 0], 0.08);
  c.caja(6.6, 0.2, 0.9, NEGRO, [-0.4, 0.78, 0], [0, 0, 0], 0.04);
  c.caja(4.7, 0.14, 2.2, PALO, [-1.35, 1.0, 0], [0, 0, 0], 0.03);
  for (const z of [-1.07, 1.07]) { for (let i = 0; i < 5; i++) c.caja(4.7, 0.2, 0.05, [i % 2 ? '#c4301f' : '#d9a441', 0, 0.8], [-1.35, 1.25 + i * 0.29, z], [0, 0, 0], 0.012); for (let i = 0; i < 6; i++) c.caja(0.1, 1.55, 0.09, PALO, [-3.6 + i * 0.9, 1.75, z * 1.02], [0, 0, 0], 0.015); }
  for (const x of [-3.7, 1.0]) for (let i = 0; i < 5; i++) c.caja(0.05, 0.2, 2.1, ['#d9a441', 0, 0.8], [x, 1.25 + i * 0.29, 0], [0, 0, 0], 0.012);
  for (let i = 0; i < 18; i++) c.capsula([-3.2 + (i % 6) * 0.78, 1.45 + Math.floor(i / 6) * 0.38, -0.55], [-3.2 + (i % 6) * 0.78, 1.45 + Math.floor(i / 6) * 0.38, 0.55], 0.27, [i % 2 ? '#c9b083' : '#bda274', 0, 1], 9);
  luces(c, -3.75, 0.95, 0.9, STOP, 0.09);
  for (const z of [-0.93, 0.93]) { llanta(c, 2.4, z, 0.46); llanta(c, -1.7, z, 0.46, 0.42); llanta(c, -2.75, z, 0.46, 0.42); }
  return c.malla([0, 0, 0], mat.via);
}

// Carro pequeño: carrocería hecha de láminas curvas
function carrito(color) {
  const c = new Constructor(); const P = [color, 0.45, 0.32]; sombra(c, 3.9, 1.6);
  const forma = (f, w1, w2, col) => { // f: contorno de lado [x, y]; w1 abajo, w2 arriba
    const n = f.length; const y0 = Math.min(...f.map((q) => q[1])); const y1 = Math.max(...f.map((q) => q[1]));
    c.lamina((u, v) => { const [x, y] = f[Math.round(u * (n - 1))]; const t = (y - y0) / (y1 - y0); const w = w1 + (w2 - w1) * t; const z = 1 - 2 * v; return [x * (1 - 0.03 * z ** 4), y - 0.05 * z ** 4 * t, w * Math.sign(z) * Math.abs(z) ** 0.8]; }, n - 1, 12, col);
    for (const s of [-1, 1]) c.lamina((u, v) => { const [x, y] = f[Math.round(u * (n - 1))]; const yy = y0 + (y - y0) * v; const t = (yy - y0) / (y1 - y0); return [x * 0.97, yy - 0.05 * v * t, s * (w1 + (w2 - w1) * t + 0.03 * Math.sin(Math.PI * v))]; }, n - 1, 6, col);
  };
  forma([[-1.95, 0.35], [-1.98, 0.62], [-1.9, 0.86], [-1.6, 0.93], [-1.0, 0.95], [0.2, 0.95], [0.9, 0.93], [1.5, 0.86], [1.86, 0.74], [1.95, 0.55], [1.93, 0.35]], 0.78, 0.76, P);
  forma([[-1.55, 0.92], [-1.3, 1.22], [-1.0, 1.39], [-0.5, 1.44], [0.1, 1.42], [0.45, 1.3], [0.75, 1.1], [0.98, 0.92]], 0.72, 0.56, VIDRIO);
  c.lamina((u, v) => [-1.02 + 1.18 * u, 1.452 - 0.03 * (2 * u - 1) ** 2 - 0.03 * (2 * v - 1) ** 2, 0.57 * (1 - 2 * v)], 8, 6, P);
  for (const x of [-1.0, -0.2]) for (const s of [-1, 1]) c.barra([x, 0.93, 0.74 * s], [x + 0.03, 1.42, 0.58 * s], 0.07, 0.03, P);
  c.capsula([1.96, 0.48, -0.66], [1.96, 0.48, 0.66], 0.08, NEGRO, 8); c.capsula([-1.99, 0.48, -0.66], [-1.99, 0.48, 0.66], 0.08, NEGRO, 8);
  luces(c, 1.87, 0.7, 0.58, FAROLA, 0.1); luces(c, -1.95, 0.75, 0.62, STOP, 0.09);
  for (const x of [1.22, -1.2]) for (const z of [-0.72, 0.72]) llanta(c, x, z, 0.3, 0.19);
  return c.malla([0, 0, 0], mat.via);
}

export const PLATAFORMA = 0.93; // altura del piso de la grúa
// Grúa de plataforma: la camioneta viaja encima, sin rodar
export function gruaPlataforma() {
  const c = new Constructor(); const AM = ['#e9a61b', 0.2, 0.4]; sombra(c, 9.6, 2.3, -0.2);
  c.caja(1.7, 1.45, 2.1, AM, [3.55, 1.82, 0], [0, 0, 0], 0.24); c.caja(2.0, 0.75, 2.12, AM, [3.6, 1.05, 0], [0, 0, 0], 0.16);
  c.caja(0.09, 0.75, 1.86, VIDRIO, [4.36, 2.08, 0], [0, 0, 0.1], 0.04); c.caja(0.8, 0.6, 2.13, VIDRIO, [3.75, 2.1, 0], [0, 0, 0], 0.08);
  c.caja(0.09, 0.32, 1.2, NEGRO, [4.6, 1.1, 0], [0, 0, 0], 0.03); luces(c, 4.58, 1.08, 0.82, FAROLA, 0.13); c.caja(0.22, 0.26, 2.15, NEGRO, [4.56, 0.66, 0], [0, 0, 0], 0.08);
  c.capsula([3.4, 2.63, -0.6], [3.4, 2.63, 0.6], 0.07, ['#f07a12', 0.1, 0.2], 10);
  c.caja(8.6, 0.2, 0.9, NEGRO, [-0.4, 0.7, 0], [0, 0, 0], 0.04);
  c.caja(6.4, 0.1, 2.24, ['#7d868d', 0.7, 0.45], [-0.95, PLATAFORMA - 0.05, 0], [0, 0, 0], 0.03);
  for (const z of [-1.1, 1.1]) { c.caja(6.4, 0.16, 0.06, AM, [-0.95, PLATAFORMA - 0.03, z], [0, 0, 0], 0.02); for (let i = 0; i < 8; i++) c.caja(0.34, 0.09, 0.065, i % 2 ? A.negro : A.blanco, [-3.7 + i * 0.8, PLATAFORMA - 0.03, z * 1.002]); }
  c.caja(0.12, 1.1, 2.1, AM, [2.35, 1.5, 0], [0, 0, 0], 0.04); c.cil(0.12, 0.12, 0.5, A.negro, [2.1, 1.1, 0], 'z', 14); // malacate
  luces(c, -4.15, 0.75, 0.95, STOP, 0.08);
  for (const z of [-0.93, 0.93]) { llanta(c, 3.5, z, 0.46); llanta(c, -1.6, z, 0.42, 0.42); llanta(c, -2.6, z, 0.42, 0.42); }
  return c.malla([0, 0, 0], mat.via);
}

const Z_IDA = -3.4; const Z_VUELTA = -7.0;
export class Trafico {
  constructor(grupo, letreros) {
    const bus = flota();
    const nombre = letreros.enVia([['flota', 3.1, 0.31, [-0.5, 1.535, 1.158]], ['flota', 3.1, 0.31, [-0.5, 1.535, -1.158], [0, Math.PI, 0]]]); nombre.frustumCulled = false; bus.add(nombre);
    this.lista = [bus, camion(), carrito('#b52a22'), carrito('#e8e6df')].map((m, i) => {
      grupo.add(m); m.frustumCulled = false; m.visible = false;
      return { m, vel: [14, 12.5, 17, 16][i], espera: i * 3.4 + 1 };
    });
    this.manejando = false;
  }

  // Con la camioneta parada pasan carros por los dos lados. Al manejar solo vienen de frente.
  vaciar(manejando) { this.manejando = manejando; this.lista.forEach((v, i) => { v.m.visible = false; v.espera = manejando ? i * 2.6 : i * 3.4 + 1; }); }

  actualizar(dt, s) {
    for (const v of this.lista) {
      if (!v.m.visible) {
        v.espera -= dt;
        if (v.espera > 0) continue;
        v.ida = !this.manejando && Math.random() > 0.5;
        const ini = v.ida ? s - 90 : s + 210;
        if (this.lista.some((o) => o !== v && o.m.visible && o.ida === v.ida && Math.abs(o.m.position.x - ini) < 45)) { v.espera = 1.5; continue; }
        v.m.position.set(ini, 0, v.ida ? Z_IDA : Z_VUELTA); v.m.rotation.y = v.ida ? 0 : Math.PI; v.m.visible = true;
      }
      v.m.position.x += (v.ida ? 1 : -1) * v.vel * dt;
      if (v.m.position.x > s + 215 || v.m.position.x < s - 95) { v.m.visible = false; v.espera = 1 + Math.random() * 6; }
    }
  }
}
