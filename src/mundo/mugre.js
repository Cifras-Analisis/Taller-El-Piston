// Mugre que se limpia frotando: pegotes repartidos sobre lo que ve la cámara.
// Cada pasada de la herramienta borra lo que toca. Todos son una sola malla repetida.
import * as THREE from 'three';
import { Constructor, bulto } from '../nucleo/constructor.js';
import { mat } from '../nucleo/materiales.js';

const N = 20; const DURA = 330;
// Color, metal y aspereza, y qué tan abultado es cada pegote
const CLASES = {
  grasa: [['#17100a', 0.25, 0.12], 0.3], hollin: [['#0c0c0d', 0, 1], 0.14], oxido: [['#93512a', 0, 0.95], 0.24], sulfato: [['#cfe9da', 0, 1], 0.5],
  empaque: [['#33443f', 0, 0.85], 0.16], polvo: [['#a8946f', 0, 1], 0.16], caucho: [['#121314', 0, 0.95], 0.2],
  agua: [['#54c78f', 0.1, 0.06], 0.42], acpm: [['#c98a2b', 0.1, 0.08], 0.22], vaselina: [['#f2e7b4', 0, 0.22], 0.34],
};
const EJE_Y = new THREE.Vector3(0, 1, 0);

export class Mugre {
  constructor(escena) {
    this.formas = {}; this.puntos = [];
    this.malla = new THREE.InstancedMesh(this.#forma('grasa'), mat.base, N);
    this.malla.frustumCulled = false; this.malla.visible = false; this.malla.raycast = () => {};
    this.o = new THREE.Object3D(); escena.add(this.malla);
  }

  #forma(clase) {
    const [acabado, alto] = CLASES[clase];
    return this.formas[clase] ||= new Constructor().agregar(bulto((v) => 1 + 0.2 * Math.sin(v.x * 4 + 1) * Math.cos(v.z * 5) + 0.12 * Math.sin(v.z * 9 + v.x * 3), 2), acabado, [0, 0, 0], [0, 0, 0], [1, alto, 1]).geometria();
  }

  // lugares: [{ p, n, r }] punto, hacia dónde mira la superficie y tamaño. aparece: en vez de borrarse, se va untando.
  poner(clase, lugares, aparece = false) {
    this.malla.geometry = this.#forma(clase); this.aparece = aparece;
    this.puntos = lugares.slice(0, N).map((l, i) => ({ ...l, q: new THREE.Quaternion().setFromUnitVectors(EJE_Y, l.n).multiply(new THREE.Quaternion().setFromAxisAngle(EJE_Y, i * 2.4)), vida: 1 }));
    this.malla.count = this.puntos.length; this.malla.visible = true; this.#pintar();
  }

  quitar() { this.malla.visible = false; this.puntos = []; }

  // Pasa la herramienta por (x, y), en pixeles, un tramo de n pixeles. Devuelve cuánto limpió del total (0 a 1).
  pasar(x, y, n, pantalla, radio = 54) { // DURA: pixeles de frotar encima de un pegote para que salga
    let limpio = 0;
    for (const s of this.puntos) {
      if (!s.vida) continue;
      const a = pantalla(s.p); const d = Math.hypot(a.x - x, a.y - y); if (d > radio) continue;
      const antes = s.vida; s.vida = Math.max(0, s.vida - (n / DURA) * (1 - (0.5 * d) / radio)); if (s.vida < 0.12) s.vida = 0;
      limpio += antes - s.vida;
    }
    if (limpio) this.#pintar();
    return limpio / (this.puntos.length || 1);
  }

  // Deja solo una parte, sin frotar. k: 0 todo … 1 limpio
  borrar(k) { this.puntos.forEach((s, i) => { s.vida = Math.min(s.vida, Math.min(1, Math.max(0, (i + 1) - k * (this.puntos.length + 1)))); }); this.#pintar(); }

  repintar() { if (this.puntos.length) this.#pintar(); }

  // Pegotes que faltan. Si hay varios sitios sucios (de: cuál), solo los del primero sin terminar.
  get faltan() { const de = this.puntos.find((s) => s.vida > 0.3)?.de; return this.puntos.filter((s) => s.vida > 0.02 && (de === undefined || s.de === de)); }

  // El pegote más entero: ahí falta limpiar
  get sucio() { const f = this.faltan; return (f.length ? f : this.puntos).reduce((a, s) => (!a || s.vida > a.vida ? s : a), null); }

  // Lleva "p" (el centro del aro) a la mugre que falta más cerca de donde está. Así el aro va guiando la mano.
  centro(p) {
    const f = this.faltan; if (!f.length) return p;
    let cerca = f[0]; let menos = Infinity;
    for (const s of f) { const d = s.p.distanceTo(p) + (s.vida > 0.5 ? 0 : 0.2); if (d < menos) { menos = d; cerca = s; } }
    let suma = 0; const c = new THREE.Vector3();
    for (const s of f) if (s.p.distanceTo(cerca.p) < 0.07) { c.addScaledVector(s.p, s.vida); suma += s.vida; }
    return p.copy(c).divideScalar(suma);
  }

  #pintar() {
    const { o } = this;
    this.puntos.forEach((s, i) => { o.position.copy(s.p); o.quaternion.copy(s.q); o.scale.setScalar(Math.max(0.0001, s.r * (this.aparece ? 1 - s.vida : 0.35 + 0.65 * s.vida) * (this.aparece || s.vida ? 1 : 0))); o.updateMatrix(); this.malla.setMatrixAt(i, o.matrix); });
    this.malla.instanceMatrix.needsUpdate = true;
  }
}
