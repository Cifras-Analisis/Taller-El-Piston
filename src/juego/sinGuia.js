// Prueba sin guía: trabajos al azar para el que ya terminó todos los del juego.
import { datos, guardar } from '../nucleo/guardado.js';

const lista = (casos) => casos.flatMap((caso) => caso.trabajos.map((trabajo) => ({ caso, trabajo, clave: `${caso.id}/${trabajo.id}` })));

// Cuántos trabajos has terminado. La prueba se abre cuando no falta ninguno.
export function avance(casos) {
  const todos = lista(casos); const van = todos.filter((x) => datos.trabajos[x.clave]).length;
  return { van, total: todos.length, abierta: van === todos.length };
}

// Cuántos llevas resueltos sin pistas en esta vuelta
export const resueltos = (casos) => lista(casos).filter((x) => datos.prueba.resueltos.includes(x.clave)).length;

export function anotar(clave) {
  if (!datos.prueba.resueltos.includes(clave)) datos.prueba.resueltos.push(clave);
  guardar();
}

// Sale uno de los que faltan por resolver, sin repetir el último. Resueltos todos, empieza otra vuelta.
export function sortear(casos) {
  const { prueba } = datos; const todos = lista(casos);
  let quedan = todos.filter((x) => !prueba.resueltos.includes(x.clave));
  if (!quedan.length) { prueba.resueltos = []; quedan = todos; }
  const otros = quedan.filter((x) => x.clave !== prueba.ultimo);
  if (otros.length) quedan = otros;
  const sale = quedan[Math.floor(Math.random() * quedan.length)];
  prueba.ultimo = sale.clave; guardar();
  return sale;
}
