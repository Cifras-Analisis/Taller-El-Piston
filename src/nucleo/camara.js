// Cámara orbital con dos modos: seguir al personaje o enfocar una pieza.
// Y un tercero, 'cabina', pegado a la camioneta: ojos del conductor o vistas de afuera.
import * as THREE from 'three';
import { LIMITES } from '../mundo/medidas.js';
import { OJOS } from '../mundo/cabina.js';

// Vistas de la camioneta: dónde va la cámara y a dónde mira (metros desde el centro del carro)
const VISTAS = {
  adentro: { pos: OJOS, mira: [6, 0.6, -0.36], fov: 66 },
  atras: { pos: [-7.2, 2.75, 0.7], mira: [4, 0.25, 0], fov: 54 },
  escape: { pos: [-5.1, 1.35, 2.5], mira: [-1.5, 0.75, 0.2], fov: 48 },
  frente: { pos: [5.0, 1.95, 2.0], mira: [1.4, 1.0, 0], fov: 46 },
  grua: { pos: [6.8, 2.7, 5.4], mira: [-0.4, 1.25, 0], fov: 48 },
};
const NORMAL = 50;
const PELLIZCO = 0.018; // cuánto acerca abrir los dedos en el panel táctil: 0.01 sería lo mismo que se abren, así rinde casi el doble
const PASADA = 350;     // ms que se recuerda que venían dos dedos: el impulso del final a veces parece una rueda de ratón
const { clamp } = THREE.MathUtils;

export class Camara {
  constructor(lienzo) {
    this.cam = new THREE.PerspectiveCamera(NORMAL, 1, 0.05, 700);
    this.objetivo = new THREE.Vector3(1, 1, 0);
    this.meta = this.objetivo.clone();
    this.theta = 0.8; this.phi = 1.15; this.radio = 5;
    this.mTheta = 0.8; this.mPhi = 1.15; this.mRadio = 5;
    this.modo = 'menu';
    this.sigue = null; // objeto que la cámara persigue
    this.arrastro = false;
    this.limites = LIMITES; // hasta dónde puede ir la cámara
    this.gx = 0; this.gy = 0; this.tiembla = 0; this.lupa = 1;
    this.tapa = 0; this.abajo = 0; this.libre = [0, 0]; this.corrida = [0, 0];
    this.#eventos(lienzo);
  }

  #eventos(el) {
    let id = null; let x = 0; let y = 0; let total = 0;
    el.addEventListener('pointerdown', (e) => {
      if (id !== null || this.cede?.(e)) return; // cede: hay un movimiento de la mano en curso
      id = e.pointerId; x = e.clientX; y = e.clientY; total = 0; this.arrastro = false;
      el.setPointerCapture(id);
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id || this.modo === 'menu') return;
      const dx = e.clientX - x; const dy = e.clientY - y;
      total += Math.abs(dx) + Math.abs(dy);
      if (total > 6) this.arrastro = true;
      if (!this.arrastro) return;
      x = e.clientX; y = e.clientY;
      this.#correrVista(dx, dy);
    });
    const soltar = (e) => { if (e.pointerId === id) { id = null; setTimeout(() => { if (id === null) this.arrastro = false; }); } }; // el clic que viene justo después todavía cuenta como arrastre
    el.addEventListener('pointerup', soltar);
    el.addEventListener('pointercancel', soltar);
    el.addEventListener('wheel', (e) => this.#rueda(e), { passive: false });
    // Un pellizco encima de una tarjeta también acerca la vista, en vez de agrandar toda la página
    addEventListener('wheel', (e) => { if (e.ctrlKey && e.target !== el) this.#rueda(e); }, { passive: false });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // Panel táctil: dos dedos giran la vista; abrirlos o cerrarlos acerca o aleja. Con ratón, la rueda acerca.
  #rueda(e) {
    e.preventDefault(); if (this.modo === 'menu') return;
    const u = e.deltaMode === 1 ? 33 : 1; const dx = e.deltaX * u; const dy = e.deltaY * u;
    if (e.ctrlKey) { this.acercar(Math.exp(clamp(dy, -30, 30) * PELLIZCO)); return; } // así avisa el navegador que es un pellizco
    if (this.#sonDedos(e, dx, dy)) { const lado = Math.abs(dx) > Math.abs(dy) * 1.6; this.#correrVista(-dx * 0.8, lado ? 0 : -dy * 0.7); return; } // de lado gira derecho, sin subir ni bajar
    this.acercar(Math.exp(clamp(dy, -240, 240) * 0.0016));
  }

  // La rueda de un ratón salta de 120 en 120 y no se mueve de lado. Los dedos resbalan de a poquitos.
  #sonDedos(e, dx, dy) {
    if (dx || !e.wheelDeltaY || e.wheelDeltaY % 120 || Math.abs(dy) < 40) this.dedos = e.timeStamp;
    return e.timeStamp - (this.dedos ?? -1e9) < PASADA;
  }

  // f < 1 acerca, f > 1 aleja
  acercar(f) {
    if (this.modo === 'cabina') { this.lupa = clamp(this.lupa * Math.sqrt(f), 0.5, 1.12); return; } // sentado no te mueves: miras con más detalle
    const [a, b] = this.modo === 'enfoque' ? [this.tapa ? 0.22 : 0.4, this.maximo || 3.2] : [1.7, 7.5]; // en los circuitos se puede mirar más de cerca
    this.mRadio = clamp(this.mRadio * f, a, b);
  }

  // Corre la vista como si la empujaras con la mano (en pixeles)
  #correrVista(dx, dy) {
    if (this.modo === 'cabina') { this.#cabeza(dx * 0.0045, dy * 0.0035); return; }
    this.mTheta -= dx * 0.006; this.mPhi = clamp(this.mPhi - dy * 0.005, 0.25, 2.55);
  }

  #cabeza(x, y) { this.quieta = 0; this.gx = clamp(this.gx + x, -2.2, 2.2); this.gy = clamp(this.gy + y, -0.7, 0.5); }

  // Voltea la vista con el teclado. x: 1 mira a la derecha, y: 1 mira hacia arriba. dt: segundos oprimida.
  voltear(x, y, dt) {
    if (this.modo === 'menu' || (!x && !y)) return;
    if (this.modo === 'cabina') { this.#cabeza(-x * dt * 1.7, y * dt * 1.1); return; }
    this.mTheta -= x * dt * 2; this.mPhi = clamp(this.mPhi + y * dt * 1.3, 0.25, 2.55);
  }

  medida(ancho, alto) { this.ancho = ancho; this.alto = alto; this.cam.aspect = ancho / alto; this.#correr(); }

  // Corre la imagen (en pixeles) para que lo que miras quede en la parte libre de la pantalla.
  #correr() {
    const x = Math.round(this.corrida[0]); const y = Math.round(this.corrida[1]);
    if (x || y) this.cam.setViewOffset(this.ancho, this.alto, -x, -y, this.ancho, this.alto);
    else this.cam.clearViewOffset();
    this.cam.updateProjectionMatrix();
  }

  #centrar(k) {
    const [x, y] = this.tapa ? this.ancho > 760 ? [this.tapa / 2, 0] : [0, -this.alto * this.abajo / 2] : this.libre; const c = this.corrida;
    if (Math.abs(x - c[0]) + Math.abs(y - c[1]) < 0.5) return;
    c[0] += (x - c[0]) * k; c[1] += (y - c[1]) * k; this.#correr();
  }

  // Panel ancho a la izquierda (menú y circuitos). abajo: qué parte del alto tapa en una ventana angosta, donde va por debajo
  panel(px, abajo = 0) { this.tapa = px; this.abajo = abajo; this.libre = [0, 0]; }

  despejar(x, y) { this.libre = [x, y]; } // cuánto correr la pieza para que no la tapen las tarjetas

  // Se sube a la camioneta. base: el objeto que lleva la cámara encima.
  cabina(base, cual) { this.modo = 'cabina'; this.base = base; this.sigue = null; this.vista(cual); this.panel(0); }

  get adentro() { return this.modo === 'cabina' && this.cual === 'adentro' && this.k > 0.4; } // ojos del conductor

  vista(cual) {
    if (this.cual === cual && this.k < 1) return;
    this.cual = cual; this.gx = 0; this.gy = 0; this.k = 0; this.lupa = 1;
    this.desde = { p: this.cam.position.clone(), q: this.cam.quaternion.clone(), fov: this.cam.fov, base: this.base.position.clone() };
  }

  // Vuelve a la cámara normal sin saltos: arranca desde donde quedó la cabina.
  #salir() {
    if (this.modo !== 'cabina') return;
    const d = new THREE.Vector3(0, 0, -1).applyQuaternion(this.cam.quaternion);
    this.objetivo.copy(this.cam.position).addScaledVector(d, 1.6);
    const s = new THREE.Spherical().setFromVector3(d.negate());
    this.theta = this.mTheta = s.theta; this.phi = this.mPhi = s.phi; this.radio = this.mRadio = 1.6;
  }

  #enCabina(dt) {
    const v = VISTAS[this.cual]; const b = this.base; b.updateWorldMatrix(true, false);
    this.k = Math.min(1, this.k + dt / 0.75); this.quieta = (this.quieta || 0) + dt;
    if (this.quieta > 1.2) { const f = Math.exp(-dt * 2.2); this.gx *= f; this.gy *= f; } // la cabeza vuelve al frente
    const p = b.localToWorld(new THREE.Vector3(...v.pos)); const m = b.localToWorld(new THREE.Vector3(...v.mira));
    this.reloj = (this.reloj || 0) + dt;
    p.y += Math.sin(this.reloj * 61) * this.tiembla; p.z += Math.sin(this.reloj * 47) * this.tiembla;
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(p, m, new THREE.Vector3(0, 1, 0)));
    q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(this.gy, this.gx, 0, 'YXZ')));
    const s = this.k * this.k * (3 - 2 * this.k); const d = this.desde;
    this.cam.position.copy(d.p).add(b.position).sub(d.base).lerp(p, s);
    this.cam.quaternion.copy(d.q).slerp(q, s);
    this.aumento = (this.aumento || 1) + (this.lupa - (this.aumento || 1)) * (1 - Math.exp(-dt * 8));
    this.#lente(d.fov + (v.fov * this.aumento - d.fov) * s);
    this.objetivo.copy(m);
  }

  #lente(fov) { if (Math.abs(this.cam.fov - fov) > 0.05) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); } }

  menu() { this.#salir(); this.modo = 'menu'; this.sigue = null; this.meta.set(0.7, 0.95, 0); this.mPhi = 1.25; this.mRadio = 5.4; }

  seguir(obj) {
    this.#salir();
    if (this.modo !== 'seguir') { this.mRadio = 4.4; this.mPhi = 1.24; }
    this.modo = 'seguir'; this.sigue = obj;
  }

  // Llega de una vez a donde debe estar (al cambiar de lugar con la pantalla oscura).
  saltar() {
    if (this.sigue) { this.sigue.getWorldPosition(this.meta); if (this.modo === 'seguir') this.meta.y += 1.25; }
    this.objetivo.copy(this.meta); this.theta = this.mTheta; this.phi = this.mPhi; this.radio = this.mRadio; this.#lente(NORMAL);
  }

  // dir: desde dónde se mira (vector desde la pieza hacia la cámara)
  enfocar(obj, dir, radio = 1.2) {
    this.#salir();
    this.modo = 'enfoque'; this.sigue = obj;
    const s = new THREE.Spherical().setFromVector3(new THREE.Vector3(...dir));
    // Toma el camino corto para no dar la vuelta completa.
    let d = (s.theta - this.mTheta) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    this.mTheta += d; this.mPhi = s.phi; this.mRadio = radio * (this.abajo && this.ancho <= 760 ? 1.75 : 1); // en una ventana angosta el motor solo tiene la mitad de arriba
  }

  actualizar(dt) {
    this.#centrar(1 - Math.exp(-dt * (this.modo === 'menu' ? 2.5 : 7)));
    if (this.modo === 'cabina') { this.#enCabina(dt); return; }
    if (this.cam.fov !== NORMAL) this.#lente(Math.abs(this.cam.fov - NORMAL) < 0.2 ? NORMAL : this.cam.fov + (NORMAL - this.cam.fov) * (1 - Math.exp(-dt * 6)));
    if (this.modo === 'menu') { this.reloj = (this.reloj || 0) + dt; this.mTheta = 0.85 + Math.sin(this.reloj * 0.13) * 0.5; }
    if (this.sigue) {
      this.sigue.getWorldPosition(this.meta);
      if (this.modo === 'seguir') this.meta.y += 1.25;
    }
    const k = 1 - Math.exp(-dt * (this.modo === 'menu' ? 2.5 : 7));
    this.objetivo.lerp(this.meta, k);
    this.theta += (this.mTheta - this.theta) * k;
    this.phi += (this.mPhi - this.phi) * k;
    this.radio += (this.mRadio - this.radio) * k;
    this.#poner(this.cam, this.objetivo, this.radio, this.phi, this.theta);
  }

  // Dónde quedará la cámara cuando termine de acomodarse: deja "cam" en ese punto para calcular qué se va a ver.
  destino(cam) {
    if (this.sigue) { this.sigue.getWorldPosition(this.meta); if (this.modo === 'seguir') this.meta.y += 1.25; }
    cam.fov = NORMAL; cam.aspect = this.cam.aspect; cam.updateProjectionMatrix();
    this.#poner(cam, this.meta, this.mRadio, this.mPhi, this.mTheta); cam.updateMatrixWorld();
  }

  // Si se saldría del taller, se acerca por la misma línea: así no cambia la inclinación.
  #poner(cam, o, radio, phi, theta) {
    const p = cam.position.setFromSphericalCoords(radio, phi, theta).add(o); const L = this.limites;
    let f = 1;
    const tope = (v, c, min, max) => { if (v > max) f = Math.min(f, (max - c) / (v - c)); else if (v < min) f = Math.min(f, (min - c) / (v - c)); };
    tope(p.x, o.x, 0.25 - L.x, L.x - 0.25);
    tope(p.z, o.z, 0.25 - L.z, L.z - 0.25);
    tope(p.y, o.y, 0.12, L.alto - 0.45);
    f = Math.max(0.35, f);
    p.set(o.x + (p.x - o.x) * f, THREE.MathUtils.clamp(o.y + (p.y - o.y) * f, 0.12, L.alto - 0.45), o.z + (p.z - o.z) * f);
    cam.lookAt(o);
  }
}
