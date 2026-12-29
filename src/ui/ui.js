// Interfaz del taller: orden de trabajo, cinturón, tarjeta de pieza y avisos.
import { h, vaciar, iconos } from './dom.js';
import { aparato, preguntarMedida, explicarMedida, parrafo, verMedidas, pideTorque, textoTorque } from './lectura.js';
import { Dialogos } from './dialogos.js';
import { verAjustes } from './ajustes.js';
import { crearMenu } from './menu.js';
import { Circuito } from './circuito.js';
import { Cabina } from './cabina.js';
import { Marcador, Tecla } from './marcador.js';
import { Mensajes } from './mensajes.js';
import { miniatura } from './fotos.js';
import { verGrados } from './grados.js';
import { GuiaGestos } from './gestos.js';
import { datos, guardar } from '../nucleo/guardado.js';
import { animar, esperar } from '../nucleo/animacion.js';
import { son, volumenEfectos } from '../nucleo/sonido.js';
import { musica } from '../nucleo/musica.js';
import piezas from '../datos/piezas.json';
import herramientas from '../datos/herramientas.json';
import repuestos from '../datos/repuestos.json';

const ETAPAS = [['inspeccion', 'Revisar'], ['hipotesis', 'Diagnosticar'], ['reparacion', 'Reparar'], ['prueba', 'Probar']];
const LIBRE = { viaje: 'Súbete y lleva la camioneta al taller', reparacion: 'Haz la reparación en el orden correcto', prueba: 'Haz la prueba final' };
const DEL_ACEITE = ['varilla', 'tapa-aceite', 'filtro-aceite']; // en estas tarjetas se explican los grados
const objeto = (id) => herramientas[id] || repuestos[id];
const AYUDA = 'W A S D: caminar · E: tomar o usar · Q, E sostenida, flechas o dos dedos: girar la vista · Pellizco o rueda: acercar · Espacio: lo que sigue';

export class Ui {
  constructor(raiz, casos) {
    this.casos = casos;
    this.minis = {};
    this.orden = h('section.orden', { 'aria-label': 'Orden de trabajo' });
    this.nota = h('section.nota', { hidden: true, 'aria-live': 'polite' });
    this.ficha = h('section.ficha', { hidden: true, 'aria-label': 'Pieza' });
    this.cinto = h('div.cinturon', { 'aria-label': 'Cinturón de herramientas' });
    this.et = h('div.etiqueta', { hidden: true });
    this.ayuda = h('p.ayuda', {}, AYUDA);
    const icono = (n, t, fn) => h('button.icono', { type: 'button', title: t, 'aria-label': t, html: iconos[n], onclick: () => { son.clic(); fn(); } });
    this.bSon = icono(datos.ajustes.silencio ? 'silencio' : 'sonido', 'Silenciar', () => this.silenciar());
    this.bLejos = h('button.secundario', { type: 'button', hidden: true, onclick: () => this.juego.alejar() }, 'Alejarse');
    this.bMotor = icono('motor', 'Ver el motor (V)', () => this.juego.verMotor());
    this.bSalir = icono('salir', 'Salir al menú', () => this.salir());
    const barra = h('div.barra', {}, this.bLejos, this.bMotor, this.bSon,
      icono('ajustes', 'Ajustes', () => verAjustes(this.dialogos, (q) => this.alAjustar(q), Boolean(this.juego.partida))), this.bSalir);
    this.izquierda = h('div.izquierda', {}, this.orden, this.nota);
    this.taller = h('div.taller', { hidden: true }, this.izquierda, this.ficha,
      h('div.abajo', {}, this.cinto, this.ayuda), this.et);
    this.contenido = h('div', {});
    raiz.append(this.taller, this.contenido, barra);
    this.circ = new Circuito(raiz);
    this.marcador = new Marcador(this.taller, () => this.juego.irAlObjetivo());
    this.tecla = new Tecla(this.taller, () => this.juego.alcance.usar());
    for (const t of [this.marcador, this.tecla]) { t.estorban = [this.izquierda, this.ficha]; t.barra = barra; }
    addEventListener('resize', () => this.despejar());
    this.mensajes = new Mensajes(this.taller, (si) => { this.taller.classList.toggle('conMensaje', si); if (si) this.et.hidden = true; this.despejar(); });
    this.cabina = new Cabina(this.taller, this.mensajes);
    this.gestos = new GuiaGestos(this.taller, () => { son.clic(); this.juego.gestos.ceder(); });
    this.telon = h('div.fundido', {});
    raiz.append(this.telon);
    this.dialogos = new Dialogos(raiz); this.circ.dialogos = this.dialogos;
  }

  // ---------- Pantallas ----------
  irAMenu() {
    this.taller.hidden = true; this.cabina.cerrar(); this.telon.style.opacity = 0;
    this.bMotor.hidden = true; this.bSalir.hidden = true; this.bLejos.hidden = true;
    this.circ.cerrar(); this.dialogos.cerrar(); this.mensajes.cancelar();
    crearMenu(this, this.contenido);
  }

  irATaller() {
    vaciar(this.contenido);
    this.taller.hidden = false; this.bSalir.hidden = false;
    this.nota.hidden = true; this.mensajes.cancelar(); this.trabajando(false);
  }

  salir() {
    const d = this.dialogos;
    d.abrir(h('h2', {}, '¿Salir del trabajo?'), h('p', {}, `${this.juego.partida.guiada ? 'Este trabajo empieza de cero la próxima vez.' : 'La próxima vez sale otro trabajo al azar.'} Tu XP y tus estrellas se conservan.`),
      h('div.acciones', {}, d.boton('Seguir aquí', () => d.cerrar(), 'secundario'), d.boton('Salir', () => { d.cerrar(); this.juego.menu(); })));
  }

  silenciar() {
    datos.ajustes.silencio = !datos.ajustes.silencio; guardar();
    this.bSon.innerHTML = iconos[datos.ajustes.silencio ? 'silencio' : 'sonido'];
    volumenEfectos(); musica.volumen();
  }

  // Con una ventana o un mensaje a la vista, el juego espera.
  modalAbierto() { return this.dialogos.abierto || this.mensajes.abierto; }

  // Botones de arriba: 'Alejarse' al mirar una pieza y 'Ver el motor' solo con el capó abierto.
  modoEnfoque(si) {
    const j = this.juego; const t = Boolean(j?.partida) && !j.manejo?.activo;
    this.bLejos.hidden = !si || !t; this.bMotor.hidden = si || !t || !j.mundo.motor.visible;
  }

  trabajando(si) { this.taller.classList.toggle('trabajando', si); this.despejar(); }

  // En ventanas angostas corre la vista: la pieza queda en el espacio libre, entre las tarjetas.
  despejar() {
    const camara = this.juego?.camara; if (!camara) return;
    const { el } = this.mensajes; if (this.mensajes.abierto && el.classList.contains('mide')) { camara.despejar(0, -Math.min(innerHeight * 0.3, (el.offsetHeight + 20) / 2)); return; } // lo que mides queda por encima del cuadro
    const f = this.ficha.getBoundingClientRect(); const w = innerWidth; const alto = innerHeight;
    if (!f.width || w > 1080) { camara.despejar(0, 0); return; }
    camara.despejar((this.izquierda.getBoundingClientRect().right + w) / 2 - w / 2, (64 + f.top) / 2 - alto / 2);
  }

  // ---------- Orden de trabajo ----------
  hud(p, g, guiado, cinturon) {
    const i = ETAPAS.findIndex(([f]) => f === p.fase);
    const a = p.avance();
    const meta = g.tarea && (g.tarea.titulo || g.tarea.accion);
    const toca = p.guiada && g.diagnostico; // sin guía el botón dice que ya se puede, pero no que ya viste la falla
    const puede = toca || (!p.guiada && ['inspeccion', 'hipotesis'].includes(p.fase) && p.puedeDiagnosticar());
    let detalle = '';
    if (guiado && meta && g.texto !== meta) detalle = `Para: ${meta.toLowerCase()}`;
    else if (guiado && g.tarea?.herramienta) detalle = `Con: ${herramientas[g.tarea.herramienta].nombre}`;
    vaciar(this.orden,
      h('h2', {}, p.guiada ? p.trabajo.titulo : 'Prueba sin guía'),
      h('ol.etapas', {}, ETAPAS.map(([, t], k) => h('li', { class: p.fase === 'fin' || k < i ? 'hecha' : k === i ? 'actual' : '' }, t))),
      h('p.objetivo', {}, p.fase === 'fin' ? 'Trabajo terminado' : guiado ? g.texto : (p.fase === 'inspeccion' ? p.caso.objetivo : LIBRE[p.fase]) || g.texto),
      detalle && h('p.tenue', {}, detalle),
      a.total > 0 && h('div.progreso', { role: 'progressbar', 'aria-valuenow': a.hechos, 'aria-valuemax': a.total }, h('i', { style: `width:${(a.hechos / a.total) * 100}%` })),
      !['cliente', 'viaje', 'fin'].includes(p.fase) && h('div.acciones', {},
        h(toca ? 'button.principal.late' : 'button.secundario', { type: 'button', onclick: () => { son.clic(); this.juego.diagnosticar(); } }, puede ? 'Diagnosticar' : 'Libreta'),
        h('button.secundario', { type: 'button', title: 'Todas las medidas del carro y qué pasa si quedan mal', onclick: () => { son.clic(); verMedidas(this.dialogos); } }, 'Medidas'),
        !p.guiada && h('button.secundario', { type: 'button', onclick: () => this.juego.pista() }, 'Pista (−15 XP)')));
    this.#cinturon(cinturon, guiado && g.tarea?.herramienta);
  }

  // pide: la herramienta que necesita el paso que sigue. Late hasta que la escojas.
  #cinturon(c, pide) {
    vaciar(this.cinto, Array.from({ length: c.maximo }, (_, i) => {
      const id = c.items[i];
      if (!id) return h('div.hueco', {}, String(i + 1));
      const d = objeto(id); const activo = id === c.activo;
      return h(activo ? 'div.hueco.lleno.activo' : id === pide ? 'div.hueco.lleno.pide' : 'div.hueco.lleno', {},
        h('button.usar', { type: 'button', title: `${d.nombre}. ${d.uso}`, 'aria-pressed': String(activo), onclick: () => { son.clic(); c.elegir(activo ? null : id); } }, h('img', { src: this.minis[id], alt: '' }), h('span', {}, d.nombre)),
        h('button.soltar', { type: 'button', title: 'Devolver a su sitio', 'aria-label': `Devolver ${d.nombre}`, html: iconos.cerrar, onclick: () => { son.tomar(); c.devolver(id); } }));
    }));
    if (!this.ficha.hidden && this.fichaId) this.tarjeta(this.fichaId, this.juego.partida);
  }

  // ---------- Tarjeta de pieza ----------
  fichaDe(id) { return !this.ficha.hidden && Boolean(id) && this.fichaId === id; }

  tarjeta(id, p) {
    this.fichaId = id;
    this.ficha.hidden = !id;
    if (!id) { this.despejar(); return; }
    const d = piezas[id]; const c = this.juego.cinturon;
    const acciones = p.accionesDe(id);
    const mano = c.activo ? objeto(c.activo).nombre : 'nada'; const sigue = p.guia(c).tarea?.id;
    const notas = p.fase === 'inspeccion' || p.fase === 'hipotesis' ? p.notaDe(id) : [];
    vaciar(this.ficha,
      h('button.cerrar', { type: 'button', 'aria-label': 'Cerrar', html: iconos.cerrar, onclick: () => this.tarjeta(null) }),
      h('h2', {}, d.nombre), h('div.quees', {}, h('p', {}, d.funcion), miniatura(this.dialogos, d.fotos)),
      acciones.length > 0 && h('div.usarAqui', {}, h('p.tenue', {}, `En la mano: ${mano}`), acciones.map((t) => { const toca = p.guiada && t.id === sigue && p.lista(t, c); return h('button.principal', { type: 'button', onclick: () => (toca ? this.juego.seguir(t) : this.juego.intentar(t)) }, t.accion, toca && h('kbd', {}, 'Espacio')); })),
      !acciones.length && p.fase === 'reparacion' && h('p.tenue', {}, 'En este trabajo no hay nada más que hacerle a esta pieza.'),
      notas.map((n) => h('p.hallado', {}, n)),
      this.#saber('Cómo funciona', !acciones.length, d.explica && h('p', {}, d.explica), parrafo('Si falla', d.falla), DEL_ACEITE.includes(id) && h('button.enlace', { type: 'button', onclick: () => { son.clic(); verGrados(this.dialogos); } }, '¿Qué significa 15W-40?')),
      this.#saber('Cómo reconocerla', false, d.reconoce && h('p', {}, d.reconoce)),
      this.#saber('Cómo se quita', !acciones.length && !d.explica, d.como && h('p', {}, d.como), d.sinMotor && h('p.motorficha', {}, d.sinMotor)));
    this.despejar();
  }

  // Renglón de la tarjeta que se abre. Al abrir uno se cierra el otro, para que la tarjeta no crezca
  #saber(titulo, abierto, ...textos) { return textos.some(Boolean) && h('details', { name: 'ficha', open: abierto, ontoggle: () => this.despejar() }, h('summary', {}, titulo), textos); }

  // ---------- Mensajes, notas y etiqueta ----------
  // Muestra un texto y espera a que lo pasen con Continuar o Espacio.
  decir(texto, opciones) { return this.mensajes.decir(texto, opciones); }

  // Resultado de una tarea. Después de leerlo queda anotado a la izquierda. mas: lo que se explica solo en el cuadro grande
  async contar(titulo, texto, { tipo, extra = () => [], mas = [], sigue, clase } = {}) {
    await this.decir([texto, ...mas, sigue], { titulo, tipo, clase, extra: extra() });
    this.nota.hidden = false; this.nota.className = tipo === 'clave' ? 'nota clave' : 'nota';
    vaciar(this.nota, h('h3', {}, titulo), extra(), h('p', {}, texto));
  }

  // Lo que encontraste al revisar una pieza. Si es de medir, primero dices cómo está; después se explica.
  async hallazgo(t, p) {
    const { partida } = this.juego; const ya = p.guiada && p.yaVisteLaFalla() && !p.avisado; p.avisado ||= ya;
    if (t.medida) await preguntarMedida(this.mensajes, t);
    if (this.juego.partida !== partida) return;
    await this.contar(t.accion, t.texto, {
      tipo: t.hallazgo ? 'clave' : p.fase === 'inspeccion' || p.fase === 'hipotesis' ? 'info' : 'bien', sigue: ya && 'Ya tienes suficientes pistas: abre el diagnóstico.', clase: t.medida && 'mide',
      mas: [parrafo('Qué significa', t.significa), t.medida && explicarMedida(t), miniatura(this.dialogos, t.fotos, 'renglon', 'Así se ve en la vida real')], extra: () => (t.medida ? aparato(t.medida, t.lee, t.sucio) : []),
    });
  }

  // Por qué se hace el paso que acabas de terminar
  paso(t, sigue) {
    const pide = pideTorque(t); const torque = pide && (t.torque || t.herramienta === 'torquimetro') ? textoTorque(pide) : t.torque;
    return this.contar(t.titulo, t.porque, { tipo: 'bien', sigue, extra: () => [torque && h('p.manual', {}, `Torque: ${torque}`)] });
  }

  nombreDe(d) { return d.clase === 'cliente' ? this.juego.partida.trabajo.cliente.nombre : d.clase === 'carroceria' ? 'Acercarse al motor' : (piezas[d.id] || objeto(d.id)).nombre; }

  // Letrero de la tecla E sobre lo que tienes al alcance. sigue: es lo que señala la guía
  tomar(cosa, cam, punto, sigue) { this.tecla.poner(cosa?.texto, sigue); if (cosa) this.tecla.actualizar(cam, punto); }

  // Renglón de abajo: las teclas de siempre o, si hace falta, qué hacer para acercarse
  consejo(texto) {
    const t = texto || AYUDA; if (this.ayuda.textContent === t) return;
    this.ayuda.textContent = t; this.ayuda.classList.toggle('fuerte', Boolean(texto));
  }

  // Tocó algo que está lejos: la señal y el consejo laten para mostrar que hay que caminar
  insistir() { son.lejos(); for (const e of [this.ayuda, this.marcador.el]) { e.classList.remove('llama'); void e.offsetWidth; e.classList.add('llama'); } }

  etiqueta(d, e) {
    this.et.hidden = !d;
    if (!d) return;
    const n = this.nombreDe(d);
    this.et.textContent = d.fantasma ? `Falta: ${n}` : n;
    this.et.style.transform = `translate(${Math.min(e.clientX + 16, innerWidth - 220)}px, ${e.clientY + 14}px)`;
  }

  // Oscurece o aclara la pantalla para cambiar de lugar.
  async fundir(si, texto = '') {
    this.telon.textContent = si ? texto : this.telon.textContent;
    await animar(si ? 0.5 : 0.7, (t) => { this.telon.style.opacity = si ? t : 1 - t; });
    if (si) await esperar(texto ? 0.9 : 0.1);
  }

  cliente(p, f) { this.dialogos.cliente(p, f); }

  diagnostico(p, f) { this.dialogos.diagnostico(p, f); }

  plan(p, f) { this.dialogos.plan(p, f); }

  async circuito(id, s, juego) {
    this.taller.classList.add('conCircuito');
    await this.circ.abrir(id, s, juego);
    this.taller.classList.remove('conCircuito');
  }

  enCuadro(cam) { this.circ.actualizar(cam); }
}
