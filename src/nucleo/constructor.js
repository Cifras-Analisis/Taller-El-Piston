// Constructor de piezas: junta láminas curvas, torneados, tubos y cajas en UNA sola malla
// con color, metal y rugosidad por vértice.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat } from './materiales.js';

// Acabados: [color, metal, rugosidad]
export const A = {
  hierro: ['#59626b', 0.75, 0.55],
  aluminio: ['#b4bcc2', 0.85, 0.38],
  acero: ['#d5dade', 0.95, 0.22],
  oxido: ['#7a4a33', 0.5, 0.7],
  negro: ['#20262c', 0.1, 0.6],
  caucho: ['#191c1f', 0, 0.9],
  plastico: ['#2b3138', 0, 0.45],
  azul: ['#1f4e8c', 0.2, 0.45],
  amarillo: ['#f2ae1c', 0.05, 0.5],
  rojo: ['#c4301f', 0.1, 0.4],
  laton: ['#c9a24a', 0.9, 0.35],
  blanco: ['#eef1f2', 0, 0.55],
  madera: ['#a9773f', 0, 0.8],
};

const m4 = new THREE.Matrix4();
const m3 = new THREE.Matrix3();
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const lugar = new THREE.Vector3();
const uno = new THREE.Vector3(1, 1, 1);
const tonos = new Map(); // cada color escrito como texto se interpreta una sola vez
const tono = (c) => { if (c.isColor) return c; if (!tonos.has(c)) tonos.set(c, new THREE.Color(c)); return tonos.get(c); };
const seguidos = (n) => { const d = new Uint32Array(n); for (let i = 0; i < n; i++) d[i] = i; return d; };

// Caja de puntas redondas. El molde se calcula una vez y cada caja lo estira a su medida.
let molde;
function cajaRedonda(w, h, d, bisel) {
  if (!molde) {
    const b = new THREE.BoxGeometry(1, 1, 1, 5, 5, 5); b.deleteAttribute('normal'); b.deleteAttribute('uv');
    const g = mergeVertices(b); const p = g.attributes.position.array; const v = new THREE.Vector3(); const normal = new Float32Array(p.length);
    const lado = p.map(Math.sign);
    for (let i = 0; i < p.length; i += 3) v.set(p[i] - lado[i] * 0.1, p[i + 1] - lado[i + 1] * 0.1, p[i + 2] - lado[i + 2] * 0.1).normalize().toArray(normal, i);
    molde = { indice: g.index, lado, normal };
  }
  const r = Math.min(w / 2, h / 2, d / 2, bisel); const recto = [w / 2 - r, h / 2 - r, d / 2 - r];
  const g = new THREE.BufferGeometry().setIndex(molde.indice);
  g.setAttribute('position', new THREE.BufferAttribute(molde.lado.map((s, i) => s * recto[i % 3] + molde.normal[i] * r), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(molde.normal, 3));
  return g;
}

// Lámina curva: fn(u, v) da el punto [x, y, z] con u y v entre 0 y 1. Mira hacia du × dv.
export function lamina(fn, nu, nv) {
  const p = []; const idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.push(...fn(i / nu, j / nv));
  const n = nv + 1;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * n + j; idx.push(a, a + n, a + 1, a + n, a + n + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Bola irregular y lisa: sirve para copas de árbol, matas y piedras. fn(dir) da el radio en esa dirección.
export function bulto(fn, detalle = 2) {
  const g0 = new THREE.IcosahedronGeometry(1, detalle); g0.deleteAttribute('normal'); g0.deleteAttribute('uv');
  const g = mergeVertices(g0); const p = g.attributes.position; const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(fn(v)); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  return g;
}

export class Constructor {
  constructor() { this.partes = []; this.trozos = {}; this.pernos = []; }

  // Le pone nombre a las últimas "n" partes para poder moverlas solas después: ver mundo/trozos.js
  marcar(nombre, n = 1) { this.trozos[nombre] = { parte: this.partes.length - n, n }; return this; }

  // Anota un tornillo de verdad. c: centro, d: hacia dónde va su eje.
  #perno(c, d, r, largo, clase) { this.pernos.push({ parte: this.partes.length - 1, n: 1, c, d, r, largo, clase }); return this; }

  // p: posición, r: rotación en radianes, a: acabado, s: escala (negativa: en espejo). No cambia la geometría que recibe.
  agregar(geo, a = A.hierro, p = [0, 0, 0], r = [0, 0, 0], s) {
    const P = geo.attributes.position.array; const N = geo.attributes.normal.array; const n = geo.attributes.position.count;
    const M = m4.compose(lugar.set(...p), q.setFromEuler(e.set(...r)), s ? new THREE.Vector3(...s) : uno).elements;
    const K = m3.getNormalMatrix(m4).elements; const c = tono(a[0]);
    const pos = new Float32Array(n * 3); const nor = new Float32Array(n * 3); const col = new Float32Array(n * 3); const mr = new Float32Array(n * 2);
    for (let i = 0, k = 0; i < n; i++, k += 3) {
      const x = P[k]; const y = P[k + 1]; const z = P[k + 2];
      pos[k] = M[0] * x + M[4] * y + M[8] * z + M[12]; pos[k + 1] = M[1] * x + M[5] * y + M[9] * z + M[13]; pos[k + 2] = M[2] * x + M[6] * y + M[10] * z + M[14];
      const u = N[k]; const v = N[k + 1]; const w = N[k + 2];
      const nx = K[0] * u + K[3] * v + K[6] * w; const ny = K[1] * u + K[4] * v + K[7] * w; const nz = K[2] * u + K[5] * v + K[8] * w; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nor[k] = nx / l; nor[k + 1] = ny / l; nor[k + 2] = nz / l;
      col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
      mr[i * 2] = a[1]; mr[i * 2 + 1] = a[2];
    }
    const indice = geo.index ? geo.index.array.slice() : seguidos(n);
    if (m4.determinant() < 0) for (let i = 0; i < indice.length; i += 3) { const t = indice[i + 1]; indice[i + 1] = indice[i + 2]; indice[i + 2] = t; } // en espejo: se voltean los triángulos
    const g = new THREE.BufferGeometry().setIndex(new THREE.BufferAttribute(indice, 1));
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('mr', new THREE.BufferAttribute(mr, 2));
    this.partes.push(g);
    return this;
  }

  // Varía el tono de la última parte: fn(x, y, z) da cuánto aclara (más de 1) u oscurece.
  matiz(fn) {
    const { position: q1, color: k } = this.partes[this.partes.length - 1].attributes;
    for (let i = 0; i < k.count; i++) {
      const f = fn(q1.getX(i), q1.getY(i), q1.getZ(i));
      k.setXYZ(i, k.getX(i) * f, k.getY(i) * f, k.getZ(i) * f);
    }
    return this;
  }

  // Colorea la última parte: fn(x, y, z) da un color. Con porCara, cada triángulo sale de un solo tono.
  pintar(fn, porCara) {
    const fin = this.partes.length - 1; const paso = porCara ? 3 : 1;
    if (porCara) { const g = this.partes[fin].toNonIndexed(); this.partes[fin] = g.setIndex(new THREE.BufferAttribute(seguidos(g.attributes.position.count), 1)); }
    const { position: { array: p }, color: k } = this.partes[fin].attributes;
    for (let i = 0; i < k.count; i += paso) {
      let x = 0; let y = 0; let z = 0;
      for (let j = i * 3; j < (i + paso) * 3; j += 3) { x += p[j] / paso; y += p[j + 1] / paso; z += p[j + 2] / paso; }
      const c = tono(fn(x, y, z));
      for (let j = i; j < i + paso; j++) k.setXYZ(j, c.r, c.g, c.b);
    }
    return this;
  }

  caja(w, h, d, a, p, r, bisel = 0) {
    const geo = bisel ? cajaRedonda(w, h, d, bisel) : new THREE.BoxGeometry(w, h, d);
    return this.agregar(geo, a, p, r);
  }

  // Cilindro con eje a lo largo de X, Y o Z.
  cil(r1, r2, largo, a, p, eje = 'y', seg = 20) {
    const rot = { x: [0, 0, -Math.PI / 2], y: [0, 0, 0], z: [Math.PI / 2, 0, 0] }[eje];
    this.agregar(new THREE.CylinderGeometry(r1, r2, largo, seg), a, p, rot);
    // Los de seis lados son cabezas de tornillo: a esas les cae la llave
    return seg === 6 && (r1 === r2 || largo < 0.025) ? this.#perno([...p], [eje === 'x' ? 1 : 0, eje === 'y' ? 1 : 0, eje === 'z' ? 1 : 0], Math.max(r1, r2), largo, 'hexagonal') : this;
  }

  aro(radio, grueso, a, p, eje = 'x', seg = 24) {
    const rot = { x: [0, Math.PI / 2, 0], y: [Math.PI / 2, 0, 0], z: [0, 0, 0] }[eje];
    return this.agregar(new THREE.TorusGeometry(radio, grueso, grueso > 0.012 ? 12 : 7, seg), a, p, rot);
  }

  esfera(r, a, p, s, lados = 18) { return this.agregar(new THREE.SphereGeometry(r, lados, Math.round(lados * 0.66)), a, p, [0, 0, 0], s); }

  tubo(puntos, r, a, seg = 16) {
    const curva = new THREE.CatmullRomCurve3(puntos.map((v) => new THREE.Vector3(...v)));
    return this.agregar(new THREE.TubeGeometry(curva, seg, r, r > 0.012 ? 14 : 8), a);
  }

  lamina(fn, nu, nv, a, s) { return this.agregar(lamina(fn, nu, nv), a, [0, 0, 0], [0, 0, 0], s); }

  // Pieza torneada: perfil de puntos [radio, avance] girado sobre el eje.
  torno(perfil, a, p, eje = 'y', seg = 24, s) {
    const rot = { x: [0, 0, -Math.PI / 2], y: [0, 0, 0], z: [Math.PI / 2, 0, 0] }[eje];
    return this.agregar(new THREE.LatheGeometry(perfil.map((v) => new THREE.Vector2(...v)), seg), a, p, rot, s);
  }

  // Cápsula entre dos puntos: sirve para brazos, piernas y piezas de puntas redondas.
  capsula(p1, p2, r, a, seg = 10) {
    const v1 = new THREE.Vector3(...p1); const v2 = new THREE.Vector3(...p2);
    const dir = v2.clone().sub(v1);
    const g = new THREE.CapsuleGeometry(r, dir.length(), 4, seg);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
    return this.agregar(g, a, v1.add(v2).multiplyScalar(0.5).toArray());
  }

  // Tubo de grueso variable: radio(u) con u de 0 a 1 a lo largo del recorrido.
  ducto(puntos, radio, a, n = 24, lados = 18) {
    const curva = new THREE.CatmullRomCurve3(puntos.map((v) => new THREE.Vector3(...v)));
    const m = curva.computeFrenetFrames(n, false);
    return this.lamina((u, v) => {
      const i = Math.round(u * n); const p = curva.getPointAt(u); const w = v * Math.PI * 2; const k = radio(u);
      return p.addScaledVector(m.normals[i], Math.cos(w) * k).addScaledVector(m.binormals[i], Math.sin(w) * k).toArray();
    }, n, lados, a);
  }

  // Manguera corrugada: el radio sube y baja a lo largo del recorrido.
  fuelle(puntos, r, ondas, a) { return this.ducto(puntos, (u) => r * (1 + 0.12 * Math.sin(u * ondas * Math.PI * 2 - Math.PI / 2)), a, ondas * 6); }

  // Abrazadera metálica: banda con su tornillo. dir: hacia dónde va la manguera.
  abrazadera(r, p, dir, a = ['#d5dade', 0.95, 0.22], tornillo = ['#d5dade', 0.95, 0.22]) {
    const q1 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());
    const banda = new THREE.LatheGeometry([[r, -0.006], [r + 0.0022, -0.006], [r + 0.0022, 0.006], [r, 0.006]].map((v) => new THREE.Vector2(...v)), 24);
    this.agregar(banda.applyQuaternion(q1), a, p);
    const t = new THREE.CylinderGeometry(0.0045, 0.0045, 0.024, 8).rotateZ(Math.PI / 2).translate(0, 0, r + 0.005);
    this.agregar(t.applyQuaternion(q1), tornillo, p);
    const c = new THREE.Vector3(0, 0, r + 0.005).applyQuaternion(q1).add(lugar.set(...p));
    return this.#perno(c.toArray(), new THREE.Vector3(1, 0, 0).applyQuaternion(q1).toArray(), 0.0045, 0.024, 'abrazadera');
  }

  // Barra recta entre dos puntos.
  barra(p1, p2, w, d, a) {
    const v1 = new THREE.Vector3(...p1);
    const v2 = new THREE.Vector3(...p2);
    const dir = v2.clone().sub(v1);
    const g = new THREE.BoxGeometry(w, dir.length(), d);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
    return this.agregar(g, a, v1.add(v2).multiplyScalar(0.5).toArray());
  }

  // Perfil 2D (x,y) extruido a lo largo de Z y centrado en z.
  perfil(puntos, ancho, a, z = 0, bisel = 0.012) {
    const f = puntos instanceof THREE.Shape ? puntos : new THREE.Shape(puntos.map((v) => new THREE.Vector2(...v)));
    const g = new THREE.ExtrudeGeometry(f, { depth: ancho - bisel * 2, bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 1, curveSegments: 10 });
    return this.agregar(g, a, [0, 0, z - ancho / 2 + bisel]);
  }

  // Une todas las partes. Los triángulos comparten vértices: la tarjeta gráfica trabaja unas cinco veces menos.
  geometria() {
    const total = (f) => this.partes.reduce((s, p) => s + f(p), 0); const n = total((p) => p.attributes.position.count);
    const g = new THREE.BufferGeometry();
    for (const [nombre, w] of [['position', 3], ['normal', 3], ['color', 3], ['mr', 2]]) {
      const d = new Float32Array(n * w); let o = 0;
      for (const p of this.partes) { d.set(p.attributes[nombre].array, o); o += p.attributes[nombre].array.length; }
      g.setAttribute(nombre, new THREE.BufferAttribute(d, w));
    }
    const d = new (n < 65536 ? Uint16Array : Uint32Array)(total((p) => p.index.count)); let o = 0; let base = 0;
    const inicio = [0]; // en qué vértice empieza cada parte
    for (const p of this.partes) { for (const i of p.index.array) d[o++] = i + base; base += p.attributes.position.count; inicio.push(base); }
    g.setIndex(new THREE.BufferAttribute(d, 1));
    const tramo = (t) => ({ ini: inicio[t.parte], n: inicio[t.parte + t.n] - inicio[t.parte] });
    g.userData = { pernos: this.pernos.map((t) => ({ ...t, ...tramo(t) })), trozos: Object.fromEntries(Object.entries(this.trozos).map(([k, t]) => [k, tramo(t)])) };
    this.partes = []; this.pernos = []; this.trozos = {};
    return g;
  }

  // Crea la malla con el origen en "centro" para poder girarla y cargarla.
  malla(centro = [0, 0, 0], material = mat.base) {
    const g = this.geometria();
    g.translate(-centro[0], -centro[1], -centro[2]);
    for (const t of g.userData.pernos) t.c = t.c.map((v, i) => v - centro[i]);
    const m = new THREE.Mesh(g, material);
    m.position.set(...centro);
    return m;
  }
}
