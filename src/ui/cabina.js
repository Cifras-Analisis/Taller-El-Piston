// Tablero de instrumentos y mandos en pantalla mientras estás dentro de la camioneta.
import { h, iconos } from './dom.js';
import { son } from '../nucleo/sonido.js';

// Testigos: nombre y qué significan. Se muestran al dar contacto.
const LUCES = [
  ['aceite', 'Aceite', 'Presión de aceite. Se apaga cuando el motor prende.'],
  ['bateria', 'Batería', 'Carga del alternador. Se apaga cuando el motor prende.'],
  ['calentador', 'Resorte', 'Calienta los cilindros. Espera a que se apague para dar arranque.'],
  ['temperatura', 'Temperatura', 'Apagado está bien. Si prende, el motor está recalentado.'],
];
const punto = (r, t) => { const a = Math.PI * (0.8 + 1.4 * t); return [60 + Math.cos(a) * r, 60 + Math.sin(a) * r].map((n) => n.toFixed(1)).join(' '); };
const arco = (r, a, b, clase) => `<path class="${clase}" d="M${punto(r, a)}A${r} ${r} 0 ${b - a > 0.714 ? 1 : 0} 1 ${punto(r, b)}"/>`;
// Reloj de aguja. Sin números: son de juego, no datos de taller.
const reloj = (clase, zonas, texto) => `<svg class="reloj ${clase}" viewBox="0 0 120 104" aria-hidden="true">${arco(48, 0, 1, 'fondo')}${zonas.map(([a, b, c]) => arco(48, a, b, c)).join('')}
  ${Array.from({ length: 8 }, (_, i) => `<path class="raya" d="M${punto(40, i / 7)}L${punto(35, i / 7)}"/>`).join('')}${texto}<g class="aguja"><path d="M60 60L22 60"/><circle cx="60" cy="60" r="6"/></g></svg>`;
// Chapa de la llave: apagado, contacto y arranque
const CHAPA = `<svg viewBox="0 0 150 104" aria-hidden="true"><g class="puestos"><text x="34" y="30" text-anchor="end">APAGADO</text><text x="75" y="13" text-anchor="middle">CONTACTO</text><text x="116" y="30">ARRANQUE</text></g>
  <circle cx="75" cy="60" r="33" fill="#2b3640" stroke="#6d7c88" stroke-width="4"/><g class="llavin"><circle cx="75" cy="60" r="21" fill="#c3ccd2"/><path d="M75 22v14" stroke="#ff7a2e" stroke-width="5" stroke-linecap="round"/><rect x="70" y="38" width="10" height="44" rx="4" fill="#12253a"/><rect x="66" y="74" width="18" height="22" rx="6" fill="#1b2229" stroke="#9fb0bd" stroke-width="2"/></g></svg>`;

export class Cabina {
  // mensajes: el cuadro de texto, que aquí adentro va arriba para no tapar los relojes
  constructor(raiz, mensajes) {
    this.mensajes = mensajes;
    this.cartel = h('p.cartel', { 'aria-live': 'polite' });
    this.nota = h('p.sentir', { 'aria-live': 'polite' });
    this.barra = h('div.progreso', {}, h('i'));
    this.vueltas = h('div', { html: reloj('vueltas', [[0.42, 0.78, 'verde'], [0.86, 1, 'rojo']], '<text x="60" y="88">VUELTAS</text>') });
    this.temp = h('div', { html: reloj('temp', [[0.3, 0.62, 'verde'], [0.8, 1, 'rojo']], '<text x="60" y="88">TEMP.</text>') });
    this.km = h('strong', {}, '0');
    this.unidad = h('span', {}, 'km/h');
    this.focos = Object.fromEntries(LUCES.map(([id, n]) => [id, h('span.bombillo', { html: iconos[id], title: n })]));
    // Fila de testigos con nombre, significado y estado
    this.fila = Object.fromEntries(LUCES.map(([id, n, que]) => {
      const luz = h('span.bombillo', { html: iconos[id] }); const estado = h('b');
      return [id, { luz, estado, el: h('li', {}, luz, h('strong', {}, n), estado, h('span', {}, que)) }];
    }));
    this.testigos = h('ul.testigos', { 'aria-label': 'Testigos del tablero' }, Object.values(this.fila).map((f) => f.el));
    // Botones que se dejan oprimidos: sirven con ratón y con pantalla táctil
    const oprimir = (clase, id, texto, tecla, alOprimir) => {
      const poner = (si) => (e) => { e.preventDefault(); if (si) { this.m?.botones.add(id); alOprimir?.(); e.currentTarget.setPointerCapture?.(e.pointerId); } else this.m?.botones.delete(id); };
      return h(`button.${clase}`, { type: 'button', 'data-mando': id, onpointerdown: poner(true), onpointerup: poner(false), onpointercancel: poner(false), onlostpointercapture: poner(false), oncontextmenu: (e) => e.preventDefault() }, texto, h('kbd', {}, tecla));
    };
    const uno = (clase, id, texto, tecla, fn) => h(`button.${clase}`, { type: 'button', 'data-mando': id, onclick: () => { son.clic(); fn(); } }, texto, h('kbd', {}, tecla));
    this.queLlave = h('span');
    this.mandos = {
      freno: oprimir('pedal', 'freno', 'Frenar', 'S'), gas: oprimir('pedal', 'gas', 'Acelerar', 'W'),
      izq: oprimir('lado', 'izq', '◀', 'A'), der: oprimir('lado', 'der', '▶', 'D'),
      llave: oprimir('llave', 'llave', this.queLlave, 'Espacio', () => { if (this.m) this.m.llave = true; }),
      vista: uno('menor', 'vista', 'Cambiar vista', 'C', () => this.m?.cambiarVista()),
      salto: uno('menor', 'salto', 'Saltar', 'N', () => { if (this.m) this.m.salto = true; }),
    };
    const m = this.mandos;
    this.chapa = h('div.chapa', { html: CHAPA });
    this.marca = h('div.velocidad', {}, this.km, this.unidad);
    this.relojes = h('div.relojes', {}, this.vueltas, h('div.centro', {}, this.chapa, this.marca, h('div.focos', {}, Object.values(this.focos)), m.llave), this.temp);
    this.arriba = h('div.arribaCabina', {}, this.cartel, this.barra, this.nota);
    this.el = h('section.cabina', { hidden: true, 'aria-label': 'Cabina de la camioneta' },
      this.alto = h('div.alto', {}, this.arriba, this.testigos),
      h('div.mandos', {}, h('div.grupo', {}, m.izq, m.der, m.freno), this.relojes, h('div.grupo', {}, m.gas, h('div.menores', {}, m.vista, m.salto))));
    raiz.append(this.el);
    this.raiz = raiz;
  }

  abrir(manejo, sinRelojes = false) {
    this.m = manejo; this.el.hidden = false; this.raiz.classList.add('conCabina');
    this.relojes.hidden = sinRelojes; this.alto.prepend(this.mensajes.el);
    this.pintar(manejo);
  }

  cerrar() { this.m = null; this.el.hidden = true; this.raiz.classList.remove('conCabina'); this.raiz.append(this.mensajes.el); }

  // Se llama en cada cuadro: solo toca el HTML cuando algo cambió.
  pintar(m) {
    if (this.el.hidden) return;
    const texto = (el, t) => { if (el.textContent !== t) el.textContent = t; };
    texto(this.cartel, m.texto || ''); texto(this.nota, m.nota || '');
    this.cartel.hidden = !m.texto; this.nota.hidden = !m.nota;
    this.barra.hidden = m.avance === null; this.barra.firstChild.style.width = `${(m.avance || 0) * 100}%`;
    const girar = (el, v) => { el.querySelector('.aguja').style.transform = `rotate(${(-36 + 252 * v).toFixed(1)}deg)`; };
    girar(this.vueltas, m.vueltas); girar(this.temp, m.temp);
    const quieta = m.modo !== 'viaje' && m.modo !== 'llega';
    texto(this.km, quieta ? 'N' : String(Math.round(m.vel * 3.6))); texto(this.unidad, quieta ? 'neutro' : 'km/h');
    const luce = (id) => { const l = m.luces[id]; return l === 'prendida' || (l === 'titila' && m.reloj % 0.8 < 0.45); };
    for (const [id, f] of Object.entries(this.focos)) f.classList.toggle('prendido', luce(id));
    this.testigos.hidden = !m.testigos;
    if (m.testigos) for (const [id, f] of Object.entries(this.fila)) {
      f.luz.classList.toggle('prendido', luce(id)); f.el.classList.toggle('si', Boolean(m.luces[id]));
      texto(f.estado, m.testigos[id] || (m.luces[id] ? 'Prendido' : 'Apagado'));
    }
    // La chapa se ve mientras la llave manda; después ahí mismo va la velocidad
    const conLlave = !m.prendido; this.chapa.hidden = !conLlave; this.marca.hidden = conLlave;
    this.chapa.dataset.giro = m.giro;
    const k = this.mandos; const viaja = m.modo === 'viaje';
    for (const [id, b] of Object.entries(k)) b.classList.toggle('pide', m.pide === id);
    k.gas.classList.toggle('oprimido', Boolean(m.gas)); k.freno.classList.toggle('oprimido', Boolean(m.freno) && viaja);
    k.izq.hidden = k.der.hidden = k.freno.hidden = !viaja;
    k.gas.hidden = m.modo === 'grua' || !m.prendido;
    k.llave.hidden = m.pide !== 'llave'; texto(this.queLlave, m.giro ? 'Dar arranque (sostén)' : 'Dar contacto');
    k.salto.hidden = !['viaje', 'neutro'].includes(m.modo); k.vista.hidden = m.modo === 'grua' || !m.prendido;
  }
}
