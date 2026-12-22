// Colores del motor de vidrio: cada familia de piezas tiene el suyo, para reconocer de un vistazo qué hace cada una.
import { mat, crearVidrio } from '../nucleo/materiales.js';

export const FAMILIAS = {
  bloque: { nombre: 'Bloque y culata', color: '#9db8d2', piezas: ['bloque', 'culata', 'tapa-valvulas', 'empaque-tapa', 'balancines'] },
  aceite: { nombre: 'Aceite', color: '#f0a32a', piezas: ['tapa-aceite', 'varilla', 'sensor-presion', 'conector-sensor', 'filtro-aceite', 'colador', 'carter', 'empaque-carter', 'pernos-carter', 'tapon', 'tubo-aceite-turbo'] },
  refrigerante: { nombre: 'Refrigerante', color: '#3fce8c', piezas: ['termostato', 'caja-termostato', 'bomba-agua', 'radiador', 'tapa-radiador', 'deposito', 'manguera-superior', 'manguera-inferior'] },
  aire: { nombre: 'Aire', color: '#4db4ff', piezas: ['filtro-aire', 'elemento-aire', 'tapa-filtro-aire', 'manguera-admision', 'manguera-presion', 'manguera-compensador', 'admision', 'turbo'] },
  escape: { nombre: 'Escape', color: '#ff6b45', piezas: ['multiple-escape', 'bajante'] },
  combustible: { nombre: 'ACPM', color: '#f2dc4a', piezas: ['manguera-acpm', 'separador', 'bomba-cebado', 'filtro-combustible', 'bomba-inyeccion', 'tubo-alta', 'inyector', 'inyectores', 'retorno'] },
  electrico: { nombre: 'Eléctrico', color: '#b58aff', piezas: ['bateria', 'borne-negativo', 'borne-positivo', 'alternador', 'cable-alternador', 'arranque', 'calentadores', 'barra-calentadores'] },
  giro: { nombre: 'Correa, ventilador y caja', color: '#c3ccd4', piezas: [] }, // lo que no está en las otras
};
const FAMILIA = Object.fromEntries(Object.entries(FAMILIAS).flatMap(([f, d]) => d.piezas.map((p) => [p, f])));

const vidrios = {}; // un material por familia, para que cambiar de color no cueste nada
const TENUE = 0.085;

// El vidrio de una pieza: con el color de su familia o el azulado de siempre
export function vidrioDe(id, color) {
  if (!color) return mat.vidrioMotor;
  const f = FAMILIA[id] || 'giro';
  return vidrios[f] ||= crearVidrio(FAMILIAS[f].color, TENUE);
}

// Las familias del circuito que se mira se notan un poquito más; si hay una pieza destacada, todo lo demás se apaga.
export function graduar(fuertes = [], destacando = false) {
  const baja = destacando ? 0.5 : 1;
  mat.vidrioMotor.opacity = TENUE * baja;
  for (const [f, m] of Object.entries(vidrios)) m.opacity = TENUE * baja * (fuertes.includes(f) ? 1.9 : 0.9);
}
