// Las manos del jugador: acercan la cámara, ponen la herramienta en su punto y vuelven cada gesto un movimiento de la pieza.
// Lo básico está aquí (girar tornillos, jalar, encajar). Los demás trabajos (frotar, medir, alumbrar…) están en oficios.js.
import * as THREE from 'three';
import { animar } from '../nucleo/animacion.js';
import { son } from '../nucleo/sonido.js';
import { mat } from '../nucleo/materiales.js';
import { ManosJugador, alFrente } from '../mundo/manos3d.js';
import { tornillosDe } from '../mundo/tornillos.js';
import { Mugre } from '../mundo/mugre.js';
import { Vertido } from '../mundo/vertido.js';

const CERCA = 0.62; // a qué distancia se mira un tornillo
const LARGAS = { torquimetro: 0.86, cruceta: 0.8, 'copa-larga': 0.7 }; // con estas hay que alejarse para ver la mano
const VUELTAS = 1.6; // las mismas que da el tornillo: ver mundo/tornillos.js
const EJE = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
export const V = (a) => (a.isVector3 ? a.clone() : new THREE.Vector3(...a));
const parejo = (t) => t;
// Lo que queda de v al acostarlo sobre la superficie que mira hacia n
const sobre = (v, n, otro) => { const r = v.clone().addScaledVector(n, -v.dot(n)); return r.lengthSq() > 1e-4 ? r.normalize() : sobre(otro, n, EJE.x); };
const M = new THREE.Matrix4();
export const esfera = (malla) => { if (!malla.geometry.boundingSphere) malla.geometry.computeBoundingSphere(); malla.updateWorldMatrix(true, false); return malla.localToWorld(malla.geometry.boundingSphere.center.clone()); };
const giroDe = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(x, y, z));
const vuelta = (eje, a) => new THREE.Quaternion().setFromAxisAngle(EJE[eje], a);

// Dónde se trabaja una pieza: el centro o, si es la punta de un cable o de un tubo largo, esa punta
export const centroDe = (p) => { p.malla.updateWorldMatrix(true, false); return p.quieto ? p.malla.getWorldPosition(new THREE.Vector3()) : esfera(p.malla); };

// Cómo se usa cada herramienta, en sus propias medidas (ver mundo/modelosHerramientas.js).
//   boca: la punta que trabaja · eje: hacia dónde apunta esa punta · mango: por dónde se agarra · cruz: el mango va atravesado
//   llega: de dónde viene la herramienta [derecho a la superficie, desde el codo, desde los ojos] · lejos: a cuánto trabaja
const USO = {
  ratchet: { boca: [0, 0.113, 0.05], eje: 'z', mango: [0, -0.072, 0] },
  torquimetro: { boca: [0, 0.223, 0.027], eje: 'z', mango: [0, -0.13, 0] },
  'llave-mixta': { boca: [0, 0.114, 0], eje: 'z', mango: [0, -0.06, 0] },
  'llave-filtro': { boca: [0, 0.075, 0], eje: 'z', mango: [0, -0.085, 0] },
  'copa-larga': { boca: [0, 0.085, 0], eje: 'y', mango: [0.058, -0.08, 0], cruz: true },
  cruceta: { boca: [0, 0.16, 0], eje: 'y', mango: [0.1, 0, 0], cruz: true },
  destornillador: { boca: [0, 0.135, 0], eje: 'y', mango: [0, -0.06, 0], llega: [0.8, 0.5, 0.2] },
  alicate: { boca: [0, 0.1, 0], eje: 'y', mango: [0, -0.07, 0], llega: [0.5, 0.8, 0.3] },
  espatula: { boca: [0, 0.133, 0], eje: 'y', mango: [0, -0.045, 0], llega: [0.55, 0.85, 0] },
  extractor: { boca: [0.05, 0.11, 0], eje: 'y', mango: [0, -0.092, 0], cruz: true, llega: [1, 0, 0] },
  instalador: { boca: [0, 0.092, 0], eje: 'y', mango: [0, -0.1, 0], llega: [1, 0, 0] },
  centrador: { boca: [0, 0.12, 0], eje: 'y', mango: [0, -0.065, 0], llega: [1, 0, 0] },
  cepillo: { boca: [0, 0.06, 0.036], eje: 'z', mango: [0, -0.06, 0.012], llega: [1, 0, 0] },
  trapo: { boca: [0, -0.012, 0], eje: '-y', plana: true, llega: [1, 0, 0] },
  desengrasante: { boca: [0, 0.118, 0.08], eje: 'z', mango: [0, 0.0, 0], llega: [0.5, 0, 0.7], lejos: 0.07 },
  linterna: { boca: [0, 0.08, 0], eje: 'y', mango: [0, -0.02, 0], llega: [0.1, 0.8, 0.4], lejos: 0.12 },
  multimetro: { boca: [0.078, 0.083, 0.016], eje: 'y', mango: [0, -0.02, -0.02], llega: [0.1, 0.9, 0.35] },
  cinta: { boca: [-0.05, 0, 0], eje: 'y', mango: [0, 0, 0], llega: [1, 0, 0] },
};

export class Manos {
  constructor(juego) {
    this.j = juego; this.g = juego.gestos; this.mundo = juego.mundo; const { escena } = this.mundo;
    this.manos = new ManosJugador(escena); this.mugre = new Mugre(escena); this.vertido = new Vertido(this.mundo);
    this.ancla = new THREE.Object3D(); escena.add(this.ancla);
    this.ojo = new THREE.PerspectiveCamera(50, 1, 0.05, 50); // la cámara donde va a quedar: con ella se calcula qué se ve
    this.rayo = new THREE.Raycaster();
    this.cerca = false; // con las manos a la vista no se dibuja el mecánico
    this.estorba = {};  // qué parte de la camioneta se atraviesa: juego.js la desvanece
    this.laminas = []; escena.traverse((o) => { const n = [mat.carro, mat.vano].includes(o.material) ? 'carro' : o.material === mat.chasis && 'chasis'; if (n) this.laminas.push([n, o]); });
    this.util = null;
  }

  // ---------- Cámara ----------
  // Acerca la vista a un punto. dir: desde dónde se mira.
  acercar(punto, dir, radio = CERCA) {
    this.ancla.position.copy(punto); this.cerca = true;
    this.j.camara.enfocar(this.ancla, dir.toArray(), radio); this.#ubicar(); this.estorba = this.#queTapa(punto);
  }

  // Mira una pieza completa, desde su propia vista o desde la de otra
  enfocar(id, vista) { this.cerca = true; this.estorba = {}; this.j.enfocar(id, vista); this.#ubicar(); }

  // Carrocería, chasís o ruedas entre la cámara y lo que se trabaja
  #queTapa(punto) {
    const r = {}; const a = this.ojo.position; const medir = [[0, 0], [0.09, 0], [-0.09, 0], [0, 0.09], [0, -0.09]]; const propia = this.mundo.piezas[this.j.foco]?.malla.material;
    this.mundo.camioneta.updateMatrixWorld();
    for (const [n, m] of this.laminas) {
      if (r[n] || m.material === propia || !m.visible) continue;
      const { side } = m.material; m.material.side = THREE.DoubleSide; // desvanecida solo tiene una cara y el rayo se la saltaría
      const tapados = medir.filter(([x, y]) => { const b = punto.clone().addScaledVector(this.der, x).addScaledVector(this.arriba, y).sub(a); this.rayo.far = b.length() - 0.02; this.rayo.set(a, b.normalize()); return this.rayo.intersectObject(m, false).length > 0; });
      r[n] = tapados.length > 1 || tapados[0] === medir[0]; // el centro, o al menos dos lados
      m.material.side = side;
    }
    this.rayo.far = Infinity; return r;
  }

  #ubicar() {
    this.j.camara.destino(this.ojo); this.der = new THREE.Vector3(); this.arriba = new THREE.Vector3(); this.atras = new THREE.Vector3();
    this.ojo.matrixWorld.extractBasis(this.der, this.arriba, this.atras);
    this.codo = this.der.clone().multiplyScalar(0.5).addScaledVector(this.arriba, -0.75).addScaledVector(this.atras, 0.26).normalize(); // de la mano hacia el codo
  }

  // Piezas que pueden tapar la vista. La carrocería no cuenta: se desvanece sola.
  solidos() {
    return Object.values(this.mundo.piezas).map((p) => p.malla).filter((m) => { if (m.material === mat.carro) return false; for (let o = m; o; o = o.parent) if (!o.visible) return false; return true; });
  }

  // Busca desde dónde mirar un punto sin que nada lo tape. n: hacia dónde mira la superficie; vista: la cámara de siempre de esa pieza.
  desde(punto, n, vista, radio, solidos = this.solidos()) {
    const L = this.j.camara.limites; const base = V(vista).normalize(); const lista = [];
    if (!this.mundo.elevador.arriba && base.y < 0) base.setY(0.12).normalize();
    for (const g of [0, 0.4, -0.4, 0.85, -0.85, 1.3, -1.3]) for (const k of [0.25, 0.5, 0.75, 0]) for (const y of [0, 0.4, -0.35]) {
      const dir = base.clone().lerp(n, k).normalize(); dir.applyAxisAngle(EJE.y, g); dir.y += y; dir.normalize();
      const de = dir.dot(n); const alto = punto.y + dir.y * radio;
      if (de < 0.3 || Math.abs(dir.y) > 0.9 || alto < 0.16 || alto > L.alto - 0.5) continue;
      lista.push({ dir, costo: dir.angleTo(base) * 0.75 + (1 - de) * 0.55 });
    }
    lista.sort((a, b) => a.costo - b.costo);
    const libre = lista.slice(0, 40).find(({ dir }) => {
      this.rayo.set(punto.clone().addScaledVector(dir, radio), dir.clone().negate()); this.rayo.near = 0.02; this.rayo.far = radio - 0.016;
      return !this.rayo.intersectObjects(solidos, false).length;
    });
    this.rayo.near = 0; this.rayo.far = Infinity;
    return libre || { dir: lista[0]?.dir || base, costo: 9 };
  }

  // ---------- Herramienta y manos ----------
  // Pasa la herramienta del cinturón a las manos. Sin herramienta quedan las manos solas.
  tomar(id, escala = 1) {
    this.#guardar(); this.signo = 0; this.uso = USO[id] || null; if (!this.uso) return;
    this.j.cinturon.prestar(id); const h = this.util = this.mundo.herramientas[id]; this.mundo.escena.add(h); h.scale.setScalar(escala); h.visible = true; alFrente(h);
  }

  #guardar() { if (this.util) { alFrente(this.util, false); this.j.cinturon.enMano(); } this.util = null; this.uso = null; this.manos.guante = Boolean(this.j.partida?.epp); this.manos.quitar(); }

  // Deja la boca de la herramienta en "punto" y agarra el mango
  #poner(q, punto, brazo) {
    const h = this.util; const { boca, mango, cruz, plana } = this.uso; h.quaternion.copy(q);
    h.position.copy(punto).sub(V(boca).multiplyScalar(h.scale.x).applyQuaternion(q));
    if (!plana) this.#agarrar(V(mango).multiplyScalar(h.scale.x).applyQuaternion(q).add(h.position), EJE[cruz ? 'x' : 'y'].clone().applyQuaternion(q), brazo);
  }

  #agarrar(punto, eje, brazo) {
    this.signo ||= sobre(brazo, eje, this.atras).cross(eje).dot(this.atras) < 0 ? -1 : 1; // el dorso de la mano queda hacia ti
    this.manos.agarrar(punto, eje.multiplyScalar(this.signo), brazo);
  }

  // Agarra cualquier mango. eje: a lo largo de qué va
  empunar(punto, eje, brazo) { this.#agarrar(punto, eje.clone().normalize(), brazo); }

  // Con qué punta del multímetro se toca: 1 la roja, -1 la negra
  lado(s) { this.uso = { ...this.uso, boca: [0.078 * s, 0.083, 0.016] }; }

  // Un rollo de cinta que da la vuelta alrededor de un tubo, a "d" metros del centro
  rollo(punto, { n, u, w }, a, d) {
    const x = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)); const h = this.util;
    h.quaternion.copy(giroDe(x, n.clone().cross(x), n)); h.position.copy(punto).addScaledVector(x, d); this.#agarrar(h.position.clone().addScaledVector(x, 0.02), n.clone(), this.codo.clone().addScaledVector(x, 0.6));
  }

  // Plano en el que gira la llave: u hacia la derecha de la pantalla, w hacia arriba y n saliendo del tornillo
  marco(n) { const u = sobre(this.der, n, this.arriba); return { n, u, w: n.clone().cross(u) }; }

  // Llave puesta en un tornillo, con el mango hacia el ángulo "a"
  llave(punto, { n, u, w }, a) {
    const q = giroDe(u, w, n).multiply(this.uso.eje === 'z' ? vuelta('z', a + Math.PI / 2).multiply(vuelta('y', Math.PI)) : vuelta('z', a).multiply(vuelta('x', -Math.PI / 2)));
    this.#poner(q, punto, this.codo.clone().addScaledVector(n, 0.25));
  }

  // La mano abraza una tapa o un filtro y gira con él
  tapa(punto, { n, u, w }, a) {
    const eje = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)); const brazo = this.codo.clone().addScaledVector(n, 0.4);
    if (this.uso?.plana) { this.util.quaternion.copy(giroDe(eje, n, eje.clone().cross(n))); this.util.position.copy(punto).addScaledVector(n, 0.014); }
    this.#agarrar(punto.clone().addScaledVector(n, 0.028), eje, brazo);
  }

  // Herramienta con la punta sobre una superficie que mira hacia n
  apuntar(punto, n) {
    if (!this.util) { this.manos.apoyar(punto, this.arriba.clone().addScaledVector(this.atras, 0.6), this.codo); return; }
    const { eje, llega: [a, b, c] = [1, 0, 0], lejos = 0, plana } = this.uso;
    const d = n.clone().multiplyScalar(a).addScaledVector(this.codo, b).addScaledVector(this.atras, c).normalize(); // de la punta hacia el mango
    let x; let y; let z;
    if (eje === 'z') { z = d.clone().negate(); y = sobre(this.codo, d, this.arriba).negate(); x = y.clone().cross(z); } else { y = eje === 'y' ? d.clone().negate() : d.clone(); x = sobre(this.der, y, this.arriba); z = x.clone().cross(y); }
    this.#poner(giroDe(x, y, z), punto.clone().addScaledVector(d, lejos), this.codo);
    if (plana) this.manos.apoyar(punto.clone().addScaledVector(n, 0.016), n, sobre(this.codo, n, this.der).addScaledVector(n, 0.12), 0, 0.075);
  }

  // ---------- Tornillos ----------
  // Los tornillos que suelta esta herramienta
  sujetan(id, herramienta) { const banda = ['destornillador', 'alicate'].includes(herramienta); return tornillosDe(this.mundo, id).filter((t) => Boolean(t.abrazadera) === banda); }

  // Escoge los tornillos que mejor se ven, separados entre sí
  #aLaVista(lista, vista, cuantos) {
    const solidos = this.solidos(); const paso = Math.max(1, Math.floor(lista.length / 8));
    const r = lista.filter((_, i) => i % paso === 0).map((t) => ({ t, p: t.punto, ...this.desde(t.punto, t.normal, vista, CERCA, solidos) })).sort((a, b) => a.costo - b.costo);
    const elegidos = [r[0]];
    while (elegidos.length < Math.min(cuantos, r.length)) {
      const falta = r.filter((x) => !elegidos.includes(x)); const cerca = (x) => Math.min(0.3, ...elegidos.map((e) => e.p.distanceTo(x.p)));
      elegidos.push(falta.sort((a, b) => a.costo - cerca(a) - (b.costo - cerca(b)))[0]);
    }
    return elegidos;
  }

  // Afloja (hasta 1) o aprieta (hasta 0) los tornillos de una pieza. Dos los das tú y el resto los sigue el mecánico.
  async tornillos(id, herramienta, hasta, { cuantos = 2, vista = this.mundo.piezas[id].vista, lista = this.sujetan(id, herramienta) } = {}) {
    const faltan = lista.filter((t) => Math.abs(t.k - hasta) > 0.02); if (!faltan.length) return;
    const elegidos = this.#aLaVista(faltan, vista, cuantos); const cual = faltan[0].abrazadera ? 'la abrazadera' : id === 'rueda' || herramienta === 'llave-mixta' ? 'la tuerca' : 'el perno';
    for (const [i, { t, dir }] of elegidos.entries()) {
      const n = elegidos.length > 1 ? ` (${i + 1} de ${elegidos.length})` : '';
      if (herramienta === 'alicate') await this.#apretarBanda(t, dir, hasta, n); else await this.girarTornillo(t, dir, herramienta, hasta, `${hasta > t.k ? 'Afloja' : herramienta === 'torquimetro' ? 'Dale torque a' : 'Aprieta'} ${cual}${n}`.replace(' a el ', ' al '));
    }
    const resto = faltan.filter((t) => !elegidos.some((e) => e.t === t)); if (!resto.length) return;
    son.ratchet(1.2); const de = resto.map((t) => t.k);
    await animar(1.2, (k) => resto.forEach((t, i) => t.poner(de[i] + (hasta - de[i]) * k)), parejo);
  }

  async girarTornillo(t, dir, herramienta, hasta, titulo) {
    const de = t.k; const afloja = hasta > de; const suave = de > 0.02;
    this.acercar(t.punto, dir, LARGAS[herramienta]); this.tomar(herramienta, Math.min(1.1, Math.max(0.72, t.r / 0.0118)));
    const marco = this.marco(t.normal); let quieto = !afloja || suave;
    await this.g.hacer({
      tipo: 'girar', titulo, punto: () => t.punto, marco, sentido: afloja ? 1 : -1, vueltas: Math.abs(hasta - de) * VUELTAS,
      mango: (a) => (this.uso ? this.llave(t.punto, marco, a) : this.tapa(t.punto, marco, a)),
      cada: (k) => { if (!quieto && k > 0) { quieto = true; son.zafar(); } t.poner(de + (hasta - de) * k); }, // el primer jalón es el que lo suelta
    });
    if (!afloja && herramienta === 'torquimetro') son.torque();
  }

  // Las abrazaderas de resorte se abren apretando el alicate
  async #apretarBanda(t, dir, hasta, n) {
    this.acercar(t.punto, dir); this.tomar('alicate', 0.9); const de = t.k; const p = t.punto;
    await this.g.hacer({ tipo: 'sostener', titulo: `${hasta > de ? 'Abre' : 'Cierra'} la abrazadera${n}`, como: 'Aprieta el alicate: deja el clic oprimido', seg: 1.3, punto: () => p, oprime: (si) => { this.apuntar(p.clone().addScaledVector(this.codo, si ? 0 : 0.03), t.normal); if (si) son.roza(); }, cada: (k) => t.poner(de + (hasta - de) * k) });
    son.tic();
  }

  // ---------- Sacar y encajar ----------
  // Por dónde se agarra una pieza: uno o dos puntos de lo que se ve de ella
  #agarres({ malla, carga }) {
    const c = esfera(malla); const { radius } = malla.geometry.boundingSphere; const r = [];
    if (carga) for (const lado of [1, -1]) {
      let toco = null;
      for (let k = 0.95; k >= 0 && !toco; k -= 0.19) {
        const p = c.clone().addScaledVector(this.der, lado * radius * k).addScaledVector(this.arriba, -radius * 0.15 * k);
        this.rayo.set(this.ojo.position, p.sub(this.ojo.position).normalize()); toco = this.rayo.intersectObject(malla, false)[0];
      }
      if (toco) r.push({ lado, p: malla.worldToLocal(toco.point.clone()) });
    }
    return r.length ? r : [{ lado: 0, p: malla.worldToLocal(this.sitios(malla, 1)[0]) }];
  }

  // Puntos de una pieza que se ven bien, separados entre sí. primero: uno que tiene que estar; si no, el que queda más al centro.
  sitios(malla, cuantos, primero) {
    const { position } = malla.geometry.attributes; const solidos = this.solidos(); const bien = []; const w = innerWidth / 2; const h = innerHeight / 2; malla.updateWorldMatrix(true, false);
    const punto = (p) => { const q = p.clone().project(this.ojo); return { p, x: q.x * w, y: q.y * h, fuera: Math.abs(q.x) > 0.5 || q.y > 0.5 || q.y < -0.42 }; };
    for (let i = 1; i < 110 && bien.length < 30; i++) {
      const s = punto(new THREE.Vector3().fromBufferAttribute(position, Math.floor(((i * 0.618034) % 1) * position.count)).applyMatrix4(malla.matrixWorld)); if (s.fuera) continue;
      this.rayo.set(this.ojo.position, s.p.clone().sub(this.ojo.position).normalize()); this.rayo.far = s.p.distanceTo(this.ojo.position) - 0.012;
      if (!this.rayo.intersectObjects(solidos, false).length) bien.push(s);
    }
    this.rayo.far = Infinity;
    const r = [primero ? punto(primero) : bien.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0] || punto(esfera(malla))];
    while (r.length < cuantos) {
      const cerca = (s) => Math.min(...r.map((o) => Math.hypot(o.x - s.x, o.y - s.y))); const otro = bien.reduce((a, s) => (!a || cerca(s) > cerca(a) ? s : a), null);
      if (!otro || cerca(otro) < 64) break;
      r.push(otro);
    }
    return r.map((s) => s.p);
  }

  // Las manos siguen a la pieza que llevan
  #sujetar(malla, agarres) {
    malla.updateWorldMatrix(true, false);
    agarres.forEach(({ lado, p }) => {
      const brazo = lado ? this.der.clone().multiplyScalar(lado * 0.75).addScaledVector(this.arriba, -0.45).addScaledVector(this.atras, 0.6) : this.codo;
      this.manos.apoyar(malla.localToWorld(p.clone()), this.arriba.clone().addScaledVector(this.atras, 0.5).addScaledVector(this.der, lado * 0.5), brazo, lado < 0 ? 1 : 0, 0.004);
    });
  }

  // Saca una pieza jalándola, o la empuja hasta que encaja. r: su recorrido (mundo.recorrido).
  async pieza(id, r, { entra = false, titulo, duro, herramienta, vista } = {}) {
    const p = this.mundo.piezas[id]; if (p.giro) { await this.enroscar(id, r, entra, herramienta, titulo); return; }
    this.enfocar(id, vista); const conMano = !['extractor', 'instalador', 'centrador'].includes(herramienta);
    this.tomar(conMano ? null : herramienta, 1.2);
    const agarres = conMano && this.#agarres(p); const punto = () => centroDe(p);
    const n = r.delta.clone().normalize(); const llevarla = () => (conMano ? this.#sujetar(p.malla, agarres) : this.apuntar(punto(), n));
    llevarla();
    await this.jalar({ titulo: titulo || (entra ? 'Empuja hasta que encaje' : 'Jala hasta que salga'), punto, origen: punto(), recorrido: r.delta.clone().multiplyScalar(entra ? -1 : 1), entra, duro, cada: (k) => { r.sacar(entra ? 1 - k : k); llevarla(); } });
    if (entra) son.toc();
  }

  jalar(op) { return this.g.hacer({ tipo: 'jalar', ...op }); }

  // Pieza con rosca: gira toda, con la llave o con la mano
  async enroscar(id, r, entra, herramienta, titulo) {
    const { malla, vista } = this.mundo.piezas[id]; const g = malla.geometry; if (!g.boundingBox) g.computeBoundingBox();
    const cabeza = g.userData.pernos?.[0]; const c = cabeza ? V(cabeza.c) : g.boundingBox.getCenter(new THREE.Vector3()); const t = g.boundingBox.getSize(new THREE.Vector3()); const radio = cabeza ? cabeza.r : Math.min(t.x, t.y, t.z) / 2;
    const punto = () => malla.localToWorld(c.clone()); malla.updateWorldMatrix(true, false);
    const lejos = (LARGAS[herramienta] || CERCA) + radio; const { dir } = this.desde(punto(), r.n, vista, lejos, this.solidos().filter((m) => m !== malla));
    this.acercar(punto(), dir, lejos);
    this.tomar(herramienta, herramienta === 'llave-filtro' ? radio / 0.047 : Math.min(1.1, Math.max(0.8, radio / 0.0125)));
    const marco = this.marco(r.n); const rosca = herramienta && !['trapo'].includes(herramienta); const suelto = r.n.clone().multiplyScalar(cabeza ? 0 : t.dot(new THREE.Vector3(Math.abs(r.n.x), Math.abs(r.n.y), Math.abs(r.n.z))) * 0.5);
    let quieto = entra;
    await this.g.hacer({
      tipo: 'girar', titulo: titulo || (entra ? 'Enrosca hasta el fondo' : 'Gira hasta que salga'), punto, marco, sentido: entra ? -1 : 1, vueltas: 1,
      mango: (a) => (rosca ? this.llave(punto(), marco, a) : this.tapa(punto().add(suelto), marco, a)),
      cada: (k) => { if (!quieto && k > 0) { quieto = true; son.zafar(); } r.sacar(entra ? 1 - k : k); },
    });
    if (entra && herramienta === 'torquimetro') son.torque();
    if (!entra) this.#guardar();
  }

  // La caja de cambios va sobre el gato: se empuja o se jala entera
  async empujarCaja(titulo, cada, entra = false) {
    const { malla } = this.mundo.piezas.caja; this.acercar(esfera(malla), V(this.mundo.piezas.caja.vista), 1.5); this.tomar(null); const agarres = this.#agarres({ malla, carga: true }); const punto = () => esfera(malla);
    this.#sujetar(malla, agarres);
    await this.jalar({ titulo, punto, origen: punto(), recorrido: new THREE.Vector3(entra ? 0.42 : -0.42, 0, 0), entra, duro: entra ? 0 : 0.12, cada: (k) => { cada(k); this.#sujetar(malla, agarres); } });
    if (entra) son.toc();
  }

  // El gato de transmisión se sube con el pie
  pedal(gato, cada) {
    const punto = () => gato.localToWorld(new THREE.Vector3(0.36, 0.22, 0)); this.acercar(gato.localToWorld(new THREE.Vector3(0, 0.75, 0)), new THREE.Vector3(0.6, 0.12, 1), 2.4); this.tomar(null);
    return this.g.hacer({ tipo: 'bombear', titulo: 'Bombea el pedal del gato para subir la caja', veces: 5, punto, palanca: (k) => { gato.rotation.z = -0.012 * k; }, cada });
  }

  // ---------- Terminar ----------
  // Acabó el paso: la herramienta vuelve al cinturón y se ve otra vez el mecánico.
  terminar() {
    const { j } = this; const p = this.mundo.piezas[j.foco]; this.#guardar(); this.estorba = {}; if (this.vertido.quitar()) j.cinturon.enMano();
    if (this.cerca && p && p.malla.parent === p.padre) j.enfocar(j.foco, j.mirada); // la cámara vuelve a la pieza completa
    this.cerca = false; this.mugre.quitar(); this.j.ui.gestos.fin();
  }
}
