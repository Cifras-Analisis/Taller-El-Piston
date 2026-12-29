// Ventanas: cliente, diagnóstico, plan, quiz y resultado.
import { h, vaciar, mezclar, iconos } from './dom.js';
import { graduar } from './lectura.js';
import { purga, tension, valvulas, termostato } from './minijuegos.js';
import { seguir } from './continuar.js';
import { son } from '../nucleo/sonido.js';
import { nivel } from '../juego/progreso.js';

export class Dialogos {
  constructor(raiz) {
    this.capa = h('div.capa', { hidden: true });
    raiz.append(this.capa);
  }

  get abierto() { return !this.capa.hidden; }

  abrir(...hijos) {
    const caja = h('div.dialogo', { role: 'dialog', 'aria-modal': 'true', tabindex: '-1' }, hijos);
    vaciar(this.capa, caja);
    this.capa.hidden = false;
    caja.focus();
    return caja;
  }

  cerrar() { this.capa.hidden = true; vaciar(this.capa); }

  boton(texto, fn, clase = 'principal', mini) { return h(`button.${clase}`, { type: 'button', 'data-mini': mini, onclick: () => { son.clic(); fn(); } }, texto); }

  mensaje(titulo, texto) {
    this.abrir(h('h2', {}, titulo), h('p', {}, texto), h('div.acciones', {}, seguir('Continuar', () => this.cerrar())));
  }

  cliente(p, listo) {
    const c = p.trabajo.cliente;
    this.abrir(
      h('p.sobre', {}, p.fase === 'cliente' ? 'Te llamaron desde la vía' : 'Orden de trabajo'),
      h('h2', {}, c.nombre),
      h('p.voz', {}, c.texto),
      h('h3', {}, 'Síntomas'),
      h('ul', {}, p.trabajo.sintomas.map((s) => h('li', {}, s))),
      h('p.tenue', {}, p.caso.vehiculo),
      h('div.acciones', {}, seguir(p.fase !== 'cliente' ? 'Seguir trabajando' : p.mundo.enCaso ? 'Empezar a revisar' : 'Llevarla al taller', () => { this.cerrar(); listo(); })),
    );
  }

  diagnostico(p, elegir) {
    const puede = p.fase === 'hipotesis';
    const { obligatorias, minimo } = p.caso.inspeccion;
    const hechas = p.puntos.filter((x) => p.hechos.has(x.id));
    const faltan = p.puntos.filter((x) => obligatorias.includes(x.id) && !p.hechos.has(x.id)).map((x) => x.accion.toLowerCase());
    const aviso = h('p.respuesta', { 'aria-live': 'polite' });
    const opciones = puede && h('div.opciones', {}, Object.entries(p.caso.hipotesis).map(([id, x]) => {
      const b = h('button.opcion', { type: 'button', disabled: p.descartadas.has(id), onclick: () => {
        if (elegir(id)) return;
        b.disabled = true;
        aviso.textContent = `No es. ${p.trabajo.explicaHipotesis[id]}`;
      } }, h('strong', {}, x.nombre), h('span', {}, x.pista));
      return b;
    }));
    const restan = Math.max(1, minimo - hechas.length);
    this.abrir(
      h('p.sobre', {}, 'Libreta'),
      h('h2', {}, puede ? p.caso.pregunta : 'Lo que has revisado'),
      hechas.length ? h('ul.notas', {}, p.notas.map((n) => h('li', { class: n.clave ? 'clave' : '' }, n.texto, n.significa && h('span.tenue', {}, ` ${n.significa}`)))) : h('p', {}, 'Todavía no hay notas. Toca las piezas para revisarlas.'),
      opciones,
      aviso,
      p.fase === 'inspeccion' && h('p.tenue', {}, faltan.length ? `Para diagnosticar falta: ${faltan.join(', ')}.` : `Revisa ${restan} ${restan === 1 ? 'punto' : 'puntos'} más para diagnosticar.`),
      p.fase !== 'inspeccion' && !puede && h('p.tenue', {}, `Causa: ${p.caso.hipotesis[p.trabajo.causa].nombre}.`),
      h('div.acciones', {}, puede ? this.boton('Cerrar', () => this.cerrar(), 'secundario') : seguir('Continuar', () => this.cerrar())),
    );
  }

  plan(p, listo) {
    const t = p.trabajo; const m = t.motorFuera;
    this.abrir(
      h('p.sobre', {}, 'Diagnóstico correcto'),
      h('h2', {}, p.caso.hipotesis[t.causa].nombre),
      h('div.motor', {}, h('strong', {}, '¿Hay que sacar el motor?'), h('b', { class: m.necesario ? 'si' : 'no' }, m.necesario ? 'SÍ' : 'NO'), h('p', {}, `${m.resumen} ${m.detalle}`)),
      t.llevar && h('p.logro', {}, h('strong', {}, 'El mismo conductor puede arreglarlo a la orilla. '), `Lleva en el carro: ${t.llevar.join(', ').toLowerCase().replace('acpm', 'ACPM')}.`),
      t.enCasa && h('p.logro', {}, h('strong', {}, 'Es un arreglo de emergencia. '), t.enCasa),
      h('div.dos', {},
        h('div', {}, h('h3', {}, t.motorFuera.titulo || 'Se retira'), h('ul', {}, m.seRetira.map((x) => h('li', {}, x)))),
        h('div', {}, h('h3', {}, 'Seguridad en la vida real'), h('ul', {}, t.seguridad.map((x) => h('li', {}, x))))),
      h('div.acciones', {}, seguir('Empezar la reparación', () => { this.cerrar(); listo(); })),
    );
  }

  // Pasos que se hacen con las manos: ver minijuegos.js
  purga(t) { return purga(this, t); }

  tension(t) { return tension(this, t); }

  valvulas(t) { return valvulas(this, t); }

  termostato(t) { return termostato(this, t); }

  graduar(t) { return graduar(this, t); }

  // Quiz: devuelve cuántas respondió bien.
  quiz(titulo, preguntas, alResponder) {
    return new Promise((listo) => {
      let i = 0; let bien = 0;
      const mostrar = () => {
        const q = preguntas[i];
        const correcta = q.o[q.c];
        const res = h('div.respuesta', { 'aria-live': 'polite' });
        const botones = mezclar(q.o).map((o) => h('button.opcion', { type: 'button', onclick: (e) => {
          const ok = o === correcta;
          bien += ok ? 1 : 0;
          (ok ? son.bien : son.error)();
          alResponder?.(q, ok);
          botones.forEach((b) => { b.disabled = true; if (b.textContent === correcta) b.classList.add('bien'); });
          if (!ok) e.currentTarget.classList.add('mal');
          vaciar(res, h('p', {}, h('strong', {}, ok ? 'Correcto. ' : 'No es esa. '), q.e));
          const sig = seguir(i + 1 < preguntas.length ? 'Siguiente' : 'Terminar', () => { i++; if (i < preguntas.length) mostrar(); else { this.cerrar(); listo(bien); } });
          caja.append(h('div.acciones', {}, sig)); sig.focus();
        } }, o));
        const caja = this.abrir(h('p.sobre', {}, `${titulo} · ${i + 1} de ${preguntas.length}`), h('h2', {}, q.p), h('div.opciones', {}, botones), res);
      };
      mostrar();
    });
  }

  // prueba: fue un trabajo al azar, sin guía. seAbre: con este se abrió esa prueba
  resultado(r) {
    const cierra = (fn) => () => { this.cerrar(); fn(); };
    const e = (si, texto) => h('div', { class: si ? 'estrella' : 'estrella apagada' }, h('i', { html: iconos.estrella }), h('span', {}, texto));
    this.abrir(
      h('p.sobre', {}, r.prueba ? 'Prueba sin guía' : 'Trabajo entregado'), h('h2', {}, r.trabajo.titulo),
      h('p.voz', {}, r.trabajo.cliente.gracias),
      h('div.estrellas', {}, e(true, 'Terminado'), e(r.estrellas.precision, 'Precisión'), e(r.estrellas.orden, 'Orden')),
      r.aviso && h('p.logro', {}, h('strong', {}, `${r.aviso[0]} `), r.aviso[1]),
      h('table', {}, h('tbody', {}, r.filas.map(([a, b]) => h('tr', {}, h('td', {}, a), h('td', {}, b))), h('tr.total', {}, h('td', {}, 'Total'), h('td', {}, `${r.xp} XP`)))),
      r.subio && h('p.logro', {}, `¡Subiste de nivel! Ahora eres ${nivel().nombre}.`),
      r.nuevas.length > 0 && h('h3', {}, 'Insignias nuevas'),
      r.nuevas.length > 0 && h('div.insignias', {}, r.nuevas.map((i) => h('div.insignia', {}, h('strong', {}, i.nombre), h('span', {}, i.texto)))),
      r.prueba ? h('div.acciones', {}, this.boton('Volver al taller', cierra(r.salir), 'secundario'), seguir('Otro al azar', cierra(r.otro)))
        : h('div.acciones', {}, this.boton('Repetir', cierra(r.repetir), 'secundario'), r.seAbre && this.boton('Empezar la prueba', cierra(r.otro), 'secundario'), seguir('Volver al taller', cierra(r.salir))),
    );
  }
}
