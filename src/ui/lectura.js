// Leer una medida: se mira el aparato, se dice cómo está y se explica qué le pasa al carro cuando queda mal.
// Los datos están en datos/medidas.json y los dibujos en aparatos.js.
import { h, vaciar } from './dom.js';
import * as ver from './aparatos.js';
import { seguir } from './continuar.js';
import { son } from '../nucleo/sonido.js';
import medidas from '../datos/medidas.json';

export { medidas };

// Cómo se dibuja cada medida. "lee" es el valor o, con el multímetro, una lista de [voltios, dónde se midió]
const voltios = (l) => l.map(([v, donde]) => ver.multimetro(Number(v).toFixed(1), 'V', donde)).join('');
const DIBUJO = {
  aceite: (n, sucio) => ver.varilla(n, { sucio }), refrigerante: (n) => ver.deposito(n), acpm: (n) => ver.deposito(n, { liquido: 'acpm' }),
  bateria: voltios, carga: voltios, corriente: voltios, continuidad: ver.calentadores, correa: ver.correa, agua: ver.separador,
};
export const aparato = (medida, lee, sucio) => h('div.aparatos', { html: DIBUJO[medida](lee, sucio) });

// Un renglón con su comienzo en negrilla
export const parrafo = (titulo, texto) => texto && h('p', {}, h('strong', {}, `${titulo}. `), texto);

// Lo que pasa si se entrega con la medida mal, y cómo se arregla
export const siQuedaMal = (medida, como) => [parrafo('Si la entregas así', medidas[medida][como].pasa), parrafo('Cómo se corrige', medidas[medida][como].corrige)];

// Pregunta cómo está la medida. Se queda hasta que aciertes: cada error dice qué mirar. No quita puntos.
export function preguntarMedida(mensajes, t) {
  const m = medidas[t.medida];
  return mensajes.preguntar({
    titulo: m.nombre, extra: aparato(t.medida, t.lee, t.sucio), clase: 'mide',
    textos: [parrafo('Cómo se lee', m.como), h('p.tenue', {}, `Lo correcto: ${m.bien}`)],
    opciones: m.opciones, buena: t.es,
    error: (k) => `Mira otra vez. Eso sería así: ${k === 'bien' ? m.bien : m[k].ve}`,
  });
}

// Lo que se aprende de una medida que ya leíste
export function explicarMedida(t) {
  const m = medidas[t.medida];
  if (t.es !== 'bien') return parrafo('Qué pasa si sigue así', m[t.es].pasa);
  const mal = ['bajo', 'alto'].filter((k) => m[k]);
  return h('details', {}, h('summary', {}, '¿Y si estuviera mal?'), mal.map((k) => parrafo(m.opciones?.[k] || m[k].ve.replace(/\.$/, ''), m[k].pasa)));
}

// Lista de todas las medidas, para consultar cuando quieras
export function verMedidas(d) {
  const ficha = (m) => h('details.medidaLista', {}, h('summary', {}, h('strong', {}, m.nombre), h('span', {}, m.bien)),
    parrafo('Con qué se mide', `${m.aparato}.`), parrafo('Cómo se lee', m.como),
    ['bajo', 'alto'].filter((k) => m[k]).map((k) => h('div.siMal', {}, h('p', {}, h('strong', {}, m[k].ve)), h('p', {}, m[k].pasa), parrafo('Cómo se corrige', m[k].corrige))),
    m.fuente && h('p.tenue', {}, `De dónde sale el dato: ${m.fuente}`));
  d.abrir(h('p.sobre', {}, 'Para consultar'), h('h2', {}, 'Medidas del carro'), h('p', {}, 'Toca una medida para ver con qué se toma, cómo se lee y qué le pasa al motor si queda mal.'),
    h('div.medidasTodas', {}, Object.values(medidas).map(ficha)), h('div.acciones', {}, seguir('Cerrar', () => d.cerrar())));
}

// ---------- Torque ----------
const NM = 9.807; const LBPIE = 7.233; // de kgf·m a las otras dos unidades
const redondo = (v) => (v < 10 ? v.toFixed(1) : String(Math.round(v)));
export const pideTorque = (t) => medidas.torque.pide[t.objetivo || t.pieza];
export const textoTorque = ([a, b]) => `${a.toFixed(1)} a ${b.toFixed(1)} kgf·m (${Math.round(a * NM)} a ${Math.round(b * NM)} N·m)`;

// Antes de apretar se gradúa el torquímetro. Devuelve { excesos } (veces que quedó mal).
export function graduar(d, t) {
  const [min, max] = d.pide = pideTorque(t); const tope = Math.ceil(max * 1.7);
  return new Promise((listo) => {
    let excesos = 0; let v = Math.round((Math.random() < 0.5 ? min * 0.45 : max * 1.5) * 10) / 10; // viene graduado de otro trabajo
    const dibujo = h('div.medida', {}); const marca = h('p.cuanto', {}); const estado = h('div.respuesta', { 'aria-live': 'polite' }, h('p', {}, 'Quedó graduado de otro trabajo. Ponlo en la medida de este.'));
    const barra = h('input', { type: 'range', min: 0, max: tope, step: 0.1, value: v, 'aria-label': 'Medida del torquímetro en kgf·m', 'data-mini': 'torque' });
    const pintar = () => { dibujo.innerHTML = ver.torquimetro(v, tope); vaciar(marca, h('strong', {}, `${v.toFixed(1)} kgf·m`), ` = ${redondo(v * NM)} N·m = ${redondo(v * LBPIE)} lb·pie`); };
    const poner = (x) => { v = Math.max(0, Math.min(tope, Math.round(x * 10) / 10)); barra.value = v; pintar(); };
    barra.addEventListener('input', () => { son.tic(); poner(+barra.value); });
    const cerrar = () => {
      if (v < min - 0.01 || v > max + 0.01) { excesos++; son.error(); vaciar(estado, siQuedaMal('torque', v < min ? 'bajo' : 'alto')); estado.classList.add('mal'); return; }
      d.cerrar(); listo({ excesos });
    };
    pintar();
    d.abrir(h('p.sobre', {}, 'Torquímetro'), h('h2', {}, t.titulo), h('div.llenar', {}, dibujo, h('div', {},
      h('p', {}, 'El torquímetro aprieta con una fuerza exacta. Cuando llega a la medida, hace clic: ahí se deja de apretar.'),
      h('p.manual', {}, `El manual pide: ${textoTorque([min, max])}`), h('p.tenue', {}, medidas.torque.fuente), marca, estado,
      h('div.columna', {}, h('label.columna', {}, h('span', {}, 'Gira el mango para graduarlo'), barra),
        h('div.fila', {}, d.boton('− Menos', () => poner(v - 0.1), 'secundario', 'menos'), d.boton('+ Más', () => poner(v + 0.1), 'secundario', 'mas')), d.boton('Apretar con esta medida', cerrar, 'principal', 'cerrar')))));
  });
}
