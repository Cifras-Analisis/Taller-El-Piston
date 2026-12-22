// Señal amarilla en pantalla: qué sigue, a cuántos metros y hacia dónde. Si el objetivo no se ve, se pega al borde.
import * as THREE from 'three';
import { h } from './dom.js';

const PUNTA = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 12L10 4v5H3v6h7v5z"/></svg>'; // apunta a la derecha
const v = new THREE.Vector3();

// Corre un letrero para que no tape las tarjetas ni los botones de arriba. (x, y): el centro de su borde de abajo. a: la mitad de su ancho
function apartar(x, y, a, { barra, estorban }) {
  const w = innerWidth; const b = barra?.getBoundingClientRect();
  const bajoLaBarra = () => { if (b && x + a > b.left && y - 46 < b.bottom) y = b.bottom + 50; };
  bajoLaBarra();
  for (const t of estorban) {
    if (t.hidden || !t.offsetWidth) continue;
    const r = t.getBoundingClientRect(); const izquierda = r.left < w / 2;
    if (x + a <= r.left || x - a >= r.right || y <= r.top - 6 || y - 46 >= r.bottom) continue;
    const lado = izquierda ? r.right + a : r.left - a;
    if (lado >= a && lado + a <= w) x = lado; else y = izquierda ? r.bottom + 50 : r.top - 8; // al lado no cabe: pasa por debajo o por encima
  }
  bajoLaBarra(); // al correrse a un lado pudo quedar detrás de los botones
  return [x, y];
}

// Letrero con la tecla E: aparece encima de lo que puedes tomar o usar desde donde estás.
export class Tecla {
  constructor(raiz, alTocar) {
    this.texto = h('strong'); this.el = h('button.teclaE', { type: 'button', hidden: true, onclick: alTocar }, h('kbd', {}, 'E'), this.texto); raiz.append(this.el);
    this.estorban = []; this.barra = null; // lo mismo que en la señal amarilla
  }

  poner(texto, sigue) {
    this.el.hidden = !texto; if (!texto) return;
    if (this.texto.textContent !== texto) { this.texto.textContent = texto; this.ancho = 0; }
    this.el.classList.toggle('sigue', sigue);
  }

  actualizar(cam, punto) {
    this.ancho ||= this.el.offsetWidth / 2 + 10; v.copy(punto).project(cam); if (v.z > 1) { this.el.hidden = true; return; }
    const [x, y] = apartar(Math.min(innerWidth - this.ancho, Math.max(this.ancho, ((v.x + 1) / 2) * innerWidth)), Math.min(innerHeight - 160, Math.max(76, ((1 - v.y) / 2) * innerHeight - 8)), this.ancho, this);
    this.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
  }
}

export class Marcador {
  // alTocar: qué hacer al dar clic (el mecánico va solo hasta allá)
  constructor(raiz, alTocar) {
    this.flecha = h('i', { html: PUNTA });
    this.texto = h('strong'); this.lejos = h('span');
    this.el = h('button.marcador', { type: 'button', hidden: true, title: 'Lo que sigue (Espacio)', onclick: alTocar }, this.flecha, this.texto, this.lejos);
    raiz.append(this.el);
    this.estorban = []; // tarjetas que no debe tapar
    this.barra = null;  // botones de arriba: la señal pasa por debajo
  }

  // punto: lugar del mundo que se señala. metros: cuánto falta caminar.
  poner(texto, metros) {
    const m = metros < 1 ? '' : `${Math.round(metros)} m`;
    if (this.texto.textContent !== texto) { this.texto.textContent = texto; this.ancho = 0; }
    if (this.lejos.textContent !== m) { this.lejos.textContent = m; this.ancho = 0; }
  }

  ver(si) { if (this.el.hidden === si) { this.el.hidden = !si; this.ancho = 0; } }

  actualizar(cam, punto) {
    if (this.el.hidden) return;
    if (!this.ancho) this.ancho = this.el.offsetWidth / 2;
    const w = innerWidth; const alto = innerHeight; const a = this.ancho + 12;
    v.copy(punto).project(cam);
    let dx = (v.x * w) / 2; let dy = (-v.y * alto) / 2;
    if (v.z > 1) { const n = w / (Math.hypot(dx, dy) || 1); dx *= -n; dy = Math.abs(dy * n); } // está detrás de la cámara
    const X = w / 2 + dx; const Y = alto / 2 + dy - 10; // a dónde apunta
    const [x, y] = apartar(Math.min(w - a, Math.max(a, X)), Math.min(alto - 150, Math.max(72, Y)), a, this);
    const encima = Math.abs(x - X) < 2 && Math.abs(y - Y) < 2;
    this.el.classList.toggle('encima', encima);
    this.flecha.style.transform = `rotate(${encima ? 90 : (Math.atan2(Y - y + 22, X - x) * 180) / Math.PI}deg)`;
    this.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
  }
}
