// Lo que se le agrega a la barra de abajo mientras echas un líquido: cuánto llevas echado y qué más puedes hacer.
import { h } from './dom.js';
import { son } from '../nucleo/sonido.js';

export class BarraLlenado {
  // textos: { medir, sacar, cerrar, grados }. Los que no vengan no salen. escoger(cual): lo que pasa al oprimirlos
  constructor(textos, escoger) {
    this.lleva = h('i'); this.raya = h('b');
    this.regla = h('div.echado', { role: 'img', 'aria-label': 'Lo que llevas echado' }, this.lleva, this.raya);
    this.botones = Object.entries(textos).filter(([, t]) => t).map(([k, t]) => h(`button.secundario${k === 'grados' ? '.enlace' : ''}`, { type: 'button', 'data-mini': k, onclick: () => { son.clic(); escoger(k); } }, t));
    this.ver('sacar', false);
  }

  boton(cual) { return this.botones.find((b) => b.dataset.mini === cual); }

  ver(cual, si) { const b = this.boton(cual); if (b) b.hidden = !si; }

  // El botón que toca oprimir ahora se pone azul
  sigue(cual) { for (const b of this.botones) if (b.dataset.mini !== 'grados') b.className = b.dataset.mini === cual ? 'principal' : 'secundario'; }

  // k: lo que llevas · raya: dónde conviene parar (los dos de 0 a 1). Sin raya, no se dibuja. pasado: ya hay de más y se pone roja
  pintar(k, raya, pasado) {
    this.lleva.style.width = `${(Math.min(1, k) * 100).toFixed(1)}%`; this.lleva.classList.toggle('pasado', pasado);
    this.raya.hidden = raya === null; if (raya !== null) this.raya.style.left = `${(raya * 100).toFixed(1)}%`;
  }
}
