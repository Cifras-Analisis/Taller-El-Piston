// Búsqueda de camino (A*) sobre una cuadrícula pequeña. Sin motor de física.
import { LIMITES as L } from './medidas.js';

const PASO = 0.2;
const RADIO = 0.24;
const W = Math.round((L.x * 2) / PASO);
const H = Math.round((L.z * 2) / PASO);

export class Navegacion {
  // obstaculos(): lista de rectángulos [x1, x2, z1, z2] vigentes en este momento
  constructor(obstaculos) { this.obstaculos = obstaculos; }

  libre = (x, z, obstaculos = this.obstaculos()) => {
    if (Math.abs(x) > L.x - RADIO || Math.abs(z) > L.z - RADIO) return false;
    for (const [x1, x2, z1, z2] of obstaculos) {
      if (x > x1 - RADIO && x < x2 + RADIO && z > z1 - RADIO && z < z2 + RADIO) return false;
    }
    return true;
  };

  #celda(x, z) {
    return [Math.min(W - 1, Math.max(0, Math.floor((x + L.x) / PASO))), Math.min(H - 1, Math.max(0, Math.floor((z + L.z) / PASO)))];
  }

  // Devuelve los puntos de la ruta. Si el destino está ocupado, va al sitio libre más cercano.
  ruta(x0, z0, x1, z1) {
    const mapa = new Uint8Array(W * H); const obst = this.obstaculos(); // se piden una sola vez por ruta
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) mapa[j * W + i] = this.libre((i + 0.5) * PASO - L.x, (j + 0.5) * PASO - L.z, obst) ? 1 : 0;
    const cercana = (x, z) => {
      const [ci, cj] = this.#celda(x, z);
      if (mapa[cj * W + ci]) return [ci, cj];
      let mejor = null; let dm = Infinity;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        if (!mapa[j * W + i]) continue;
        const d = (i - ci) ** 2 + (j - cj) ** 2;
        if (d < dm) { dm = d; mejor = [i, j]; }
      }
      return mejor;
    };
    const a = cercana(x0, z0); const b = cercana(x1, z1);
    if (!a || !b) return [];
    const ini = a[1] * W + a[0]; const fin = b[1] * W + b[0];
    const g = new Float32Array(W * H).fill(Infinity);
    const de = new Int32Array(W * H).fill(-1);
    const f = new Float32Array(W * H).fill(Infinity);
    const abiertos = new Set([ini]);
    g[ini] = 0; f[ini] = 0;
    while (abiertos.size) {
      let c = -1;
      for (const n of abiertos) if (c < 0 || f[n] < f[c]) c = n;
      if (c === fin) break;
      abiertos.delete(c);
      const ci = c % W; const cj = (c / W) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const i = ci + di; const j = cj + dj;
        if (i < 0 || j < 0 || i >= W || j >= H || !mapa[j * W + i]) continue;
        if (di && dj && (!mapa[cj * W + i] || !mapa[j * W + ci])) continue; // no corta esquinas
        const n = j * W + i;
        const costo = g[c] + (di && dj ? 1.414 : 1);
        if (costo < g[n]) {
          g[n] = costo; de[n] = c;
          f[n] = costo + Math.hypot(i - b[0], j - b[1]);
          abiertos.add(n);
        }
      }
    }
    if (de[fin] < 0 && fin !== ini) return [];
    const pts = [];
    for (let n = fin; n >= 0; n = de[n]) pts.unshift({ x: ((n % W) + 0.5) * PASO - L.x, z: (((n / W) | 0) + 0.5) * PASO - L.z });
    if (this.libre(x1, z1, obst)) pts.push({ x: x1, z: z1 });
    // Suaviza: elimina puntos intermedios con línea de paso libre.
    const lisa = [];
    let i = 0;
    let desde = { x: x0, z: z0 };
    if (!this.libre(x0, z0, obst)) { desde = pts[0]; lisa.push(desde); }
    while (i < pts.length) {
      let k = pts.length - 1;
      while (k > i && !this.#recto(desde, pts[k], obst)) k--;
      desde = pts[k];
      lisa.push(desde);
      i = k + 1;
    }
    return lisa;
  }

  #recto(a, b, obst) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1);
    for (let i = 1; i <= n; i++) if (!this.libre(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, obst)) return false;
    return true;
  }
}
