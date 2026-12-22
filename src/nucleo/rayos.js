// Rayos rápidos: saber qué pieza hay debajo del ratón, o si algo tapa la vista.
// Three.js compara cada rayo con TODOS los triángulos de una pieza, y el motor tiene decenas de miles: buscar dónde caben
// los dedos frenaba el juego más de medio segundo. Aquí cada pieza grande guarda sus triángulos en cajas dentro de cajas:
// el rayo descarta de un golpe las cajas que no toca y solo mira los pocos triángulos que le quedan cerca.
import * as THREE from 'three';

const HOJA = 12;    // triángulos en cada caja chiquita
const DESDE = 300;  // las piezas con menos triángulos no lo necesitan
const arboles = new WeakMap(); // forma → sus cajas

// Arma las cajas de una forma. limites: 6 números por caja. ramas: 2 por caja (caja chiquita: primer triángulo y cuántos;
// caja con cajas adentro: cuál es la segunda, porque la primera siempre es la siguiente, y un cero).
function armar(forma) {
  const { array, itemSize, isInterleavedBufferAttribute, count } = forma.attributes.position; const orden3 = forma.index?.array; const n = Math.floor((orden3 ? orden3.length : count) / 3);
  if (isInterleavedBufferAttribute || itemSize !== 3 || !(array instanceof Float32Array)) return null;
  const puntas = new Float32Array(n * 9); const caja = new Float32Array(n * 6); const centro = [new Float32Array(n), new Float32Array(n), new Float32Array(n)]; const fila = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    fila[i] = i; const a = (orden3 ? orden3[i * 3] : i * 3) * 3; const b = (orden3 ? orden3[i * 3 + 1] : i * 3 + 1) * 3; const c = (orden3 ? orden3[i * 3 + 2] : i * 3 + 2) * 3;
    for (let e = 0; e < 3; e++) {
      const x = array[a + e]; const y = array[b + e]; const z = array[c + e]; puntas[i * 9 + e] = x; puntas[i * 9 + 3 + e] = y; puntas[i * 9 + 6 + e] = z;
      const menor = x < y ? (x < z ? x : z) : y < z ? y : z; const mayor = x > y ? (x > z ? x : z) : y > z ? y : z; caja[i * 6 + e] = menor; caja[i * 6 + 3 + e] = mayor; centro[e][i] = menor + mayor;
    }
  }
  const limites = new Float32Array((2 * n + 1) * 6); const ramas = new Uint32Array((2 * n + 1) * 2); let cajas = 0; const [cx, cy, cz] = centro;
  const partir = (ini, fin) => {
    const yo = cajas++; let ax = Infinity; let ay = Infinity; let az = Infinity; let bx = -Infinity; let by = -Infinity; let bz = -Infinity; let px = Infinity; let py = Infinity; let pz = Infinity; let qx = -Infinity; let qy = -Infinity; let qz = -Infinity;
    for (let i = ini; i < fin; i++) {
      const t = fila[i]; const o = t * 6; const x = cx[t]; const y = cy[t]; const z = cz[t];
      if (caja[o] < ax) ax = caja[o]; if (caja[o + 1] < ay) ay = caja[o + 1]; if (caja[o + 2] < az) az = caja[o + 2]; if (caja[o + 3] > bx) bx = caja[o + 3]; if (caja[o + 4] > by) by = caja[o + 4]; if (caja[o + 5] > bz) bz = caja[o + 5];
      if (x < px) px = x; if (x > qx) qx = x; if (y < py) py = y; if (y > qy) qy = y; if (z < pz) pz = z; if (z > qz) qz = z;
    }
    const l = yo * 6; limites[l] = ax; limites[l + 1] = ay; limites[l + 2] = az; limites[l + 3] = bx; limites[l + 4] = by; limites[l + 5] = bz; ramas[yo * 2] = ini; ramas[yo * 2 + 1] = fin - ini;
    if (fin - ini <= HOJA) return;
    const e = qx - px >= qy - py ? (qx - px >= qz - pz ? 0 : 2) : qy - py >= qz - pz ? 1 : 2; const medio = centro[e]; const corte = e === 0 ? (px + qx) / 2 : e === 1 ? (py + qy) / 2 : (pz + qz) / 2; // por la mitad del lado más largo
    let a = ini; let b = fin - 1;
    while (a <= b) { const x = fila[a]; if (medio[x] < corte) a++; else { fila[a] = fila[b]; fila[b--] = x; } }
    if (a === ini || a === fin) a = (ini + fin) >> 1; // todos quedaron del mismo lado
    partir(ini, a); ramas[yo * 2] = cajas; ramas[yo * 2 + 1] = 0; partir(a, fin);
  };
  if (n) partir(0, n);
  const juntas = new Float32Array(n * 9); for (let i = 0; i < n; i++) { const o = fila[i] * 9; for (let j = 0; j < 9; j++) juntas[i * 9 + j] = puntas[o + j]; } // vecinos en el espacio, vecinos en la memoria
  return { puntas: juntas, limites: limites.slice(0, cajas * 6), ramas: ramas.slice(0, cajas * 2) };
}

function arbolDe(malla) {
  const f = malla.geometry; const p = f.attributes.position; const cuantos = (f.index ? f.index.count : p?.count || 0) / 3;
  if (cuantos < DESDE || Array.isArray(malla.material) || f.drawRange.count !== Infinity) return null;
  if (!arboles.has(f)) arboles.set(f, armar(f)); // una sola vez: un perno que se corre un poco al aflojarlo no cambia lo que importa aquí
  return arboles.get(f);
}

const lento = THREE.Mesh.prototype.raycast; const alReves = new THREE.Matrix4(); const de = new THREE.Vector3(); const hacia = new THREE.Vector3(); const pila = new Uint32Array(256);

// Lo primero que toca el rayo en una pieza (los que preguntan solo usan el más cercano)
function tocar(rayo, salida) {
  if (this.material === undefined) return; const a = arbolDe(this); if (!a) { lento.call(this, rayo, salida); return; }
  // El rayo se pasa a las medidas de la pieza sin emparejar su largo: así las distancias siguen siendo las del mundo.
  alReves.copy(this.matrixWorld).invert(); de.copy(rayo.ray.origin).applyMatrix4(alReves);
  const m = alReves.elements; const r = rayo.ray.direction; hacia.set(m[0] * r.x + m[4] * r.y + m[8] * r.z, m[1] * r.x + m[5] * r.y + m[9] * r.z, m[2] * r.x + m[6] * r.y + m[10] * r.z);
  const { x: ox, y: oy, z: oz } = de; const dx = hacia.x || 1e-12; const dy = hacia.y || 1e-12; const dz = hacia.z || 1e-12; const ix = 1 / dx; const iy = 1 / dy; const iz = 1 / dz;
  const { limites: L, ramas: R, puntas: P } = a; const { side } = this.material; let mejor = rayo.far; let cual = -1; let alto = 0; pila[alto++] = 0;
  while (alto) {
    const c = pila[--alto]; const l = c * 6;
    const x1 = (L[l] - ox) * ix; const x2 = (L[l + 3] - ox) * ix; const y1 = (L[l + 1] - oy) * iy; const y2 = (L[l + 4] - oy) * iy; const z1 = (L[l + 2] - oz) * iz; const z2 = (L[l + 5] - oz) * iz;
    const entra = Math.max(Math.min(x1, x2), Math.min(y1, y2), Math.min(z1, z2), rayo.near); const sale = Math.min(Math.max(x1, x2), Math.max(y1, y2), Math.max(z1, z2), mejor);
    if (entra > sale * 1.0000004 + 1e-9) continue; // no toca esta caja, o ya hay algo más cerca
    const primero = R[c * 2]; const cuantos = R[c * 2 + 1];
    if (!cuantos) { pila[alto++] = primero; pila[alto++] = c + 1; continue; }
    for (let i = primero; i < primero + cuantos; i++) {
      const o = i * 9; const ax = P[o]; const ay = P[o + 1]; const az = P[o + 2]; const ux = P[o + 3] - ax; const uy = P[o + 4] - ay; const uz = P[o + 5] - az; const vx = P[o + 6] - ax; const vy = P[o + 7] - ay; const vz = P[o + 8] - az;
      const px = dy * vz - dz * vy; const py = dz * vx - dx * vz; const pz = dx * vy - dy * vx; const det = ux * px + uy * py + uz * pz;
      if (det === 0 || (side === THREE.FrontSide && det < 0) || (side === THREE.BackSide && det > 0)) continue; // de canto, o por la cara que no se ve
      const k = 1 / det; const tx = ox - ax; const ty = oy - ay; const tz = oz - az; const u = (tx * px + ty * py + tz * pz) * k; if (u < 0 || u > 1) continue;
      const qx = ty * uz - tz * uy; const qy = tz * ux - tx * uz; const qz = tx * uy - ty * ux; const v = (dx * qx + dy * qy + dz * qz) * k; if (v < 0 || u + v > 1) continue;
      const t = (vx * qx + vy * qy + vz * qz) * k; if (t >= rayo.near && t <= mejor) { mejor = t; cual = i; }
    }
  }
  if (cual < 0) return;
  const o = cual * 9; const lado = (j) => new THREE.Vector3(P[o + j] - P[o], P[o + j + 1] - P[o + 1], P[o + j + 2] - P[o + 2]);
  salida.push({ distance: mejor, point: rayo.ray.at(mejor, new THREE.Vector3()), object: this, face: { normal: lado(3).cross(lado(6)).normalize() } });
}

export function prenderRayosRapidos() { THREE.Mesh.prototype.raycast = tocar; }

// Arma de una vez las cajas de lo que se toca, para que el primer rayo tampoco frene el juego.
export function prepararRayos(mallas) { for (const m of mallas) if (m.isMesh && m.raycast === tocar) arbolDe(m); }
export const rayoLento = lento; // para comparar en las pruebas
