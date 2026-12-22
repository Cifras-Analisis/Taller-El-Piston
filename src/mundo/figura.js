// Partes del cuerpo redondeadas: las usan el mecánico, los clientes y quienes van en la cabina.
// Todas las figuras miran hacia +Z, con los pies en y = 0.
import * as THREE from 'three';
import { A, bulto } from '../nucleo/constructor.js';

export const PIEL = ['#b9805a', 0, 0.6];
const LABIO = ['#8c4a3c', 0, 0.6];
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Curva suave que pasa por los puntos [y, radio]
export function curva(p) {
  return (y) => {
    let i = 0; while (i < p.length - 2 && y > p[i + 1][0]) i++;
    const [a, b] = [p[i], p[i + 1]]; const h = b[0] - a[0]; const t = Math.min(1, Math.max(0, (y - a[0]) / h));
    const m0 = i ? (b[1] - p[i - 1][1]) / (b[0] - p[i - 1][0]) : (b[1] - a[1]) / h;
    const m1 = i < p.length - 2 ? (p[i + 2][1] - a[1]) / (p[i + 2][0] - a[0]) : (b[1] - a[1]) / h;
    const t2 = t * t; const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * b[1] + (t3 - t2) * h * m1;
  };
}

// Tronco redondo al que se le pegan bolsillos, franjas y cinturón.
export class Tronco {
  // puntos: [[y, radio]…]. fondo: qué tan plano es de frente a espalda.
  constructor(c, puntos, fondo = 0.64) { this.c = c; this.r = curva(puntos); this.f = fondo; this.y0 = puntos[0][0]; this.y1 = puntos[puntos.length - 1][0]; }

  // ángulo 0 = pecho, π = espalda. s: cuánto se despega de la tela
  p(ang, y, s = 0) { const r = this.r(y) + s; return [Math.sin(ang) * r, y, Math.cos(ang) * r * this.f + Math.sign(Math.cos(ang)) * s * (1 - this.f)]; }

  // De y0 a y1, todo alrededor. pliegue(ang, y) arruga la tela.
  tela(a, y0 = this.y0, y1 = this.y1, s = 0, pliegue = () => 0, nv = 16) {
    this.c.lamina((u, v) => { const g = u * Math.PI * 2 + Math.PI / 2; const y = y0 + (y1 - y0) * v; return this.p(g, y, s + pliegue(g, y)); }, 30, nv, a);
    return this;
  }

  parche(a, g0, g1, y0, y1, s = 0.004, nu = 6, nv = 3) { this.c.lamina((u, v) => this.p(g0 + (g1 - g0) * u, y0 + (y1 - y0) * v, s), nu, nv, a); return this; }
}

// Tramo de brazo o pierna: más grueso en p1 que en p2, con puntas redondas.
export function tramo(c, p1, p2, r1, r2, a, pliegues = 0) {
  const v1 = new THREE.Vector3(...p1); const v2 = new THREE.Vector3(...p2); const dir = v2.clone().sub(v1); const L = dir.length();
  const perfil = [];
  for (let i = 0; i <= 4; i++) { const w = (i / 4) * (Math.PI / 2); perfil.push([Math.sin(w) * r1, -Math.cos(w) * r1 * 0.8]); }
  for (let i = 1; i < 10; i++) { const t = i / 10; perfil.push([(r1 + (r2 - r1) * t) * (1 + pliegues * Math.sin(t * 19) * suave(0.35, 1, t)), L * t]); }
  for (let i = 0; i <= 4; i++) { const w = (i / 4) * (Math.PI / 2); perfil.push([Math.cos(w) * r2, L + Math.sin(w) * r2 * 0.8]); }
  const g = new THREE.LatheGeometry(perfil.map(([x, y]) => new THREE.Vector2(Math.max(0.0001, x), y)), 14);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  return c.agregar(g, a, p1);
}

// Mano que cuelga hacia -Y desde el puño, con dedos un poco cerrados. lado: 1 izquierda, -1 derecha.
export function mano(c, [x, y, z], a, lado, talla = 1) {
  const t = talla; const e = (r, p, s) => c.esfera(r, a, [x + p[0] * t, y + p[1] * t, z + p[2] * t], s.map((k) => k * t), 10);
  e(0.034, [0, -0.028, 0], [0.62, 1.2, 1.05]);
  for (let i = 0; i < 4; i++) { const w = (i - 1.5) * 0.0165; c.capsula([x + 0.002 * lado, y - 0.058 * t, z + w * t], [x - 0.016 * lado * t, y - (0.094 - Math.abs(i - 1.3) * 0.005) * t, z + w * 0.9 * t], 0.0088 * t, a, 7); }
  c.capsula([x - 0.004 * lado, y - 0.018 * t, z + 0.026 * t], [x - 0.016 * lado * t, y - 0.052 * t, z + 0.043 * t], 0.0095 * t, a, 7);
}

// Bota o zapato con la punta redonda. y: altura del tobillo sobre la suela.
export function zapato(c, [x, y, z], a, suela = A.caucho, talla = 1) {
  const t = talla;
  c.agregar(bulto((v) => 1 - 0.22 * suave(0.1, 1, v.y) * suave(-0.2, 0.9, v.z), 3), a, [x, y + 0.045 * t, z + 0.045 * t], [0, 0, 0], [0.05 * t, 0.052 * t, 0.128 * t]);
  c.agregar(bulto((v) => 1 / Math.max(0.4, Math.hypot(v.x, v.z)) ** 0.8, 3), suela, [x, y + 0.014 * t, z + 0.045 * t], [0, 0, 0], [0.05 * t, 0.014 * t, 0.128 * t]);
}

// ---------- Cabeza ----------
// y: altura de los ojos. o: {piel, pelo, corte: corto|mono|cola|largo, gorra, sombrero, bigote, sonrisa}
export function cabeza(c, y, o = {}) {
  const piel = o.piel || PIEL; const pelo = o.pelo || ['#2a1d16', 0, 0.9];
  const R = [0.084, 0.114, 0.1]; const cy = y + 0.012; // radios de la cabeza
  c.agregar(bulto((v) => 1 - 0.13 * suave(0.1, -1, v.y) * Math.abs(v.x) + 0.035 * suave(-0.3, -0.75, v.y) * suave(0.2, 0.9, v.z) + 0.03 * Math.exp(-(((v.y + 0.28) / 0.22) ** 2) - (((Math.abs(v.x) - 0.55) / 0.25) ** 2)) * suave(0.2, 0.8, v.z) - 0.05 * suave(-0.2, -1, v.y) * suave(0, -1, v.z), 7), piel, [0, cy, 0], [0, 0, 0], R);
  for (const s of [-1, 1]) {
    c.esfera(0.0165, ['#f4f1ea', 0, 0.35], [0.032 * s, y + 0.012, 0.081], [1, 0.72, 0.55], 12);
    c.esfera(0.0082, ['#2b1a12', 0, 0.2], [0.0315 * s, y + 0.012, 0.0885], [1, 1, 0.5], 10);
    c.capsula([0.0465 * s, y + 0.0345, 0.0825], [0.018 * s, y + 0.0385, 0.0935], 0.0042, pelo, 6); // ceja
    c.esfera(0.026, piel, [0.0835 * s, y - 0.002, -0.004], [0.42, 1.05, 0.72], 10); // oreja
  }
  c.capsula([0, y + 0.014, 0.0955], [0, y - 0.014, 0.107], 0.0085, piel, 8).esfera(0.0125, piel, [0, y - 0.018, 0.105], [1.25, 0.8, 0.95], 10); // nariz
  c.tubo([[-0.023, y - 0.0495 + (o.sonrisa ? 0.006 : 0), 0.0865], [0, y - 0.053, 0.0965], [0.023, y - 0.0495 + (o.sonrisa ? 0.006 : 0), 0.0865]], 0.0036, LABIO, 8);
  if (o.bigote) c.ducto([[-0.038, y - 0.047, 0.081], [-0.016, y - 0.034, 0.099], [0, y - 0.031, 0.103], [0.016, y - 0.034, 0.099], [0.038, y - 0.047, 0.081]], (u) => 0.0025 + 0.009 * Math.sin(Math.PI * u) ** 0.6, pelo, 14, 8);

  // Pelo: casco que baja distinto en la frente, los lados y la nuca
  const corte = o.corte || 'corto'; const abajo = { corto: 2.05, mono: 2.0, cola: 2.0, largo: 2.5 }[corte];
  const casco = (a, g, extra, tope) => c.lamina((u, v) => {
    const w = u * Math.PI * 2 + Math.PI; const atras = suave(0.86, -0.5, Math.cos(w)); const f = v * tope(atras, w); const k = 1 + extra;
    return [Math.sin(w) * Math.sin(f) * R[0] * k, cy + g + Math.cos(f) * R[1] * k, Math.cos(w) * Math.sin(f) * R[2] * k];
  }, 26, 10, a);
  const frente = corte === 'corto' ? 0.98 : 1.1;
  casco(pelo, 0, corte === 'corto' ? 0.055 : 0.085, (t, w) => frente + (abajo - frente) * t - (corte === 'corto' ? 0.05 : 0.14) * Math.sin(w * 2) * (1 - t));
  if (corte === 'mono') c.esfera(0.045, pelo, [0, y + 0.045, -0.112], [1, 0.95, 0.85], 14);
  if (corte === 'cola') c.ducto([[0, y + 0.06, -0.09], [0, y + 0.05, -0.135], [0, y - 0.03, -0.15], [0, y - 0.13, -0.135]], (u) => 0.012 + 0.024 * Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.05)), pelo, 12, 10).aro(0.017, 0.006, o.lazo || A.rojo, [0, y + 0.056, -0.108], 'z', 12);
  if (corte === 'largo') c.lamina((u, v) => { const w = Math.PI * (0.42 + 1.16 * u); const r = 1.06 + 0.12 * v; return [Math.sin(w) * R[0] * r, y + 0.03 - 0.19 * v, Math.cos(w) * R[2] * r]; }, 16, 6, pelo);

  if (o.gorra) {
    casco(o.gorra, 0.022, 0.13, (t) => 1.36 + 0.1 * t);
    c.lamina((u, v) => { // visera curva
      const w = (u - 0.5) * 2.3; const k = 1.12 + 0.72 * v * Math.cos(w * 0.62) ** 0.7;
      return [Math.sin(w) * R[0] * (1.12 + (k - 1.12) * 0.5), y + 0.056 - 0.028 * v - 0.02 * Math.abs(w) ** 2 * 0.6 * (0.4 + v), Math.cos(w) * R[2] * k];
    }, 14, 5, o.visera || o.gorra);
    c.esfera(0.009, o.visera || o.gorra, [0, cy + 0.022 + R[1] * 1.13, 0], [1, 0.6, 1], 8);
    if (o.parche) c.lamina((u, v) => { const w = (u - 0.5) * 0.62; const f = 1.18 - 0.42 * v; return [Math.sin(w) * Math.sin(f) * R[0] * 1.16, cy + 0.022 + Math.cos(f) * R[1] * 1.16, Math.cos(w) * Math.sin(f) * R[2] * 1.16]; }, 6, 4, o.parche);
  }
  if (o.sombrero) {
    const b = y + 0.056; const s = o.sombrero;
    c.lamina((u, v) => { // ala con los lados levantados
      const w = u * Math.PI * 2; const r = 0.096 + 0.098 * v;
      return [Math.sin(w) * r * 0.96, b + (0.026 * Math.sin(w) ** 2 - 0.012 * Math.cos(w) ** 2) * v * v + 0.002, Math.cos(w) * r * 1.1];
    }, 32, 5, s);
    c.lamina((u, v) => { // copa hundida arriba, con pellizco al frente
      const w = u * Math.PI * 2; const h = Math.min(1, v * 1.35); const cierra = Math.max(0, (v - 0.74) / 0.26); const r = (0.099 - 0.017 * h) * (1 - cierra);
      const pel = 1 - 0.13 * h * suave(0.25, 1, Math.cos(w)) * Math.abs(Math.sin(w)) ** 0.5;
      return [Math.sin(w) * r * 0.92 * pel, b + 0.108 * suave(0, 1, h) ** 0.8 - 0.026 * suave(0, 0.9, cierra) * (0.5 + 0.5 * Math.abs(Math.cos(w))), Math.cos(w) * r * 1.1];
    }, 30, 16, s);
    c.lamina((u, v) => { const w = u * Math.PI * 2; return [Math.sin(w) * 0.0925, b + 0.004 + 0.022 * v, Math.cos(w) * 0.1105]; }, 28, 1, ['#241a14', 0, 0.8]);
  }
}
