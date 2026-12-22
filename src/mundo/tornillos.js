// Los tornillos que sujetan cada pieza: cuáles son, dónde están y hacia dónde mira su cabeza.
import * as THREE from 'three';
import { Trozo } from './trozos.js';

const VUELTAS = 1.6; // las que da un tornillo a la vista entre apretado y suelto

// Piezas que no traen sus propios tornillos o que miran a un lado que no se adivina.
//   n: hacia dónde mira la cabeza · eje: solo los de ese eje · de y en: son de otra pieza, cerca de esos puntos del motor
const ESPECIAL = {
  'llanta-repuesto': { ninguno: true }, // cuelga del chasís; las tuercas que se le ven son las de la rueda
  caja: { n: [-1, 0, 0] }, cardan: { n: [-1, 0, 0] }, calentadores: { n: [0, 0, -1] }, esclavo: { eje: 2 },
  alternador: { de: 'bloque', en: [[0.337, 0.889, 0.228], [0.337, 0.868, 0.082]], n: [1, 0, 0] },
  'cable-alternador': { de: 'alternador', en: [[0.21, 0.82, 0.25]], n: [-1, 0, 0] },
  arranque: { de: 'arranque', en: [[-0.248, 0.552, 0.152], [-0.248, 0.648, 0.248]], n: [1, 0, 0] }, // los de las orejas, no los del cable
  'tapa-filtro-aire': { de: 'manguera-admision', en: [[0.408, 0.999, -0.303]] },
  'tubo-alta': { propios: true, de: 'bomba-inyeccion', en: [[0.0895, 0.8352, -0.2152]], n: [-1, 0, 0] },
};

class Tornillo {
  constructor(malla, dato, n, ajeno) {
    this.malla = malla; this.c = new THREE.Vector3(...dato.c); this.n = n; this.r = dato.r; this.ajeno = ajeno;
    this.abrazadera = dato.clase === 'abrazadera'; this.sale = this.abrazadera ? 0.003 : Math.min(0.02, dato.largo * 0.8);
    this.trozo = Trozo.de(malla, dato); this.k = 0; // k: 0 apretado … 1 suelto
  }

  get punto() { return this.malla.localToWorld(this.c.clone().addScaledVector(this.n, this.sale * this.k)); }

  get normal() { this.malla.updateWorldMatrix(true, false); return this.n.clone().transformDirection(this.malla.matrixWorld); }

  poner(k) { this.k = k; this.trozo.girar(this.c, this.n, k * VUELTAS * Math.PI * 2, k * this.sale); }

  // Un tornillo que se queda en otra pieza se guarda aparte mientras tanto
  guardar(si) { if (this.ajeno && !this.abrazadera) { if (si) this.trozo.esconder(); else this.poner(this.k); } }
}

// Los del cárter son una sola malla repetida
class TornilloRepetido {
  constructor(malla, i) { this.malla = malla; this.i = i; this.r = 0.0085; this.k = 0; [this.x, this.z] = malla.userData.sitios[i]; }

  get punto() { return this.malla.localToWorld(new THREE.Vector3(this.x, -this.k * 0.07, this.z)); }

  get normal() { return new THREE.Vector3(0, -1, 0); }

  poner(k) { this.k = k; this.malla.userData.uno(this.i, k); }

  guardar() {}
}

const guardados = new Map(); // pieza -> tornillos, para que recuerden si quedaron flojos
export const olvidarTornillos = () => guardados.clear();

export function tornillosDe(mundo, id) {
  if (!guardados.has(id)) guardados.set(id, id === 'carter' ? delCarter(mundo) : buscar(mundo, id));
  return guardados.get(id);
}

const delCarter = (mundo) => { const m = mundo.piezas['pernos-carter'].malla; return m.userData.sitios.map((_, i) => new TornilloRepetido(m, i)); };

function buscar(mundo, id) {
  const p = mundo.piezas[id]; const e = ESPECIAL[id] || {}; const vista = new THREE.Vector3(...(p.vista || [0, 1, 0])).normalize(); const lista = [];
  const sumar = (malla, dato, n, ajeno) => lista.push(new Tornillo(malla, dato, afuera(p, dato, vista, n), ajeno));
  const de = (malla) => malla.geometry.userData.pernos || [];
  if (e.ninguno) return lista;
  if (!e.de || e.propios) for (const d of de(p.malla)) if (e.eje === undefined || d.d[e.eje]) sumar(p.malla, d, !e.de && e.n, false);
  if (e.de) {
    const otra = mundo.piezas[e.de]; const c = new THREE.Vector3();
    for (const q of e.en) { // el más cercano a cada punto
      const lejos = (d) => c.set(...d.c).add(otra.pos).distanceTo(new THREE.Vector3(...q));
      const d = [...de(otra.malla)].sort((a, b) => lejos(a) - lejos(b))[0];
      if (d) sumar(otra.malla, d, e.n, otra !== p);
    }
  }
  return lista;
}

// Hacia dónde mira la cabeza del tornillo
function afuera(p, { c, d, clase }, vista, fijo) {
  if (fijo) return new THREE.Vector3(...fijo);
  const n = new THREE.Vector3(...d); let lado;
  if (clase === 'abrazadera') lado = n.dot(vista);
  else {
    const i = d.indexOf(1);
    lado = p.giro && p.salida[i] ? p.salida[i] : Math.abs(vista.getComponent(i)) >= 0.3 ? vista.getComponent(i) : c[i];
  }
  return lado < 0 ? n.negate() : n;
}
