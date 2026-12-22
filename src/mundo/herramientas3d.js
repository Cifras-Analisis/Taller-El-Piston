// Pone las herramientas en el tablero y los repuestos en el estante. Las formas están en modelosHerramientas.js.
import * as THREE from 'three';
import { Constructor } from '../nucleo/constructor.js';
import { mat } from '../nucleo/materiales.js';
import { LIMITES as L, LUGARES as P } from './medidas.js';
import { HERRAMIENTAS, REPUESTOS } from './modelosHerramientas.js';

// Repuestos que se ven igual a la pieza montada: usan la misma geometría.
const IGUALES = {
  manguera: 'manguera-superior', termostato: 'termostato', 'tapa-radiador': 'tapa-radiador', 'bomba-agua': 'bomba-agua', correa: 'correa', ventilador: 'ventilador',
  'filtro-combustible': 'filtro-combustible', 'manguera-acpm': 'manguera-acpm', inyector: 'inyector', 'filtro-aire': 'elemento-aire', 'manguera-presion': 'manguera-presion', 'manguera-compensador': 'manguera-compensador', turbo: 'turbo',
  'empaque-tapa': 'empaque-tapa', alternador: 'alternador', arranque: 'arranque', calentadores: 'calentadores', bateria: 'bateria', 'filtro-aceite': 'filtro-aceite',
};
const ACOSTAR = { correa: [0, 0, Math.PI / 2], ventilador: [0, 0, Math.PI / 2], inyector: [0, 0, Math.PI / 2], 'manguera-acpm': [0, 0, Math.PI / 2] };

const pared = -L.z + 0.09;
const banco = -L.z + 0.38;
const SITIOS = { // en el tablero (altura > 1.2) o sobre el banco
  ratchet: [-1.45, 1.95, pared], 'copa-larga': [-0.9, 1.95, pared], 'llave-mixta': [-0.35, 1.95, pared], torquimetro: [0.25, 1.88, pared], espatula: [0.85, 1.95, pared], extractor: [1.4, 1.95, pared],
  instalador: [-1.45, 1.35, pared + 0.03], centrador: [-0.95, 1.35, pared], linterna: [-0.45, 1.35, pared], multimetro: [0.02, 1.35, pared], alicate: [0.45, 1.35, pared], destornillador: [0.85, 1.35, pared], 'llave-filtro': [1.2, 1.35, pared], galga: [1.55, 1.35, pared],
  embudo: [-0.75, 0.97, banco], cepillo: [-0.35, 0.93, banco], trapo: [0.0, 0.91, banco], desengrasante: [0.5, 0.985, banco], epp: [1.05, 0.91, banco],
};
const EN_BANCO = { cepillo: [-Math.PI / 2, 0, 0.7], embudo: [Math.PI, 0.5, 0] }; // cómo descansan sobre el banco
const NIVELES = [[0.97, -0.92], [0.97, -0.34], [0.97, 0.26], [0.97, 0.86], [1.52, -0.85], [1.52, -0.25], [1.52, 0.35], [1.52, 0.9]]; // puestos del estante

export function crearHerramientas(escena, piezas) {
  const mundo = {}; // id -> malla
  const nueva = (id, clase, geo) => {
    const m = new THREE.Mesh(geo, mat.base);
    geo.computeBoundingBox();
    const t = geo.boundingBox.getSize(new THREE.Vector3());
    m.userData = { clase, id, mayor: Math.max(t.x, t.y, t.z) };
    escena.add(m);
    mundo[id] = m;
  };
  for (const [id, hacer] of Object.entries(HERRAMIENTAS)) nueva(id, 'herramienta', hacer(new Constructor()).geometria());
  for (const [id, hacer] of Object.entries(REPUESTOS)) nueva(id, 'repuesto', hacer(new Constructor()).geometria());
  for (const [id, pieza] of Object.entries(IGUALES)) nueva(id, 'repuesto', piezas[pieza].malla.geometry.clone());
  return mundo;
}

// Coloca cada cosa en su puesto. Solo se ven los repuestos del caso que estás jugando.
export function surtir(objetos, repuestos, enCarretera, herramientas) {
  const x0 = P.tableroHerramientas.x; const e = P.estante; const l = P.lona;
  let n = 0;
  const enLona = (m) => { // carretera: todo ordenado sobre una lona
    const col = n % 9; const fila = Math.floor(n / 9); n++;
    m.scale.setScalar(Math.min(1.15, 0.3 / m.userData.mayor));
    if (m.userData.clase === 'herramienta' && !['epp', 'trapo', 'embudo', 'desengrasante'].includes(m.userData.id)) m.rotation.x = -Math.PI / 2;
    apoyar(m, l.x - l.ancho / 2 + 0.2 + col * 0.33, 0.02, l.z - 0.22 + fila * 0.45);
    m.userData.lugar = [m.position.x, l.z - 1.0];
  };
  for (const [id, m] of Object.entries(objetos)) {
    m.rotation.set(0, 0, 0);
    if (m.userData.clase === 'herramienta') {
      m.visible = enCarretera ? herramientas.includes(id) : Boolean(SITIOS[id]);
      if (!m.visible) continue;
      if (enCarretera) { enLona(m); continue; }
      const [x, y, z] = SITIOS[id];
      if (y > 1.2) { m.scale.setScalar(1.45); m.position.set(x0 + x, y, z); } else { m.scale.setScalar(1.25); if (EN_BANCO[id]) m.rotation.set(...EN_BANCO[id]); apoyar(m, x0 + x, 0.899, z); }
      m.userData.lugar = [x0 + x, -L.z + 1.05];
    } else {
      m.visible = repuestos.includes(id);
      if (!m.visible) continue;
      if (ACOSTAR[id]) m.rotation.set(...ACOSTAR[id]);
      if (enCarretera) { enLona(m); continue; }
      const [y, x] = NIVELES[repuestos.indexOf(id) % NIVELES.length];
      m.scale.setScalar(Math.min(1.4, 0.46 / m.userData.mayor));
      apoyar(m, e.x + x, y, e.z - 0.06);
      m.userData.lugar = [e.x + x, e.z + 0.75];
    }
  }
}

const cajaTmp = new THREE.Box3();
function apoyar(m, x, y, z) { // pone el punto más bajo del objeto sobre la altura y
  m.position.set(x, 0, z);
  m.updateMatrix();
  cajaTmp.copy(m.geometry.boundingBox).applyMatrix4(m.matrix);
  m.position.y = y - cajaTmp.min.y;
}
