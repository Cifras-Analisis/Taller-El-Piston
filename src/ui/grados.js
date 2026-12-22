// Qué significan los números del aceite, explicado con bolitas que caen: en el aceite grueso bajan más despacio.
import { h, vaciar } from './dom.js';
import { seguir } from './continuar.js';
import { parrafo } from './lectura.js';
import { son } from '../nucleo/sonido.js';

// Segundos que se demora la bolita. Solo muestran cuál es más grueso: no son medidas de laboratorio.
const ACEITES = { '5W-30': { frio: 1.7, caliente: 0.75 }, '15W-40': { frio: 3, caliente: 1.05 }, '20W-50': { frio: 4.4, caliente: 1.45 } };
const TEXTO = {
  frio: ['Motor frío, en la mañana', 'Todos están espesos. Mira el primer número: con 5W la bolita llega de primeras. Ese aceite sube más rápido a las piezas cuando prendes.'],
  caliente: ['Motor caliente, ya andando', 'Todos se aguaron. Mira el segundo número: con 50 la bolita todavía baja más despacio. La capa que separa las piezas es más gruesa.'],
};

function tubos(como) {
  return Object.entries(ACEITES).map(([n, t]) => h('div', { class: `tuboAceite ${como}` }, h('div', {}, h('i', { style: `animation-duration:${t[como]}s` })), h('strong', {}, n)));
}

export function verGrados(d) {
  const vasos = h('div.tubosAceite', {}); const pie = h('p', { 'aria-live': 'polite' }); const botones = {};
  const ver = (como) => { vaciar(vasos, tubos(como)); vaciar(pie, h('strong', {}, `${TEXTO[como][0]}. `), TEXTO[como][1]); for (const [k, b] of Object.entries(botones)) b.setAttribute('aria-pressed', String(k === como)); };
  for (const [k, t] of [['frio', 'En frío'], ['caliente', 'En caliente']]) botones[k] = h('button.secundario', { type: 'button', onclick: () => { son.clic(); ver(k); } }, t);
  ver('frio');
  d.abrir(h('p.sobre', {}, 'Los números del aceite'), h('h2', {}, '¿Qué significa 15W-40?'),
    h('p', {}, 'Dicen qué tan grueso es el aceite. Piensa en la miel: fría casi no corre y tibia corre como agua. Al aceite le pasa lo mismo.'),
    h('div.grados', {}, h('div', {}, h('b', {}, '15W'), h('p', {}, 'Cómo corre en ', h('strong', {}, 'frío'), '. La W es de “winter”, invierno en inglés. Mientras más pequeño, más rápido llega arriba al prender.')),
      h('div', {}, h('b', {}, '40'), h('p', {}, 'Qué tan grueso queda en ', h('strong', {}, 'caliente'), ', a 100 °C. Mientras más grande, más gruesa la capa que separa las piezas.'))),
    h('div.fila', {}, botones.frio, botones.caliente), vasos, pie,
    h('details', {}, h('summary', {}, '¿Cuál le echo a la Luv?'), h('p', {}, 'El manual de taller del 4JB1 pide, para el motor con turbo, aceite de diésel grado CD. Uno de norma más nueva también sirve. El número depende del clima donde andas: la tabla está en el manual de tu carro. El 15W-40 es muy común en motores diésel, pero confírmalo antes de comprar.')),
    h('details', {}, h('summary', {}, '¿Y si escojo mal el número?'), parrafo('Muy delgado', 'En caliente la capa queda finita, las piezas se acercan y baja la presión.'), parrafo('Muy grueso', 'En frío se demora en subir: el motor trabaja en seco unos segundos cada mañana, y gasta más ACPM.')),
    h('details', {}, h('summary', {}, '¿Qué son las letras, como CD o CI-4?'), h('p', {}, 'Es la norma que cumple el aceite. Las que empiezan por C son para diésel, y las que empiezan por S son para gasolina. La letra que sigue dice qué tan nueva es la norma: la CI-4 es más nueva que la CD y protege más.')),
    h('div.acciones', {}, seguir('Entendido', () => d.cerrar())));
}
