// Guía en pantalla de los movimientos: aro con avance y flecha sobre la pieza, y abajo qué hacer y con qué tecla.
import { h, vaciar } from './dom.js';

const aro = (dentro) => `<svg viewBox="-100 -100 200 200" aria-hidden="true"><circle class="riel" r="60"/><circle class="avance" r="60" pathLength="100" transform="rotate(-90)"/>${dentro}</svg>`;
const punta = (x, y, giro) => `<path class="punta" d="M0-15L25 0L0 15z" transform="translate(${x} ${y}) rotate(${giro})"/>`;
// Dibujo de cada movimiento
const DIBUJO = {
  girar: aro(`<g class="va"><path class="trazo" d="M80 0A80 80 0 0 1 8 79.600"/>${punta(10, 80, 184)}</g>`), // hacia la derecha; para la izquierda se voltea
  jalar: aro(`<g class="va"><path class="trazo" d="M-4 0H66"/>${punta(62, 0, 0)}</g>`),
  bombear: aro(`<g class="va"><path class="trazo" d="M0-24V24"/>${punta(0, -20, -90)}${punta(0, 20, 90)}</g>`),
  frotar: aro(`<g class="va"><path class="trazo" d="M-24 0H24"/>${punta(-20, 0, 180)}${punta(20, 0, 0)}</g>`),
  sostener: aro('<circle class="boton va" r="34"/>'),
  tocar: '', buscar: '',
};
DIBUJO.mover = DIBUJO.frotar; DIBUJO.verter = DIBUJO.bombear;
const RATON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 2v8M5 10h14"/><path class="clic" d="M12 2.900v7H5.900V9A6.100 6.100 0 0 1 12 2.900z"/></svg>';

export class GuiaGestos {
  constructor(raiz, alCeder) {
    this.raiz = raiz;
    this.noche = h('div.noche', { hidden: true }, h('i'), h('i'), h('i'), h('i')); // la linterna alumbra solo donde apuntas
    this.aro = h('div.gesto', { hidden: true }); this.puntos = h('div.puntosGesto', { hidden: true });
    this.titulo = h('strong'); this.como = h('span', { 'aria-live': 'polite' }); this.teclas = h('div.teclasGesto'); this.mas = h('div.masGesto'); this.botones = h('div.botonesGesto');
    this.salida = h('button.secundario', { type: 'button', hidden: true, onclick: alCeder }, 'Que lo haga el mecánico', h('kbd', {}, 'N'));
    this.pie = h('section.pieGesto', { hidden: true, 'aria-label': 'Movimiento' }, h('i', { html: RATON }), h('div', {}, this.titulo, this.como, this.mas), this.teclas, this.botones, this.salida);
    raiz.prepend(this.noche); raiz.append(this.puntos, this.aro, this.pie);
  }

  abrir(op) {
    this.raiz.classList.add('conGesto'); this.aviso = null; this.cual = ''; this.salida.hidden = true;
    this.aro.innerHTML = DIBUJO[op.tipo]; this.avance = this.aro.querySelector('.avance');
    this.titulo.textContent = op.titulo || ''; vaciar(this.mas, op.mas || []); vaciar(this.botones, op.botones || []); this.pie.classList.toggle('ancho', Boolean(op.botones)); // mas y botones: lo propio de cada trabajo, como el llenado
    this.marcas = (op.puntos || []).map((p, i) => h('div.punto', {}, h('b', {}, op.tipo === 'tocar' && op.puntos.length > 1 ? String(i + 1) : ''), p.nombre && h('span', {}, p.nombre)));
    vaciar(this.puntos, this.marcas);
  }

  ver(si) { const p = Boolean(this.marcas?.length); this.pie.hidden = !si; this.aro.hidden = !si || p; this.puntos.hidden = !si || !p; }

  cerrar() { this.marcas = null; this.ver(false); }

  // Terminó el paso completo: vuelve el cinturón
  fin() { this.cerrar(); this.luz(null); this.raiz.classList.remove('conGesto'); }

  avisar(texto) { this.aviso = texto; }

  // Después de insistir varias veces, ofrece una salida
  ayudar() { this.salida.hidden = false; }

  latir() { for (const e of [this.pie, this.aro, this.puntos]) { e.classList.remove('llama'); void e.offsetWidth; e.classList.add('llama'); } }

  // Oscurece todo menos un círculo. null: prende la luz.
  luz(x, y) { this.noche.hidden = x === null; if (x !== null) this.noche.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; }

  pintar(g, { clase, rumbo, tecla, como }) {
    if (this.cual !== clase) { this.cual = clase; this.aro.className = `gesto ${clase}`; vaciar(this.teclas, tecla.map((t) => h('kbd', {}, t))); }
    const texto = this.aviso || como; if (this.como.textContent !== texto) this.como.textContent = texto;
    this.pie.classList.toggle('mal', Boolean(this.aviso || g.op.mal?.()));
    if (this.marcas.length) {
      const orden = g.op.tipo === 'tocar';
      this.marcas.forEach((m, i) => {
        const p = g.lugares[i]; const ya = orden ? i < g.i : g.vistos[i] >= 1; const sigue = orden ? i === g.i : !ya;
        m.className = `punto${ya ? ' ya' : ''}${sigue ? ' sigue' : ''}`; m.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
      });
      return;
    }
    this.avance.style.strokeDasharray = `${(g.k * 100).toFixed(1)} 100`;
    this.aro.style.transform = `translate(${g.cx.toFixed(1)}px, ${g.cy.toFixed(1)}px) rotate(${(rumbo ? Math.atan2(rumbo.y, rumbo.x) : 0).toFixed(3)}rad)`;
  }
}
