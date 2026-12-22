// Formas que se repiten en el motor: piñones, siluetas gruesas, balancines y resortes de válvula.
// Y dónde va cada piñón de la distribución, para que la tapa, el interior y las flechas usen los mismos puntos.
import * as THREE from 'three';
import { Constructor, A } from '../nucleo/constructor.js';

const VUELTA = Math.PI * 2;

// Válvulas y balancines, en las medidas del motor. x: a los lados del centro de cada cilindro (escape y admisión)
export const VALV = { x: [0.024, -0.024], z: -0.01, asiento: 0.945, alto: 0.04, abre: 0.0095, eje: new THREE.Vector3(0, 0.998, 0.026), empuja: 0.055 };
export const CILINDROS = [0.21, 0.07, -0.07, -0.21]; // x de cada uno: el 1 va adelante

// ---------- Distribución ----------
// Manual del 4JB1: el cigüeñal mueve el piñón loco A; ese mueve el de las levas y el loco B; y el B, el de la bomba de inyección.
// Centro [y, z], radio r y n dientes. Levas y bomba tienen el doble de dientes que el cigüeñal: giran a la mitad.
const junto = (p, dp, q, dq, arriba) => { // punto a distancia dp de p y dq de q
  const y = q.y - p.y; const z = q.z - p.z; const d = Math.hypot(y, z); const a = (dp * dp - dq * dq + d * d) / (2 * d); const h = Math.sqrt(Math.max(0, dp * dp - a * a)) * arriba;
  return { y: p.y + (y * a - z * h) / d, z: p.z + (z * a + y * h) / d };
};
const ciguenal = { y: 0.58, z: 0, r: 0.036, n: 24 }; const levas = { y: 0.66, z: 0.108, r: 0.072, n: 48 }; const bomba = { y: 0.82, z: -0.2, r: 0.072, n: 48 };
const locoA = { r: 0.054, n: 36 }; Object.assign(locoA, junto(ciguenal, ciguenal.r + locoA.r, levas, levas.r + locoA.r, -1));
const locoB = { r: 0.057, n: 38 }; Object.assign(locoB, junto(locoA, locoA.r + locoB.r, bomba, bomba.r + locoB.r, 1));
export const PINONES = { ciguenal, levas, bomba, locoA, locoB };

// Corrimiento de b para que sus dientes entren en los de a
export function engrana(a, faseA, b) { const w = Math.atan2(b.z - a.z, b.y - a.y); return w + Math.PI - (VUELTA / b.n) * (0.5 - (w - faseA) / (VUELTA / a.n)); }

// ---------- Siluetas ----------
// Contorno dibujado de frente al motor: cada punto es [y, z], con el motor visto a lo largo del cigüeñal
const punto = ([y, z]) => new THREE.Vector2(-z, y);
export const silueta = (puntos, huecos = []) => {
  const f = new THREE.Shape(puntos.map(punto));
  for (const h of huecos) { if (h.r) { const c = new THREE.Path(); c.absarc(-h.z, h.y, h.r, 0, VUELTA, true); f.holes.push(c); } else f.holes.push(new THREE.Path(h.map(punto))); }
  return f;
};

// Le da grueso a una silueta a lo largo del eje X, centrada
export function extruir(forma, grueso, bisel = 0, lisos = 14) {
  return new THREE.ExtrudeGeometry(forma, { depth: grueso - bisel * 2, bevelEnabled: bisel > 0, bevelSize: bisel, bevelOffset: -bisel, bevelThickness: bisel, bevelSegments: bisel > 0.004 ? 3 : 1, curveSegments: lisos }).translate(0, 0, bisel - grueso / 2).rotateY(Math.PI / 2);
}

// Contorno que abraza varios círculos {y, z, r} visto desde un punto del medio: así es la tapa que cubre los piñones
export function abrazo(centro, circulos, n = 96, aire = 0) {
  const dentro = (y, z) => circulos.some((c) => { // ¿cae entre el centro y ese círculo?
    const dy = c.y - centro.y; const dz = c.z - centro.z; for (let i = 0; i <= 16; i++) { const s = i / 16; if (Math.hypot(y - centro.y - dy * s, z - centro.z - dz * s) <= aire + centro.r + (c.r - centro.r) * s) return true; } return false;
  });
  return Array.from({ length: n }, (_, i) => { const w = (i / n) * VUELTA; let a = 0; let b = 0.5; for (let k = 0; k < 13; k++) { const m = (a + b) / 2; if (dentro(centro.y + Math.cos(w) * m, centro.z + Math.sin(w) * m)) a = m; else b = m; } return [centro.y + Math.cos(w) * a, centro.z + Math.sin(w) * a]; });
}

// Polea del cigüeñal: la misma forma para el motor de verdad y para el de vidrio, donde gira
export function poleaCiguenal(c, p) {
  c.torno([[0.03, -0.03], [0.078, -0.018], [0.066, -0.004], [0.066, 0.004], [0.078, 0.018], [0.055, 0.016], [0.045, 0.004], [0.03, 0.01], [0.0, 0.012]], A.negro, p, 'x', 32);
  return c.cil(0.018, 0.018, 0.05, A.acero, [p[0] - 0.008, p[1], p[2]], 'x', 6);
}

// Piñón de n dientes y radio r (a la mitad del diente). hueco: el del centro · ventanas: huecos que lo aligeran
export function pinon(c, { r, n }, ancho, p, a, hueco = 0.01, ventanas = 0, cubo = true) {
  const d = (r / n) * 1.7; const pts = [];
  for (let i = 0; i < n; i++) for (const [k, s] of [[-0.3, -1], [-0.15, 1], [0.15, 1], [0.3, -1]]) { const w = ((i + k) / n) * VUELTA; pts.push([Math.cos(w) * (r + s * d), Math.sin(w) * (r + s * d)]); }
  const huecos = [{ y: 0, z: 0, r: hueco }];
  for (let i = 0; i < ventanas; i++) { const w = (i / ventanas) * VUELTA; huecos.push({ y: Math.cos(w) * r * 0.6, z: Math.sin(w) * r * 0.6, r: r * 0.15 }); }
  c.agregar(extruir(silueta(pts, huecos), ancho, 0, 40), a, p);
  return !cubo ? c : c.torno([[hueco, -ancho * 0.7], [hueco + 0.006, -ancho * 0.7], [hueco + 0.006, ancho * 0.7], [hueco, ancho * 0.7]], a, p, 'x', 20);
}

// Balancín: gira sobre su eje (el origen). Un brazo empuja la válvula y el otro lo sube la varilla. Lleva el tornillo con el que se calibra.
export function formaBalancin(c = new Constructor(), p = [0, 0, 0]) {
  const { eje, z, empuja } = VALV; const v = z - eje.z; const e = empuja - eje.z; const HIERRO = ['#8b949c', 0.8, 0.4]; const [x, y, w] = p; const en = (a, b, k) => [x + a, y + b, w + k];
  c.torno([[0.0106, -0.0095], [0.0155, -0.0095], [0.0155, 0.0095], [0.0106, 0.0095]], HIERRO, p, 'x', 20);
  c.agregar(extruir(silueta([[0.0145, -0.004], [0.006, v + 0.004], [-0.0005, v - 0.0075], [-0.0075, v - 0.004], [-0.007, v + 0.007], [-0.011, -0.011], [-0.0135, 0.004], [-0.0045, e - 0.008], [-0.004, e + 0.008], [0.0055, e + 0.008], [0.0085, 0.013]]), 0.011, 0.002), HIERRO, p);
  c.cil(0.0036, 0.0036, 0.03, A.acero, en(0, 0.0035, e), 'y', 10).cil(0.0066, 0.0066, 0.0055, A.acero, en(0, 0.009, e), 'y', 6).caja(0.0052, 0.0012, 0.0012, ['#1c2024', 0.2, 0.8], en(0, 0.0187, e));
  return c.esfera(0.005, A.acero, en(0, -0.0115, e), [1, 1, 1], 10);
}

// Rueda de aletas curvas: la del compresor o la de la turbina del turbo. lado: hacia dónde mira
export function ruedaTurbo(c, x, r, alto, aletas, lado, a, y = 0, z = 0) {
  c.torno([[r * 0.98, 0], [r * 0.8, alto * 0.12], [r * 0.42, alto * 0.45], [r * 0.24, alto], [0, alto * 1.12]], a, [x, y, z], 'x', 24, [1, lado, 1]);
  for (let i = 0; i < aletas; i++) {
    const w = (i / aletas) * VUELTA;
    c.lamina((u, v) => { const s = u * alto * 1.02; const adentro = r * (0.24 + 0.72 * (1 - u) ** 2.1); const afuera = r * (0.98 - 0.26 * u); const q = adentro + (afuera - adentro) * v; const g = w + (u * u * 0.95 - (1 - u) ** 2 * v * 0.5) * lado; return [x + lado * s, y + Math.cos(g) * q, z + Math.sin(g) * q]; }, 7, 3, a);
  }
  return c;
}

// Resorte de válvula, parado sobre su asiento
export function resorte(c = new Constructor(), p = [0, 0, 0]) {
  const v = 5.2; const pts = Array.from({ length: 53 }, (_, i) => { const u = i / 52; const w = u * v * VUELTA; return [p[0] + Math.cos(w) * 0.0122, p[1] + 0.0018 + u * (VALV.alto - 0.0036), p[2] + Math.sin(w) * 0.0122]; });
  return c.tubo(pts, 0.0019, ['#7f8a93', 0.9, 0.28], 104);
}

// Bomba de aceite trocoide: una estrella de 4 puntas gira dentro de un anillo con 5 huecos y va empujando el aceite.
export const TROCOIDE = { x: 0.17, y: 0.4835, z: 0, e: 0.0046 };
export function rotorTrocoide(afuera) {
  const { e } = TROCOIDE; const linea = (r, n, k) => Array.from({ length: 80 }, (_, i) => { const w = (i / 80) * VUELTA; const q = r + e * Math.cos(n * w); return new THREE[k](Math.cos(w) * q, Math.sin(w) * q); });
  const f = afuera ? new THREE.Shape(linea(0.0325, 0, 'Vector2').map((p) => p)) : new THREE.Shape(linea(0.018, 4, 'Vector2')); const h = new THREE.Path();
  if (afuera) h.setFromPoints(linea(0.018 + e, 5, 'Vector2').reverse()); else h.absarc(0, 0, 0.0065, 0, VUELTA, true);
  f.holes.push(h);
  return new THREE.ExtrudeGeometry(f, { depth: 0.017, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -0.0085).rotateX(-Math.PI / 2);
}
