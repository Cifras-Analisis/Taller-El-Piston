// Mueve un pedazo de una pieza (un tornillo, una palanca, una perilla) sin gastar otra malla:
// cambia de lugar sus vértices y después los devuelve a donde estaban.
import * as THREE from 'three';

const movidos = new Map(); // geometría -> Map(vértice inicial -> Trozo)
const hundidos = [];
const v = new THREE.Vector3(); const m3 = new THREE.Matrix3(); const M = new THREE.Matrix4();

export class Trozo {
  // El mismo pedazo siempre devuelve el mismo Trozo, así recuerda cómo estaba.
  static de(malla, { ini, n }) {
    const g = malla.geometry; const m = movidos.get(g) || new Map(); movidos.set(g, m);
    if (!m.has(ini)) m.set(ini, new Trozo(malla, ini, n));
    return m.get(ini);
  }

  constructor(malla, ini, n) {
    this.malla = malla; this.ini = ini; this.n = n;
    const { position, normal } = malla.geometry.attributes;
    this.p0 = position.array.slice(ini * 3, (ini + n) * 3); this.n0 = normal.array.slice(ini * 3, (ini + n) * 3);
  }

  // cuanto: cuánto se mueve desde su sitio original, en el espacio de la pieza
  mover(cuanto) {
    const { position, normal } = this.malla.geometry.attributes; m3.getNormalMatrix(cuanto);
    for (let i = 0, k = this.ini * 3; i < this.p0.length; i += 3, k += 3) {
      v.set(this.p0[i], this.p0[i + 1], this.p0[i + 2]).applyMatrix4(cuanto).toArray(position.array, k);
      v.set(this.n0[i], this.n0[i + 1], this.n0[i + 2]).applyMatrix3(m3).normalize().toArray(normal.array, k);
    }
    for (const a of [position, normal]) { a.addUpdateRange(this.ini * 3, this.n * 3); a.needsUpdate = true; }
  }

  // Gira "ang" radianes alrededor del eje que pasa por c, y se corre "sale" metros por ese eje.
  girar(c, eje, ang, sale = 0) {
    M.makeRotationAxis(eje, ang); const q = c.clone().applyMatrix4(M);
    this.mover(M.setPosition(q.negate().add(c).addScaledVector(eje, sale)));
  }

  esconder() { this.mover(M.makeScale(0, 0, 0)); }

  volver() { this.mover(M.identity()); }
}

// Hunde lo que esté a menos de "radio" del punto c (en el espacio de la pieza). Devuelve la función que dice cuánto, en metros hacia n.
export function hundir(malla, c, n, radio) {
  const { position } = malla.geometry.attributes; const lista = [];
  for (let i = 0; i < position.count; i++) { const f = 1 - v.fromBufferAttribute(position, i).distanceTo(c) / radio; if (f > 0) lista.push([i, v.toArray(), f * f * (3 - 2 * f)]); }
  const mover = (d) => { for (const [i, p, f] of lista) position.setXYZ(i, p[0] + n.x * d * f, p[1] + n.y * d * f, p[2] + n.z * d * f); position.needsUpdate = true; };
  hundidos.push(() => mover(0));
  return mover;
}

// Todo lo movido vuelve a su sitio.
export function devolverTrozos() {
  hundidos.splice(0).forEach((f) => f());
  for (const m of movidos.values()) for (const t of m.values()) t.volver();
  movidos.clear();
}
