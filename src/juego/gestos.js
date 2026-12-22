// Movimientos que haces tú: lo que arrastras con el ratón o el dedo, o las teclas, se vuelve avance de 0 a 1.
// Aquí no se sabe de piezas. Quien lo pide (manos.js) dice dónde queda y qué se mueve con cada avance.
import * as THREE from 'three';
import { animar } from '../nucleo/animacion.js';
import { datos } from '../nucleo/guardado.js';
import { TIPOS } from './tiposDeGesto.js';

const TECLAS = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', Space: 'espacio' };
const CALMA = 4; // segundos sin avanzar antes de insistir con la ayuda
const v = new THREE.Vector3();
const parejo = (t) => t;

export class Gestos {
  constructor(juego) {
    this.j = juego; this.ui = juego.ui.gestos; this.camara = juego.camara.cam;
    this.op = null; this.k = 0;
    this.x = innerWidth / 2; this.y = innerHeight / 2; this.abajo = false; this.id = null; this.seMovio = false; // ratón o dedo
    this.teclas = new Set(); this.comio = false; this.lugares = [];
    this.robot = false; // las pruebas mueven un ratón de mentiras
    this.lanza = new THREE.Raycaster(); this.ndc = new THREE.Vector2();
    // Con un movimiento en curso el botón izquierdo trabaja; el derecho sigue girando la vista.
    juego.camara.cede = (e) => Boolean(this.op) && e.button === 0 && !juego.ui.modalAbierto();
    const el = juego.lienzo;
    el.addEventListener('pointerdown', (e) => this.#oprimir(e));
    el.addEventListener('pointermove', (e) => this.#mover(e));
    for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, (e) => { if (e.pointerId === this.id) this.soltar(); });
  }

  // ¿Lo hace el jugador? Si no, corre solo: por el ajuste, o porque juega el piloto de pruebas.
  get aMano() { return this.robot || (datos.ajustes.manos && !this.j.manejo.piloto); }

  // op: { tipo, titulo, punto, cada(k), … } — lo que lleva cada tipo está en tiposDeGesto.js
  hacer(op) {
    if (!this.aMano) return this.#solo(op, 0);
    return new Promise((listo) => {
      Object.assign(this, { op, listo, k: 0, quieto: 0, avisos: 0, paso: 0 });
      this.#ubicar(); TIPOS[op.tipo].empezar(this); this.ui.abrir(op);
    });
  }

  // El mismo movimiento, hecho por el mecánico desde el avance k0.
  async #solo(op, k0) {
    const t = TIPOS[op.tipo]; this.eco = 0; op.oprime?.(true);
    if (t.automatico) await t.automatico(op, animar, Math.round(k0 * (op.puntos?.length || 0))); else await animar((op.seg || t.seg) * (1 - 0.6 * k0), (k) => t.solo(op, k0 + (1 - k0) * k, this), parejo);
    op.oprime?.(false);
  }

  // Tecla N: que lo termine el mecánico.
  async ceder() { const { op, listo, k } = this; this.#cerrar(); await this.#solo(op, k); listo(); }

  // Se acaba porque escogiste otra cosa (un botón), sin haber llegado a ninguna meta.
  parar() { const { listo } = this; if (!listo) return; this.#cerrar(); this.soltar(); this.teclas.clear(); listo(); }

  #cerrar() { this.op?.oprime?.(false); this.op = null; this.listo = null; this.ui.cerrar(); }

  // Salió del trabajo: el movimiento se olvida y quien lo esperaba no sigue.
  cancelar() { this.#cerrar(); this.teclas.clear(); this.soltar(); }

  soltar() { this.abajo = false; this.id = null; }

  // ---------- Lo que usan los tipos ----------
  punto() { return this.lugarDe(this.op); }

  lugarDe(o) { const p = o.en || o.punto; return typeof p === 'function' ? p() : p; }

  pantalla(p) { v.copy(p).project(this.camara); return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight, frente: v.z < 1 }; }

  rayo(x, y) { this.lanza.setFromCamera(this.ndc.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), this.camara); return this.lanza; }

  // Pone el avance y, si llegó a la meta, termina.
  avanzar(k, meta = 0.999) {
    const { op } = this; if (!op) return;
    if (Math.abs(k - this.k) > 1e-4) { if (k > this.k) { this.quieto = 0; this.ui.avisar(null); } this.k = Math.min(1, k); op.cada?.(this.k); }
    if (k < meta) return;
    const { listo } = this; op.cada?.(1); this.#cerrar(); listo();
  }

  // Suena cada tanto recorrido
  sonar(n, cada, fn) { this.paso += n; if (this.paso > cada) { this.paso = 0; fn(); } }

  avisar(texto) { this.ui.avisar(texto); this.latir(); }

  latir() { if (++this.avisos > 2) this.ui.ayudar(); this.ui.latir(); }

  // ---------- Ratón, dedo y teclas ----------
  #oprimir(e) {
    this.seMovio = true; if (!this.op || e.button !== 0 || this.j.ui.modalAbierto()) { this.comio = false; return; }
    if (this.abajo) return;
    this.id = e.pointerId; this.abajo = true; this.comio = true; this.x = e.clientX; this.y = e.clientY;
    try { this.j.lienzo.setPointerCapture(this.id); } catch { /* puntero de mentiras de las pruebas */ }
    this.camara.updateMatrixWorld(); this.#ubicar(); TIPOS[this.op.tipo].oprimir?.(this);
  }

  #mover(e) {
    if (this.abajo && e.pointerId !== this.id) return;
    const dx = e.clientX - this.x; const dy = e.clientY - this.y; this.x = e.clientX; this.y = e.clientY; this.seMovio = true;
    if (!this.op || this.j.ui.modalAbierto()) return;
    if (this.op.tipo === 'buscar') this.mira = null;
    if (this.abajo) TIPOS[this.op.tipo].arrastrar?.(this, dx, dy);
  }

  // Devuelve true si la tecla era del movimiento.
  tecla(e, baja) {
    const t = TECLAS[e.code];
    if (!baja) { this.teclas.delete(t); return false; }
    if (!this.op || (!t && e.code !== 'KeyN')) return false;
    e.preventDefault(); if (e.repeat) return true;
    if (!t) { this.ceder(); return true; }
    this.teclas.add(t); TIPOS[this.op.tipo].tecla?.(this, t);
    return true;
  }

  // El clic que quedó de un movimiento no debe tocar nada más.
  tragarClic() { const si = this.comio; this.comio = false; return si; }

  // ---------- Cada cuadro ----------
  #ubicar() {
    const { op } = this; if (op.puntos) this.lugares = op.puntos.map((p) => this.pantalla(this.lugarDe(p)));
    if (!op.punto) return;
    const p = this.punto(); const c = this.pantalla(p); this.cx = c.x; this.cy = c.y;
    if (op.marco) this.visto = v.copy(this.camara.position).sub(p).dot(op.marco.n) < 0 ? -1 : 1; // -1: se ve por detrás
  }

  actualizar(dt) {
    const { op } = this; if (!op) return;
    if (this.j.ui.modalAbierto()) { this.ui.ver(false); return; }
    const t = TIPOS[op.tipo];
    this.camara.updateMatrixWorld(); this.#ubicar(); t.cuadro(this, dt);
    if (this.op !== op) return; // se acabó en este cuadro
    this.quieto += dt; if (this.quieto > CALMA) { this.quieto = CALMA - 2.4; this.latir(); }
    this.ui.ver(true); this.ui.pintar(this, t.guia(this));
  }
}
