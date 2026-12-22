// Circuito animado sobre el motor de vidrio. Tocas un número (o su nombre en la lista) y la cámara se acerca
// a esa parte: qué es, cómo funciona y qué pasa si falla. El motor se puede ver con un poco de color.
// Arriba a la izquierda siempre está el botón para volver de donde viniste: el menú o el trabajo.
import * as THREE from 'three';
import { h, iconos, vaciar } from './dom.js';
import { seguir } from './continuar.js';
import { parrafo } from './lectura.js';
import { miniatura } from './fotos.js';
import { son } from '../nucleo/sonido.js';
import { datos, guardar } from '../nucleo/guardado.js';
import { FAMILIAS } from '../mundo/colores.js';
import piezas from '../datos/piezas.json';

export class Circuito {
  constructor(raiz) {
    this.numeros = h('div.numeros', { hidden: true });
    this.panel = h('section.circuito', { hidden: true });
    this.vuelta = h('div.vuelta', { hidden: true });
    raiz.append(this.numeros, this.panel, this.vuelta);
    this.v = new THREE.Vector3();
    addEventListener('keydown', (e) => { if (e.code === 'Escape' && !this.panel.hidden && !this.juego.ui.modalAbierto()) this.salir(); });
  }

  // Devuelve una promesa que se cumple cuando cierras el circuito
  abrir(id, s, juego) {
    this.id = id; this.s = s; this.juego = juego; this.grupo = juego.mundo.motor;
    this.puntos = s.etapas.map((e, i) => h('button', { type: 'button', title: e.nombre, 'aria-label': `${e.n}: ${e.nombre}. Verlo de cerca`, onclick: () => { son.clic(); this.ver(i); }, onpointerenter: () => this.marcar(i), onpointerleave: () => this.marcar(-1) }, String(e.n)));
    vaciar(this.numeros, this.puntos);
    vaciar(this.vuelta, h('button.secundario', { type: 'button', onclick: () => this.salir() }, h('i', { html: iconos.volver }), juego.partida ? 'Volver al trabajo' : 'Volver al menú', h('kbd', {}, 'Esc')));
    this.numeros.hidden = this.panel.hidden = this.vuelta.hidden = false;
    return new Promise((listo) => { this.listo = listo; this.ver(-1); });
  }

  // i: qué parte se mira de cerca. -1: todo el circuito
  ver(i) {
    this.i = i; this.juego.verEtapa(this.id, i); this.marcar(-1);
    vaciar(this.panel, i < 0 ? this.#lista() : this.#detalle(i)); this.panel.scrollTop = 0; this.panel.classList.toggle('cerca', i >= 0);
  }

  #lista() {
    const { s } = this; const ir = (i) => { son.clic(); this.ver(i); };
    return [h('h2', {}, s.nombre), s.intro && h('p', {}, s.intro),
      h('p.toca', {}, 'Toca un número, en el motor o en la lista, para verlo de cerca y saber cómo funciona.'),
      h('ol', {}, s.etapas.map((e, i) => h('li', { onpointerenter: () => this.marcar(i), onpointerleave: () => this.marcar(-1) }, h('button', { type: 'button', onclick: () => ir(i) }, h('b', {}, String(e.n)), h('span', {}, h('strong', {}, `${e.nombre}. `), e.texto))))),
      s.leyenda.length > 0 && h('p.leyenda', {}, s.leyenda.map((l) => h('span', {}, h('i', { style: `background:${l.color}` }), l.texto))),
      this.#color(), h('p.tenue', {}, s.nota),
      h('div.acciones', {}, this.juego.partida ? seguir('Continuar', () => this.salir(true)) : seguir('Ver parte por parte', () => this.ver(0)))];
  }

  #detalle(i) {
    const { s } = this; const e = s.etapas[i]; const ultimo = i === s.etapas.length - 1;
    const ir = (k, texto, clase) => h(`button.${clase}`, { type: 'button', onclick: () => { son.clic(); this.ver(k); } }, texto);
    return [h('p.sobre', {}, `${s.nombre} · ${e.n} de ${s.etapas.length}`), h('h2', {}, e.nombre), h('div.quees.fluye', {}, miniatura(this.dialogos, e.fotos || piezas[e.pieza]?.fotos), h('p.enCorto', {}, e.texto), parrafo('Cómo funciona', e.explica)), parrafo('Si falla', e.falla),
      this.#color(),
      h('div.acciones', {}, !ultimo && ir(-1, 'Ver todo', 'secundario'), i > 0 && ir(i - 1, 'Anterior', 'secundario'), seguir(ultimo ? 'Ver todo el circuito' : 'Siguiente', () => this.ver(ultimo ? -1 : i + 1)))];
  }

  // Botón que le da un poco de color al motor. Se recuerda para la próxima.
  #color() {
    const si = datos.ajustes.color; const cambiar = () => { son.clic(); datos.ajustes.color = !si; guardar(); this.juego.verCircuito(this.id, this.i); this.colores.replaceWith(this.#color()); };
    const { piezas } = this.juego.mundo; const hay = Object.values(FAMILIAS).filter((f) => !f.piezas.length || f.piezas.some((p) => piezas[p]));
    return this.colores = h('div.colores', {}, h('button.secundario', { type: 'button', 'aria-pressed': String(si), onclick: cambiar }, h('i', { 'aria-hidden': true }), si ? 'Quitar el color al motor' : 'Dar color al motor'),
      si && h('p.leyenda', {}, hay.map((f) => h('span', {}, h('i', { style: `background:${f.color}` }), f.nombre))));
  }

  marcar(i) { const k = i < 0 ? this.i : i; this.puntos.forEach((p, n) => { p.classList.toggle('activo', n === k); p.classList.toggle('lejos', this.i >= 0 && n !== k); p.classList.toggle('mira', n === this.i); }); }

  cerrar() { this.numeros.hidden = this.panel.hidden = this.vuelta.hidden = true; }

  // Vuelve al menú, o al trabajo si el circuito salió en medio de uno. callado: el botón que lo llamó ya sonó
  salir(callado) { if (!callado) son.clic(); this.cerrar(); this.listo(); }

  actualizar(cam) {
    if (this.numeros.hidden) return;
    const donde = this.s.etapas.map((e) => { this.grupo.localToWorld(this.v.set(...e.pos)).project(cam); return [((this.v.x + 1) / 2) * innerWidth, ((1 - this.v.y) / 2) * innerHeight]; });
    const mira = donde[this.i];
    donde.forEach(([x, y], i) => { // de cerca, el número se para encima con una rayita y los que estorban se quitan
      const es = i === this.i; const tapa = mira && !es && Math.hypot(x - mira[0], y - mira[1] + 40) < 62;
      this.puntos[i].style.transform = `translate(${x}px, ${y}px) translate(-50%, ${es ? 'calc(-100% - 40px)' : '-50%'})`; this.puntos[i].style.visibility = tapa ? 'hidden' : '';
    });
  }
}
