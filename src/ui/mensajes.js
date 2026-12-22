// Cuadro de texto del juego. Sale uno a la vez y espera a que lo leas: ninguno se quita solo.
import { h, vaciar } from './dom.js';
import { seguir } from './continuar.js';
import { son } from '../nucleo/sonido.js';

export class Mensajes {
  // alCambiar(abierto): para esconder lo que estorba mientras se lee
  constructor(raiz, alCambiar) {
    this.el = h('section.mensaje', { hidden: true, 'aria-live': 'polite', 'aria-label': 'Mensaje' });
    raiz.append(this.el);
    this.cola = []; this.alCambiar = alCambiar;
  }

  get abierto() { return !this.el.hidden; }

  // texto: una frase o varias. tipo: info | bien | mal | clave. La promesa se cumple cuando lo pasan.
  // clase 'mide': el dibujo del aparato va a la izquierda y el texto a la derecha
  decir(texto, { titulo, tipo = 'info', boton = 'Continuar', extra, clase } = {}) {
    return new Promise((listo) => {
      this.cola.push({ textos: [texto].flat().filter(Boolean), titulo, tipo, boton, extra, clase, listo });
      if (!this.abierto) this.#siguiente();
    });
  }

  // Una pregunta con botones: se queda hasta que aciertes. opciones: { clave: texto } · error(clave): qué decir si no es esa
  preguntar({ tipo = 'clave', ...m }) {
    return new Promise((listo) => { this.cola.push({ tipo, listo, ...m }); if (!this.abierto) this.#siguiente(); });
  }

  #siguiente() {
    const m = this.cola.shift();
    this.el.hidden = !m; this.pregunta = m?.opciones ? m : null;
    if (!m) { this.alCambiar(false); return; }
    this.el.className = `mensaje ${m.tipo} ${m.clase || ''}`;
    const fin = () => { this.#siguiente(); m.listo(); };
    vaciar(this.el, m.clase && m.extra,
      h('div.cuerpo', {}, m.titulo && h('h2', {}, m.titulo), m.textos.map((t) => (typeof t === 'string' ? h('p', {}, t) : t)), !m.clase && m.extra, m.opciones && this.#botones(m, fin)),
      !m.opciones && seguir(m.boton, fin));
    this.el.scrollTop = 0; this.el.style.animation = 'none'; void this.el.offsetWidth; this.el.style.animation = ''; // vuelve a entrar
    this.alCambiar(true);
  }

  #botones(m, fin) {
    const aviso = h('p.respuesta', { 'aria-live': 'polite' });
    const elegir = (k) => (e) => { const si = k === m.buena; (si ? son.bien : son.error)(); if (si) fin(); else { e.currentTarget.disabled = true; aviso.textContent = m.error(k); } };
    return [h('div.elige', {}, Object.entries(m.opciones).map(([k, t]) => h('button.secundario', { type: 'button', 'data-op': k, onclick: elegir(k) }, t))), aviso];
  }

  // Tocaron por fuera: el botón late para mostrar por dónde se sigue.
  llamar() {
    const b = this.el.querySelector('[data-seguir], .elige'); if (!b) return;
    b.classList.remove('llama'); void b.offsetWidth; b.classList.add('llama');
  }

  // Salió del trabajo: lo que faltaba por leer se olvida.
  cancelar() { this.cola = []; this.pregunta = null; if (this.abierto) { this.el.hidden = true; this.alCambiar(false); } }
}
