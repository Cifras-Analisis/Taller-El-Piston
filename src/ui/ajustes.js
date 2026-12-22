// Ventanas de ajustes e insignias.
import { h } from './dom.js';
import { datos, guardar, borrarProgreso } from '../nucleo/guardado.js';
import { volumenEfectos } from '../nucleo/sonido.js';
import { musica } from '../nucleo/musica.js';
import { insignias } from '../juego/progreso.js';
import { seguir } from './continuar.js';

export function verInsignias(d) {
  d.abrir(h('p.sobre', {}, 'Progreso'), h('h2', {}, 'Insignias'),
    h('div.insignias', {}, insignias.map((i) => h('div', { class: datos.insignias.includes(i.id) ? 'insignia' : 'insignia apagada' }, h('strong', {}, i.nombre), h('span', {}, i.texto)))),
    h('div.acciones', {}, seguir('Continuar', () => d.cerrar())));
}

// alCambiar recibe 'calidad', 'fps' o 'progreso'
export function verAjustes(d, alCambiar, enTaller) {
  const a = datos.ajustes;
  const rango = (texto, clave, fn) => h('label.fila', {}, h('span', {}, texto), h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: a[clave], oninput: (e) => { a[clave] = +e.target.value; guardar(); fn(); } }));
  const cancion = h('span.tenue', {}, musica.actual?.nombre || '');
  const borrar = () => d.abrir(
    h('h2', {}, '¿Borrar todo el progreso?'), h('p', {}, 'Se pierden XP, estrellas, insignias y racha. No se puede deshacer.'),
    h('div.acciones', {}, d.boton('Cancelar', () => d.cerrar(), 'secundario'), d.boton('Borrar', () => { borrarProgreso(); d.cerrar(); alCambiar('progreso'); }, 'peligro')));
  d.abrir(
    h('h2', {}, 'Ajustes'),
    h('label.fila', {}, h('span', {}, 'Calidad gráfica'), h('select', { onchange: (e) => { a.calidad = e.target.value; guardar(); alCambiar('calidad'); } },
      [['media', 'Media: reflejos y bordes suaves'], ['baja', 'Baja: más rápida']].map(([v, t]) => h('option', { value: v, selected: a.calidad === v }, t)))),
    h('p.tenue', {}, enTaller ? 'Cambiar la calidad reinicia el trabajo actual.' : 'Cambiar la calidad recarga el juego.'),
    h('label.fila', {}, h('span', {}, 'Hacer los movimientos yo mismo', h('small.tenue', {}, 'Girar la llave, jalar, frotar. Sin esto, el mecánico los hace solo.')), h('input', { type: 'checkbox', checked: a.manos, onchange: (e) => { a.manos = e.target.checked; guardar(); } })),
    h('label.fila', {}, h('span', {}, 'Mostrar FPS'), h('input', { type: 'checkbox', checked: a.fps, onchange: (e) => { a.fps = e.target.checked; guardar(); alCambiar('fps'); } })),
    rango('Música', 'musica', () => musica.volumen()),
    rango('Efectos', 'efectos', volumenEfectos),
    musica.actual && h('div.fila', {}, h('span', {}, 'Suena: ', cancion), d.boton('Otra canción', () => { musica.siguiente(); cancion.textContent = musica.actual?.nombre || ''; }, 'secundario')),
    h('div.acciones', {}, !enTaller && d.boton('Borrar progreso', borrar, 'secundario'), seguir('Listo', () => d.cerrar())),
  );
}
