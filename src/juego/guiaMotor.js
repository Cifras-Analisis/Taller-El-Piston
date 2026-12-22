// Guía animada: cómo se saca (y se vuelve a montar) el motor con grúa.
import * as THREE from 'three';
import { h, vaciar } from '../ui/dom.js';
import { seguir } from '../ui/continuar.js';
import { animar } from '../nucleo/animacion.js';
import { Constructor, A } from '../nucleo/constructor.js';
import { son } from '../nucleo/sonido.js';
import { MOTOR_X } from '../mundo/medidas.js';
import datosGuia from '../datos/guia-motor.json';

const LARGO = 1.61; const ANG0 = 0.302; // geometría de la pluma de la grúa

export function abrirGuiaMotor(ui) {
  const { juego } = ui; const { mundo } = juego; const { grua } = mundo;
  const pasos = datosGuia.pasos;
  let n = 0; let ocupado = false;
  juego.guiaActiva = true;
  juego.personaje.pos.set(2.3, 0, 2.2); juego.personaje.mirarA(1.4, 0);
  juego.camara.maximo = 5.5;
  juego.camara.enfocar(mundo.motor, [0.75, 0.75, -1.1], 4);

  // Cadena del gancho a los izajes del motor
  const c = new Constructor();
  for (const x of [-0.24, 0.24]) c.barra([x, 1.0, 0.1], [0, 1.72, 0], 0.012, 0.012, A.acero);
  c.barra([0, 1.72, 0], [0, 2.18, 0], 0.012, 0.012, A.acero);
  c.aro(0.03, 0.01, A.rojo, [0, 1.74, 0], 'z', 12);
  const cadena = c.malla();
  cadena.visible = false;
  mundo.motor.add(cadena);
  const origen = grua.position.clone();
  const frente = MOTOR_X + 1.3;

  const quitar = (ids) => (t) => {
    for (const id of ids) {
      const p = mundo.piezas[id]; const s = p.salida || [0, 0.3, 0];
      p.malla.position.set(p.pos.x + s[0] * t * 1.5, p.pos.y + s[1] * t * 1.5, p.pos.z + s[2] * t * 1.5);
      p.malla.visible = t < 0.98;
    }
  };
  const gruas = {
    enganchar: (t) => { grua.position.lerpVectors(origen, new THREE.Vector3(frente, 0, 0), t); cadena.visible = t > 0.95; },
    tensar: (t) => { mundo.motor.position.y = 0.02 * t; },
    sacar: (t) => {
      const sube = Math.min(1, t / 0.55); const sale = Math.max(0, (t - 0.55) / 0.45);
      const ang = ANG0 + 0.62 * sube;
      grua.userData.pluma.rotation.z = -(ang - ANG0);
      const dy = LARGO * (Math.sin(ang) - Math.sin(ANG0));
      const dx = LARGO * (Math.cos(ANG0) - Math.cos(ang)); // la punta se acerca al mástil
      mundo.motor.position.set(MOTOR_X + sale * 2.1, 0.02 + dy, 0);
      grua.position.x = frente - dx + sale * 2.1;
    },
  };

  const ir = async (d) => {
    const i = d > 0 ? n : n - 1;
    if (ocupado || i < 0 || i >= pasos.length) return;
    ocupado = true;
    const p = pasos[i];
    if (p.grua) son.elevador(1.4); else son.ratchet(0.7);
    const f = p.grua ? gruas[p.grua] : quitar(p.quita);
    await animar(p.grua === 'sacar' ? 3.2 : 1.2, (t) => f(d > 0 ? t : 1 - t));
    n += d; ocupado = false;
    if (juego.guiaActiva) pintar();
  };

  const salir = () => {
    juego.guiaActiva = false; juego.camara.maximo = 0;
    cadena.removeFromParent(); cadena.geometry.dispose();
    juego.menu();
  };
  const lista = (t, l) => h('div', {}, h('h3', {}, t), h('ul', {}, l.map((x) => h('li', {}, x))));

  function pintar() {
    const p = pasos[n];
    vaciar(ui.contenido, h('section.guia', {},
      h('h2', {}, datosGuia.titulo),
      n === 0 && h('div.dos', {}, lista('Sí se saca para', datosGuia.cuandoSi), lista('No hace falta para', datosGuia.cuandoNo)),
      p ? h('div.pasoguia', {}, h('p.sobre', {}, `Paso ${n + 1} de ${pasos.length}`), h('h3', {}, p.titulo), h('p', {}, p.texto))
        : h('div.pasoguia', {}, h('h3', {}, 'Motor afuera'), h('p', {}, datosGuia.montaje)),
      h('p.tenue', {}, datosGuia.nota),
      h('div.acciones', {},
        h('button.secundario', { type: 'button', onclick: salir }, 'Salir'),
        n > 0 && h('button.secundario', { type: 'button', onclick: () => ir(-1) }, 'Devolver un paso'),
        p && seguir('Hacer este paso', () => ir(1)))));
  }
  pintar();
}
