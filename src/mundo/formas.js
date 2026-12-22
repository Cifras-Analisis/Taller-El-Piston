// Detalles que hacen reconocible una pieza de verdad: roscas, huecos, bridas con orejas, aletas curvas, resortes y láminas dobladas.
import * as THREE from 'three';
import { extruir, silueta, abrazo } from './mecanica.js';

const G = Math.PI / 2; const VUELTA = Math.PI * 2;
const GIRO = { x: [0, 0, -G], y: [0, 0, 0], z: [G, 0, 0] };
const OSCURO = ['#0e1012', 0, 0.9];

// Reparte n copias en círculo: fn(coseno, seno, ángulo, i)
export const ronda = (n, fn, desde = 0) => { for (let i = 0; i < n; i++) { const a = desde + (i / n) * VUELTA; fn(Math.cos(a), Math.sin(a), a, i); } };

// Varilla con rosca. p: el centro
export function rosca(c, r, largo, a, p, eje = 'y', hilos = Math.max(3, Math.round(largo / 0.0018))) {
  const f = [[0, -largo / 2]]; const h = largo / hilos;
  for (let i = 0; i < hilos; i++) f.push([r * 0.84, -largo / 2 + i * h], [r, -largo / 2 + (i + 0.5) * h]);
  return c.torno([...f, [r * 0.84, largo / 2], [0, largo / 2]], a, p, eje, 14);
}

// Tuerca que no se suelta en ningún trabajo: se ve, pero la llave no la busca
export const tuerca = (c, r, largo, a, p, eje = 'y') => c.agregar(new THREE.CylinderGeometry(r, r, largo, 6), a, p, GIRO[eje]);

// Hueco: un disco oscuro apenas por encima de la superficie
export const hueco = (c, r, p, eje = 'x', grueso = 0.0008) => c.cil(r, r, grueso, OSCURO, p, eje, 14);

// Placa con orejas redondas, como las que llevan los tornillos. centro y orejas: { y, z, r } · huecos: { y, z, r }. Mira hacia X; con r se voltea.
export const brida = (c, centro, orejas, grueso, a, p, huecos = [], r) => c.agregar(extruir(silueta(abrazo(centro, orejas, 72), huecos), grueso, Math.min(0.002, grueso * 0.25)), a, p, r);

// Lámina doblada: sigue los puntos, con su ancho hacia "lado"
export function cinta(c, puntos, ancho, grueso, a, lado = [0, 1, 0], n = 18) {
  const curva = new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p)), false, 'centripetal'); const L = new THREE.Vector3(...lado).normalize(); const N = new THREE.Vector3();
  const esquina = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]];
  return c.lamina((u, v) => { const p = curva.getPointAt(u); N.crossVectors(curva.getTangentAt(u), L).normalize(); const [s, t] = esquina[Math.round(v * 4)]; return p.addScaledVector(L, (s * ancho) / 2).addScaledVector(N, (t * grueso) / 2).toArray(); }, n, 4, a);
}

// Aletas curvas entre dos radios, como las de una bomba de agua. giro: cuánto se tuerce cada una · alto: a lo largo de X
export function aletas(c, n, r0, r1, giro, grueso, alto, a, p) {
  ronda(n, (_, __, w) => {
    const f = []; const M = 7;
    for (const s of [1, -1]) for (let k = 0; k <= M; k++) { const u = s > 0 ? k / M : 1 - k / M; const q = r0 + (r1 - r0) * u; const g = w + giro * u; const e = (grueso / 2) * s; f.push([Math.cos(g) * q - Math.sin(g) * e, Math.sin(g) * q + Math.cos(g) * e]); }
    c.agregar(extruir(silueta(f), alto), a, p);
  });
  return c;
}

// Resorte. radio: número, o función de 0 a 1 si se va cerrando
export function muelle(c, radio, grueso, vueltas, largo, a, p, eje = 'x') {
  const n = Math.round(vueltas * 11); const pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n; const w = u * vueltas * VUELTA; const r = typeof radio === 'function' ? radio(u) : radio; const h = (u - 0.5) * largo; const s = Math.cos(w) * r; const t = Math.sin(w) * r;
    pts.push(eje === 'x' ? [p[0] + h, p[1] + s, p[2] + t] : eje === 'y' ? [p[0] + s, p[1] + h, p[2] + t] : [p[0] + s, p[1] + t, p[2] + h]);
  }
  return c.tubo(pts, grueso, a, n * 2);
}

// Filtro de enroscar, parado sobre el eje Y. y0: abajo, y1: arriba, donde asienta su empaque de caucho
export function filtroEnroscable(c, [x, z], y0, y1, r, lata, franja) {
  c.torno([[0, y0], [r * 0.62, y0], [r * 0.86, y0 + 0.006], [r * 0.97, y0 + 0.018], [r, y0 + 0.03], [r, y1 - 0.012], [r * 0.965, y1 - 0.008], [r * 1.03, y1 - 0.006], [r * 1.03, y1 - 0.002], [r * 0.97, y1 - 0.001]], lata, [x, 0, z], 'y', 32);
  ronda(16, (s, t) => c.capsula([x + s * r * 0.955, y0 + 0.014, z + t * r * 0.955], [x + s * r * 0.985, y0 + 0.034, z + t * r * 0.985], 0.0026, lata, 6)); // estrías para la llave de filtro
  const [f0, f1] = franja; c.torno([[r * 1.004, y0 + f0], [r * 1.012, y0 + f0], [r * 1.012, y0 + f1], [r * 1.004, y0 + f1]], ['#1f4e8c', 0.1, 0.42], [x, 0, z], 'y', 32);
  c.torno([[r * 0.97, y1 - 0.0012], [r * 0.3, y1 - 0.0012], [r * 0.27, y1 - 0.004]], ['#c3c8c6', 0.9, 0.35], [x, 0, z], 'y', 32); // plato de lata
  c.aro(r * 0.8, 0.0028, ['#15171a', 0, 0.75], [x, y1 - 0.0004, z], 'y', 32); // empaque
  ronda(8, (s, t) => hueco(c, r * 0.082, [x + s * r * 0.56, y1 - 0.0009, z + t * r * 0.56], 'y')); // por aquí entra
  hueco(c, r * 0.27, [x, y1 - 0.0045, z], 'y'); // y por el centro, donde enrosca, sale limpio
  return c.torno([[r * 0.27, y1 - 0.0012], [r * 0.245, y1 - 0.0022], [r * 0.27, y1 - 0.0032], [r * 0.245, y1 - 0.0042]], ['#8d9499', 0.9, 0.35], [x, 0, z], 'y', 18);
}
