// Lo que tienes al alcance de la mano. Se toma o se usa con un toque de E, pero primero hay que acercarse.
import * as THREE from 'three';
import { animar } from '../nucleo/animacion.js';
import { son } from '../nucleo/sonido.js';
import piezas from '../datos/piezas.json';
import herramientas from '../datos/herramientas.json';
import repuestos from '../datos/repuestos.json';

const BRAZO = 0.62;   // hasta dónde alcanza, desde el sitio donde se para uno a tomar cada cosa (metros)
const CERCA = 0.95;   // y a esta distancia de la cosa misma se toma, llegues por el lado que llegues
const AYUDA = 0.35;   // un poco más de alcance para lo que señala la guía
const TOQUE = 240;    // ms: si sueltas E antes, es un toque; si la sostienes, gira la vista
const LEJOS = 'Camina hasta la luz amarilla con W A S D, o haz clic en el piso. Cuando estés cerca, tómalo con E.';
const lugar = new THREE.Vector3();
const seLleva = (o) => ['herramienta', 'repuesto'].includes(o.userData.clase); // va al cinturón. Se mira la clase: el termostato viejo y el nuevo se llaman igual

export class Alcance {
  constructor(juego) {
    this.j = juego;
    this.cosa = null;    // { obj, texto }: lo que se usaría con E en este momento
    this.marcada = null; // lo que escogiste con un clic estando lejos
    this.oprimida = 0;
  }

  // ¿Es algo suelto que se agarra? Lo que está montado en el carro no cuenta.
  suelto(o) {
    if (!o) return false; if (seLleva(o)) return true; const { clase, id } = o.userData;
    const p = this.j.mundo.piezas[id]; if (!p || o !== p.malla || ['elevador', 'tablero'].includes(id)) return false;
    return clase === 'equipo' || (p.padre !== this.j.mundo.escena && p.malla.parent !== p.padre);
  }

  // Metros que faltan para alcanzarlo (0 o menos: ya llegas)
  falta(o) {
    const { pos } = this.j.personaje; const [x, z] = this.j.parada(o);
    o.getWorldPosition(lugar);
    return Math.min(Math.hypot(x - pos.x, z - pos.z) - BRAZO, Math.hypot(lugar.x - pos.x, lugar.z - pos.z) - CERCA) - (o === this.j.objetivo ? AYUDA : 0);
  }

  llega(o) { return this.falta(o) <= 0; }

  // Qué dice la señal de la tecla E
  #texto(o) {
    const { clase, id } = o.userData; const p = this.j.partida;
    if (clase === 'cliente') return `Hablar con ${p.trabajo.cliente.nombre}`;
    if (id === 'elevador') return this.j.mundo.elevador.arriba ? 'Bajar la camioneta' : 'Subir la camioneta';
    if (herramientas[id]?.vestir) return `Ponerse: ${herramientas[id].nombre}`;
    if (seLleva(o)) return `Tomar: ${(herramientas[id] || repuestos[id]).nombre}`;
    return piezas[id].nombre;
  }

  // Todo lo que se podría usar desde aquí
  #candidatos() {
    const { mundo, cinturon, partida, objetivo } = this.j; const lista = [];
    if (partida.fase === 'cliente') return [mundo.cliente];
    for (const [id, m] of Object.entries(mundo.herramientas)) if (m.visible && !cinturon.tiene(id)) lista.push(m);
    if (!mundo.enVia) lista.push(mundo.piezas.elevador.malla);
    if (mundo.cliente.visible) lista.push(mundo.cliente);
    if (objetivo?.userData.clase === 'equipo' || this.suelto(objetivo)) lista.push(objetivo); // la bandeja, el gato o una pieza de la mesa
    return lista;
  }

  // Se llama en cada cuadro: escoge lo más cercano. Manda lo que apuntas con el ratón y después lo que señala la guía.
  actualizar(apuntado) {
    const { j } = this; const { personaje: { pos, dir } } = j;
    if (this.oprimida && performance.now() - this.oprimida > TOQUE) { this.oprimida = 0; j.flechas.add('KeyE'); }
    const puede = j.partida && !j.ocupado && !j.manejo.activo && !j.circuito && !j.ui.modalAbierto() && j.camara.modo === 'seguir';
    let mejor = null; let menos = Infinity;
    if (puede) for (const o of this.#candidatos()) {
      if (this.falta(o) > 0) continue;
      o.getWorldPosition(lugar);
      const d = Math.hypot(lugar.x - pos.x - Math.sin(dir) * 0.5, lugar.z - pos.z - Math.cos(dir) * 0.5) - (o === apuntado ? 9 : o === j.objetivo ? 4 : 0) + (o === j.mundo.cliente ? 0.6 : 0);
      if (d < menos) { menos = d; mejor = o; }
    }
    if (mejor !== this.cosa?.obj) this.cosa = mejor && { obj: mejor, texto: this.#texto(mejor) };
    else if (mejor) this.cosa.texto = this.#texto(mejor);
  }

  // ---------- Tecla E ----------
  oprimir() { if (this.cosa) this.oprimida = performance.now(); else this.j.flechas.add('KeyE'); }

  soltar() { this.j.flechas.delete('KeyE'); if (this.oprimida) { this.oprimida = 0; this.usar(); } }

  usar(o = this.cosa?.obj) {
    if (!o || this.j.ocupado) return;
    if (seLleva(o)) this.tomar(o); else this.j.tocar(o);
  }

  // Lo escogiste desde lejos: queda señalado para que camines hasta allá.
  marcar(o) { this.marcada = o; this.j.refrescar(); this.j.ui.insistir(); }

  // ¿Sigue ahí lo que marcaste?
  get pendiente() { const o = this.marcada; if (o && (!o.visible || (seLleva(o) && this.j.cinturon.tiene(o.userData.id)) || !this.suelto(o))) this.marcada = null; return this.marcada; }

  consejo(o) { return this.suelto(o) && !this.llega(o) ? LEJOS : null; }

  // Estira el brazo, agarra el objeto y lo guarda en el cinturón
  async tomar(o) {
    const { j } = this; const { personaje, turno } = j; const de = o.position.clone(); const giro = o.quaternion.clone(); const mano = new THREE.Vector3();
    j.ocupado = true; this.marcada = null; j.ui.tarjeta(null); j.mundo.resaltar(null); personaje.mirarA(de.x, de.z); personaje.pose = 'frente';
    await animar(0.55, () => {}); if (turno !== j.turno) return;
    son.tomar(); const m = o.scale.x;
    await animar(0.6, (k) => { personaje.mano.getWorldPosition(mano); o.position.lerpVectors(de, mano, k); o.position.y += Math.sin(k * Math.PI) * 0.06; o.scale.setScalar(m * (1 - 0.25 * k)); });
    if (turno !== j.turno) return;
    o.position.copy(de); o.quaternion.copy(giro); o.scale.setScalar(m);
    personaje.pose = 'quieto'; j.ocupado = false; j.guardar(o.userData.id);
  }
}
