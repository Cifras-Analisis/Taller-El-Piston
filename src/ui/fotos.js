// Fotos de piezas de verdad: la miniatura que sale en la tarjeta y la foto en grande, con su autor y su licencia.
// Los datos están en datos/fotos.json y las imágenes en src/fotos. Todas son de uso libre, de Wikimedia Commons.
// Cada pieza (piezas.json) y cada número de un circuito (sistemas.json) dice en "fotos" cuáles le tocan.
import { h, iconos, vaciar } from './dom.js';
import { seguir } from './continuar.js';
import { son } from '../nucleo/sonido.js';
import fotos from '../datos/fotos.json';

const archivos = import.meta.glob('../fotos/*.jpg', { query: '?url', import: 'default', eager: true });
const direccion = (id) => archivos[`../fotos/${id}.jpg`];
const imagen = (id, alt = '', mas) => h('img', { ...mas, src: direccion(id), alt }); // mas va primero: "lazy" solo sirve si se pone antes de la dirección

// Botón con la foto pequeña. Al tocarlo se abre en grande
export const miniatura = (d, ids, clase = '', texto) => ids?.length > 0 && h('button', { class: `miniFoto ${clase}`, type: 'button', 'aria-label': `Ver la foto real: ${fotos[ids[0]].nombre}`, onclick: () => { son.clic(); verFoto(d, ids); } }, imagen(ids[0]), h('span', {}, texto || (ids.length > 1 ? `${ids.length} fotos reales` : 'Foto real')));

const enlace = (url, texto) => (url ? h('a', { href: url, target: '_blank', rel: 'noopener' }, texto) : texto);

// La foto en grande. ids: las que se pueden pasar con las flechas. volver: a dónde se regresa al cerrar (la lista de todas)
let vista = null; // la que está abierta: { caja, pasar, cerrar }
export function verFoto(d, ids, i = 0, volver) {
  const varias = ids.length > 1; const cerrar = volver || (() => d.cerrar());
  const cuenta = h('p.sobre', { 'aria-live': 'polite' }); const foto = imagen(ids[i]); const texto = h('div.deFoto');
  const pintar = () => {
    const f = fotos[ids[i]]; foto.src = direccion(ids[i]); foto.alt = f.nombre;
    cuenta.textContent = varias ? `Foto real · ${i + 1} de ${ids.length}` : 'Foto real';
    vaciar(texto, h('h2', {}, f.nombre), h('p.pieFoto', {}, f.pie),
      h('p.credito', {}, `Foto: ${f.autor}. `, enlace(f.licurl, f.licencia), ', ', enlace(f.pagina, 'Wikimedia Commons'), f.recortada ? '. Recortada y reducida.' : '. Reducida de tamaño.'));
    if (varias) for (const k of [-1, 1]) new Image().src = direccion(ids[(i + k + ids.length) % ids.length]); // las vecinas quedan listas
  };
  const pasar = (k) => { son.clic(); i = (i + k + ids.length) % ids.length; pintar(); };
  const flecha = (k, nombre, tecla) => h(`button.flechaFoto.${nombre}`, { type: 'button', title: `${k > 0 ? 'Foto siguiente' : 'Foto anterior'} (${tecla})`, 'aria-label': k > 0 ? 'Foto siguiente' : 'Foto anterior', html: iconos[nombre], onclick: () => pasar(k) });
  pintar();
  const caja = d.abrir(cuenta, h('div.foto', {}, foto, varias && [flecha(-1, 'antes', '←'), flecha(1, 'despues', '→')]), texto, h('div.acciones', {}, seguir(volver ? 'Volver' : 'Cerrar', cerrar)));
  caja.classList.add('conFoto'); vista = { caja, pasar: varias && pasar, cerrar };
}

// Con una foto abierta, las flechas del teclado pasan a la siguiente o a la anterior y Esc la cierra
addEventListener('keydown', (e) => {
  if (!vista?.caja.isConnected) return;
  const k = { ArrowRight: 1, ArrowLeft: -1 }[e.code];
  if (!(k && vista.pasar) && e.code !== 'Escape') return;
  e.preventDefault(); e.stopPropagation(); if (e.repeat) return;
  if (k) vista.pasar(k); else { son.clic(); vista.cerrar(); }
}, true);

// Todas las fotos juntas, para consultar desde el menú
export function verFotos(d) {
  const ids = Object.keys(fotos);
  d.abrir(h('p.sobre', {}, 'Para consultar'), h('h2', {}, 'Las piezas en la vida real'),
    h('p', {}, 'Son fotos de piezas de verdad. Casi todas son de otros carros: la forma cambia un poco, pero así las reconoces.'),
    h('div.album', {}, ids.map((id, i) => h('button', { type: 'button', onclick: () => { const alto = d.capa.scrollTop; son.clic(); verFoto(d, ids, i, () => { verFotos(d); d.capa.scrollTop = alto; }); } }, imagen(id, '', { loading: 'lazy', decoding: 'async' }), h('span', {}, fotos[id].nombre)))),
    h('div.acciones', {}, seguir('Cerrar', () => d.cerrar())));
}
