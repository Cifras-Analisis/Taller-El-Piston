// Controla la escena: movimiento, clics, cámara y el ciclo de cada trabajo.
import * as THREE from 'three';
import { Camara } from '../nucleo/camara.js';
import { son } from '../nucleo/sonido.js';
import { musica } from '../nucleo/musica.js';
import { animar, cancelarAnimaciones } from '../nucleo/animacion.js';
import { mat, desvanecer } from '../nucleo/materiales.js';
import { datos } from '../nucleo/guardado.js';
import { Mundo } from '../mundo/mundo.js';
import { Personaje } from '../mundo/personaje.js';
import { Flujo } from '../mundo/efectos.js';
import { LUGARES as P, LIMITES, LIMITES_VIA } from '../mundo/medidas.js';
import { Cinturon } from './cinturon.js';
import { Partida } from './partida.js';
import { ejecutar } from './acciones.js';
import { Manejo } from './manejo.js';
import { razonGrua } from './grua.js';
import { cerrarTrabajo } from './cierre.js';
import { sortear } from './sinGuia.js';
import { surtido } from './pasos.js';
import { Gestos } from './gestos.js';
import { Alcance } from './alcance.js';
import { Manos } from './manos.js';
import { levantarCapo, conElevador } from './oficios.js';
import herramientas from '../datos/herramientas.json';
import repuestos from '../datos/repuestos.json';
import sistemas from '../datos/sistemas.json';

const FRENTE = [0.75, 0.75, -1];
const ARRIBA = new THREE.Vector3(0, 1, 0);
const CAJA = new THREE.Box3();
const CABEZA = new THREE.Vector3();

export class Juego {
  constructor(escena, lienzo, ui) {
    this.ui = ui; ui.juego = this;
    this.lienzo = lienzo;
    this.mundo = new Mundo(escena);
    this.personaje = new Personaje(escena, this.mundo.letreros);
    this.camara = new Camara(lienzo);
    this.cinturon = new Cinturon(this.mundo, this.personaje);
    this.cinturon.alCambiar = () => this.refrescar();
    this.manejo = new Manejo(this);
    this.gestos = new Gestos(this); // lee el ratón o las teclas
    this.manos = new Manos(this);   // y lo vuelve trabajo en el 3D
    this.alcance = new Alcance(this); // qué se puede tomar desde donde estás parado
    this.flujos = Object.fromEntries(Object.entries(sistemas).map(([k, s]) => [k, new Flujo(s, this.mundo.motor)]));
    this.partida = null;
    this.ocupado = false;
    this.teclas = new Set();  // WASD: caminar o manejar
    this.flechas = new Set(); // flechas, Q y E: girar la vista
    this.ancla = new THREE.Object3D();
    this.rayo = new THREE.Raycaster();
    this.puntero = new THREE.Vector2();
    this.punteroNuevo = false;
    this.rayosX = false;
    this.#eventos();
    this.menu();
  }

  // ---------- Pantallas ----------
  menu() {
    this.turno = (this.turno || 0) + 1; // cancela acciones viejas
    this.partida = null; this.ocupado = false; this.foco = null; this.objetivo = null; this.alcance.marcada = null;
    this.#soltarTodo();
    son.motor(false); son.rodar(0); musica.agachar(false);
    this.verCircuito(null);
    this.cinturon.vaciar();
    this.mundo.reiniciar();
    this.personaje.pos.set(3.1, 0, -1.7); this.personaje.dir = 0.9; this.personaje.pose = 'quieto'; this.personaje.ponerEpp(false);
    this.camara.limites = LIMITES;
    this.camara.menu();
    this.camara.panel(440);
    musica.poner('menu');
    this.ui.irAMenu();
  }

  // Deja a medias lo que se estuviera haciendo. Quien lo esperaba ya no sigue.
  #soltarTodo() { this.personaje.cancelar(); this.gestos.cancelar(); cancelarAnimaciones(); this.manejo.cancelar(); this.manos.terminar(); this.llenado = null; }

  // Todos los trabajos empiezan en la berma: la camioneta varada y el cliente al lado.
  empezar(caso, trabajo, guiada = true) {
    this.turno++;
    this.#soltarTodo();
    this.ocupado = false; this.circuito = null; this.alcance.marcada = null;
    this.cinturon.vaciar();
    this.mundo.reiniciar();
    if (caso.escenario === 'carretera') { this.mundo.preparar(caso, surtido(caso)); this.cinturon.anotarCasas(); } else this.mundo.escenario('carretera', false);
    this.mundo.averiar(trabajo.inicio);
    this.mundo.abrirCapo(0);
    const ropa = [trabajo.cliente.figura, caso.orden + caso.trabajos.indexOf(trabajo)];
    this.mundo.cliente.vestir(...ropa); this.mundo.ocupantes.subir(...ropa);
    this.partida = new Partida(caso, trabajo, guiada, this.mundo);
    this.#nivelar();
    if (caso.mugre) this.mundo.efectos.mugre.visible = true; // la fuga se ve después de lavar y prender
    else this.mundo.efectos.mostrarFuga(trabajo.fuga);
    this.personaje.ponerEpp(false);
    this.#pararse(P.inicioVia, P.clienteVia, 1.5);
    musica.poner('taller');
    this.ui.irATaller();
    this.refrescar();
  }

  // Prueba sin guía: un trabajo cualquiera
  empezarAlAzar() { const { caso, trabajo } = sortear(this.ui.casos); this.empezar(caso, trabajo, false); }

  // El depósito de refrigerante y el separador muestran lo mismo que vas a leer en la revisión
  #nivelar() { this.mundo.piezas.deposito.malla.userData.nivel(this.partida.puntos.find((p) => p.medida === 'refrigerante')?.lee ?? 0.6); this.mundo.piezas.separador.malla.userData.nivel(this.partida.puntos.find((p) => p.medida === 'agua')?.lee ?? 0.12); }

  #pararse(donde, mira, angulo) {
    this.personaje.pos.set(donde.x, 0, donde.z);
    this.personaje.mirarA(mira.x, mira.z); this.personaje.g.rotation.y = this.personaje.dir;
    this.camara.limites = this.mundo.enVia ? LIMITES_VIA : LIMITES;
    this.camara.panel(0);
    this.alejar();
    this.camara.mTheta = angulo; this.camara.mPhi = 1.24; this.camara.mRadio = 4.4;
    this.camara.saltar();
  }

  // ---------- Al volante ----------
  // Se sube, prende y, según la falla, maneja hasta el taller o llama la grúa.
  async viajar() {
    if (this.ocupado) return;
    const p = this.partida; const { trabajo: t } = p; const falla = t.falla || {}; const turno = this.turno;
    this.ocupado = true; this.ui.tarjeta(null); this.mundo.senalar(null); this.ui.trabajando(true);
    this.mundo.cliente.visible = false; // se va de copiloto
    await this.manejo.subirse();
    const prendio = await this.manejo.prender(falla);
    const razon = razonGrua(falla);
    if (razon) {
      if (prendio && falla.luces.temperatura) { this.manejo.calentar(falla.luces.temperatura); await animar(3, (k) => { this.manejo.temp = 0.42 + 0.54 * k; }); }
      await this.manejo.enGrua(razon);
    } else await this.manejo.viajar({ falla, viaje: t.viaje });
    await this.ui.fundir(true, 'Taller El Pistón');
    if (turno !== this.turno) return;
    this.#llegar(p);
    await this.ui.fundir(false);
    if (turno === this.turno) this.#abrirCapo();
  }

  // Deja la camioneta en el puesto del taller y empieza la revisión: lo primero es levantar el capó.
  #llegar(p) {
    this.manejo.apagar(); this.manejo.cancelar();
    this.mundo.preparar(p.caso, surtido(p.caso)); this.cinturon.anotarCasas();
    this.mundo.abrirCapo(0);
    this.#pararse(P.inicio, { x: 1.4, z: 0 }, 1.05);
    p.fase = 'inspeccion'; this.mundo.ocupantes.subir(null);
    this.refrescar();
  }

  async #abrirCapo() {
    const { turno } = this; this.ocupado = true; this.mundo.senalar(null); this.ui.trabajando(true);
    await levantarCapo(this.manos); if (turno !== this.turno) return;
    this.ocupado = false; this.ui.trabajando(false); this.alejar(); this.refrescar();
  }

  // Prueba final andando: sale a la vía, siente que quedó bien y vuelve al puesto.
  async probarEnVia() {
    const { trabajo: t } = this.partida; const m = this.manejo; const { mundo } = this;
    const viaje = { texto: t.ruta.siente };
    mundo.ocupantes.subir(null); // el cliente espera afuera
    await m.subirse();
    if (mundo.enVia) { son.capo(); await animar(0.7, (k) => mundo.abrirCapo(1 - k)); }
    await m.prender({});
    if (mundo.enVia) await m.viajar({ hasta: 78, viaje });
    else {
      await this.ui.fundir(true, 'Prueba de ruta'); mundo.aLaVia(true); await this.ui.fundir(false);
      await m.viajar({ desde: 62, viaje });
    }
    await this.ui.fundir(true);
    m.apagar(); m.modo = null;
    if (mundo.enVia) { mundo.quietar(); mundo.abrirCapo(1); } else mundo.aLaVia(false);
    this.camara.cabina(mundo.camioneta, 'adentro');
    await this.ui.fundir(false);
    await m.bajarse();
  }

  // ---------- Movimiento ----------
  async caminarA(x, z) {
    const r = this.mundo.nav.ruta(this.personaje.pos.x, this.personaje.pos.z, x, z);
    return this.personaje.caminar(r);
  }

  // Dónde se para el mecánico para trabajar una pieza montada.
  #puesto(id) { const p = this.mundo.piezas[id]; return this.mundo.elevador.arriba ? p.arriba : p.abajo; }

  async irAPuesto(id) {
    const ok = await this.caminarA(...this.#puesto(id));
    const v = this.mundo.piezas[id].malla.getWorldPosition(new THREE.Vector3());
    if (ok) this.personaje.mirarA(v.x, v.z);
    return ok;
  }

  // ¿La pieza está en su sitio del carro o del motor?
  #enSuSitio(p) { return p.padre !== this.mundo.escena && p.malla.parent === p.padre; }

  // Dónde pararse para usar un objeto, esté en el carro, la mesa, el piso o el tablero.
  sitio(id, vista) {
    const p = this.mundo.piezas[id];
    if (!p) return this.mundo.herramientas[id].userData.lugar;
    if (vista) return this.#puesto(vista);
    if (this.#enSuSitio(p)) return this.#puesto(id);
    if (p.lugar) return p.lugar;
    const v = p.malla.getWorldPosition(new THREE.Vector3());
    if (Math.abs(v.x - P.mesa.x) < P.mesa.ancho / 2 + 0.1 && Math.abs(v.z - P.mesa.z) < 0.6) return [v.x, P.mesa.z - 0.72];
    if (p.piso && p.piso !== true && p.estado === 'suelta') return [v.x, v.z - 0.42]; // llanta acostada en el piso
    return [v.x + 0.6, v.z + (v.z > 0 ? -0.55 : 0.55)];
  }

  // Lo mismo, a partir del objeto. Ojo: un repuesto y su pieza vieja pueden llamarse igual, así que manda la clase y no el nombre.
  parada(o) { const { clase, id, lugar } = o.userData; return clase === 'pieza' || clase === 'equipo' ? this.sitio(id) : lugar; }

  // Algunos pasos se miran desde otra pieza: el cable negro muerde el motor, pero se ve desde el alternador.
  #vistaDe(id) { return this.partida.accionesDe(id).find((t) => t.vista)?.vista; }

  // Va hasta un objeto donde sea que esté y lo enfoca.
  async irAObjeto(id, vista) {
    const p = this.mundo.piezas[id];
    if (p && (vista || this.#enSuSitio(p))) { const ok = await this.irAPuesto(vista || id); if (ok || vista) this.enfocar(id, vista); return ok; }
    const ok = await this.caminarA(...this.sitio(id));
    if (ok && p) { const v = p.malla.getWorldPosition(new THREE.Vector3()); this.personaje.mirarA(v.x, v.z); if (!p.lugar) this.enfocar(id); }
    return ok;
  }

  poseDe(id) { const p = this.mundo.piezas[id]; return this.mundo.elevador.arriba && p?.padre === this.mundo.motor ? 'arriba' : 'frente'; }

  // desde: pieza cuya cámara se usa, si no es la misma
  enfocar(id, desde = id) {
    const p = this.mundo.piezas[desde];
    if (!p) return;
    this.foco = id; this.mirada = desde;
    const enCarro = desde !== id || p.malla.parent === p.padre; // desde otra pieza se mira su sitio, aunque ya no esté puesta
    let dir = enCarro ? p.vista : [0.35, 0.9, -0.9];
    if (!enCarro && p.malla.position.z < 0) dir = [0.4, 0.6, 1.2];
    if (enCarro && !this.mundo.elevador.arriba && dir[1] < 0) dir = [dir[0], 0.12, dir[2]];
    // En el carro se enfoca el sitio y no la pieza: así la cámara no se va detrás cuando la quitas.
    this.ancla.position.copy(p.pos);
    p.padre.add(this.ancla);
    this.camara.enfocar(enCarro && !p.movil ? this.ancla : p.malla, dir, enCarro ? p.radio : 1.25);
    this.ui.modoEnfoque(true);
  }

  alejar() {
    this.foco = null;
    this.camara.seguir(this.personaje.g);
    this.ui.tarjeta(null);
    this.ui.modoEnfoque(false);
    if (!this.ocupado) this.personaje.pose = 'quieto';
  }

  async verMotor() {
    if (this.ocupado) return;
    if (!this.mundo.motor.visible) return;
    if (await this.irAPuesto('bloque')) { this.foco = this.mirada = 'bloque'; this.ancla.position.copy(this.mundo.piezas.bloque.pos); this.mundo.motor.add(this.ancla); this.camara.enfocar(this.ancla, this.mundo.elevador.arriba ? [0.7, -0.25, -1] : FRENTE, 1.9); this.ui.modoEnfoque(true); }
  }

  // ---------- Interacción ----------
  async tocar(obj, punto) {
    if (this.ocupado || !this.partida) return;
    this.ui.tarjeta(null);
    if (!obj) { // piso
      this.alejar();
      if (punto) this.caminarA(punto.x, punto.z);
      return;
    }
    const { clase, id, lugar } = obj.userData;
    son.clic();
    const lejos = this.partida.fase !== 'viaje' && this.alcance.suelto(obj) && !this.alcance.llega(obj);
    if (!lejos && this.alcance.marcada) { this.alcance.marcada = null; this.refrescar(); } // ya llegaste, o te fuiste a otra cosa: la señal vuelve a lo que sigue
    if (lejos) { // lo que se agarra: toca acercarse
      this.alejar(); this.alcance.marcar(obj);
    } else if (clase === 'herramienta' || clase === 'repuesto') {
      this.alcance.tomar(obj);
    } else if (clase === 'cliente') {
      this.alejar();
      if (await this.caminarA(...lugar)) { this.personaje.mirarA(obj.position.x, obj.position.z); this.hablar(); }
    } else if (this.partida.fase === 'cliente') {
      this.ui.decir('Primero habla con el cliente: está al lado de la camioneta.', { titulo: 'Todavía no' });
    } else if (this.partida.fase === 'viaje') {
      this.viajar();
    } else if (id === 'elevador') {
      this.alejar();
      if (await this.irAObjeto(id)) this.moverElevador();
    } else if (clase === 'carroceria') {
      this.verMotor();
    } else if (await this.irAObjeto(id, this.#vistaDe(id))) {
      this.ui.tarjeta(id, this.partida);
    }
  }

  // Lo que acabas de agarrar pasa al cinturón (o te lo pones, si son las gafas)
  guardar(id) {
    if (herramientas[id]?.vestir) { this.#vestir(); return; }
    const soltado = this.cinturon.tomar(id);
    const que = (k) => herramientas[k] || repuestos[k]; const { vistas } = this.partida;
    const lleno = soltado && `El cinturón estaba lleno: ${que(soltado).nombre} volvió a su sitio.`;
    if (lleno || !vistas.has(id)) this.ui.decir([!vistas.has(id) && que(id).uso, lleno], { titulo: que(id).nombre }); // para qué sirve: una vez por trabajo
    vistas.add(id);
  }

  #vestir() {
    if (this.partida.epp) { this.ui.decir('Ya tienes puestas las gafas y los guantes.'); return; }
    this.partida.epp = true;
    this.personaje.ponerEpp(true);
    const paso = this.partida.pasos.find((p) => p.id === 'epp');
    if (paso && this.partida.fase === 'reparacion') this.#completar(paso);
    else { this.ui.decir('Gafas y guantes puestos.', { tipo: 'bien' }); this.refrescar(); }
  }

  hablar() {
    const p = this.partida;
    this.ui.cliente(p, () => {
      if (p.fase !== 'cliente') return;
      p.fase = this.mundo.enCaso ? 'inspeccion' : 'viaje';
      this.refrescar();
      if (this.mundo.enCaso) this.#abrirCapo();
    });
  }

  async moverElevador() {
    const m = this.mundo;
    const subir = !m.elevador.arriba;
    if (!subir && (m.gato.userData.debajo || m.bandeja.userData.debajo)) { son.error(); this.ui.decir('Hay equipo debajo de la camioneta. Retíralo antes de bajarla.', { titulo: 'Cuidado', tipo: 'mal' }); return; }
    this.ocupado = true;
    const turno = this.turno;
    this.personaje.pose = 'frente'; this.mundo.senalar(null); this.ui.trabajando(true);
    this.camara.mTheta = 0.62; this.camara.mPhi = 1.2; // detrás del mecánico, con la camioneta al fondo
    await m.elevador.mover(subir, 4, conElevador(this.manos, subir));
    if (turno !== this.turno) return;
    this.manos.terminar(); this.ui.trabajando(false);
    this.personaje.pose = 'quieto';
    this.ocupado = false;
    this.refrescar();
    if (subir && !this.partida.subida) { this.partida.subida = true; this.ui.decir('La camioneta quedó apoyada en los seguros del elevador. Ahora sí puedes meterte debajo.', { titulo: 'Arriba y con seguros' }); }
  }

  // Intenta una tarea desde la tarjeta de la pieza.
  async intentar(t) {
    if (this.ocupado) return;
    const p = this.partida;
    const falla = p.revisar(t, this.cinturon);
    if (falla) {
      if (falla.tipo !== 'aviso') p.errores[falla.tipo]++;
      son.error();
      this.refrescar();
      this.ui.decir(falla.texto, { titulo: { orden: 'Ese paso va después', precision: 'Herramienta equivocada', aviso: 'Falta algo' }[falla.tipo], tipo: 'mal' });
      return;
    }
    this.ocupado = true;
    const turno = this.turno;
    this.ui.tarjeta(null);
    this.mundo.senalar(null);
    this.ui.trabajando(true);
    const despues = await ejecutar(this, t);
    if (turno !== this.turno) return; // salió al menú a mitad de la animación
    this.ui.trabajando(false);
    this.personaje.pose = 'quieto';
    this.ocupado = false;
    if (t.repuesto && !t.conserva) this.cinturon.devolver(t.repuesto); // conserva: se vuelve a usar en el paso que sigue
    this.#completar(t, despues);
  }

  // Anota la tarea, cuenta qué pasó y espera a que lo leas antes de seguir. despues: lo que falta por guardar
  async #completar(t, despues) {
    const p = this.partida; const { fase } = p;
    p.hechos.add(t.id);
    son.bien();
    if (fase === 'inspeccion') p.notas.push({ titulo: t.accion, texto: t.texto, significa: t.significa, clave: t.hallazgo });
    const acabo = !p.pendientes().length;
    if (acabo && fase === 'reparacion') p.fase = 'prueba';
    if (acabo && fase === 'prueba') p.fase = 'fin';
    this.refrescar();
    if (fase === 'inspeccion') await this.ui.hallazgo(t, p);
    else if (fase === 'reparacion') await this.ui.paso(t, acabo && 'Todo quedó armado. Falta la prueba final.');
    else await this.ui.hallazgo(t, p);
    if (this.partida !== p) return; // salió al menú sin terminar de leer
    if (despues) { const { turno } = this; this.ocupado = true; await despues(); if (turno !== this.turno) return; this.ocupado = false; this.refrescar(); }
    if (p.fase === 'fin') { cerrarTrabajo(this); return; }
    // Deja la tarjeta abierta si a la pieza ya se le puede hacer algo más, o si lo que sigue es volver a ponerla.
    const id = t.objetivo || t.pieza; const pieza = this.mundo.piezas[id];
    const { id: otra, clase } = this.objetivo?.userData || {}; const sigueAqui = otra === id && clase !== 'repuesto';
    if (this.foco === id && (sigueAqui || (pieza.malla.parent === pieza.padre && p.accionesDe(id).some((x) => !p.falta(x).length)))) this.ui.tarjeta(id, p);
  }

  diagnosticar() {
    const p = this.partida;
    if (!p || p.fase === 'cliente') return;
    if (p.fase === 'inspeccion' && p.puedeDiagnosticar()) p.fase = 'hipotesis';
    this.ui.diagnostico(p, (causa) => {
      if (causa === p.trabajo.causa) {
        son.logro();
        this.ui.plan(p, () => {
          p.fase = 'reparacion';
          if (p.epp) p.hechos.add('epp');
          this.refrescar();
        });
        return true;
      }
      p.errores.diagnostico++;
      p.descartadas.add(causa);
      son.error();
      return false;
    });
  }

  pista() {
    const p = this.partida;
    const g = p?.guia(this.cinturon);
    if (!g?.texto) return;
    p.pistas++;
    this.pistaVigente = true;
    this.refrescar();
    this.ui.decir(`${g.texto}.`, { titulo: 'Pista', tipo: 'clave' });
  }

  // ---------- Circuito animado ----------
  // i: la parte que se explica, que se ve de verdad mientras el resto queda de vidrio
  verCircuito(id, i = -1) {
    const s = sistemas[id]; const e = s?.etapas[i];
    for (const [k, f] of Object.entries(this.flujos)) f.ver(k === id, e ? Math.min(0.75, e.radio * 0.95) : 1);
    this.mundo.soloMotor(Boolean(id), s && { color: datos.ajustes.color, fuertes: s.familias, ver: e ? e.ver || [e.pieza] : s.ver, extra: e?.extra || s.extra, oculta: e?.oculta || s.oculta });
    this.mundo.interior.repetir(e?.tiempo);
    this.ui.modoEnfoque(false);
    this.circuito = id;
  }

  async verFlujo(id) {
    if (!id) return;
    this.camara.panel(440, 0.5);
    await this.ui.circuito(id, sistemas[id], this);
    this.verCircuito(null);
    if (this.partida) this.camara.panel(0);
  }

  // Acerca la vista a una parte del circuito. -1: todo el circuito
  verEtapa(id, i) {
    this.verCircuito(id, i);
    const { pos, centro = pos, dir, radio } = sistemas[id].etapas[i] || sistemas[id].camara;
    this.ancla.position.set(...centro); this.mundo.motor.add(this.ancla);
    this.camara.enfocar(this.ancla, dir, radio);
  }

  // ---------- Señales de guía ----------
  refrescar() {
    const p = this.partida;
    if (!p) return;
    this.mundo.mostrarFantasma(p.huecoVisible());
    const g = this.guia = p.guia(this.cinturon); const marcada = this.alcance.pendiente;
    const guiado = p.guiada || ['cliente', 'viaje', 'prueba'].includes(p.fase) || this.pistaVigente;
    this.objetivo = marcada || (guiado && g.objeto) || null; this.rutaVista = null;
    this.desde = this.objetivo && this.#vistaDe(this.objetivo.userData.id); // desde dónde se hace lo que sigue
    this.mundo.senalar(this.objetivo);
    this.textoObjetivo = marcada ? this.ui.nombreDe(marcada.userData) : g.texto;
    if (this.objetivo) this.ui.marcador.poner(this.textoObjetivo, 9);
    this.ui.modoEnfoque(Boolean(this.foco));
    this.ui.hud(p, g, guiado, this.cinturon);
    this.pistaVigente = false;
  }

  // Hace el paso que sigue con la herramienta que pide, si ya la lleva en el cinturón.
  seguir(t) {
    if (this.ocupado) return;
    if (t.herramienta && this.cinturon.activo !== t.herramienta) this.cinturon.elegir(t.herramienta);
    this.intentar(t);
  }

  // Clic en la señal amarilla (o Espacio). Si es algo que se agarra, tienes que caminar tú. A las piezas del carro el mecánico va solo; si ya está ahí, lo hace.
  irAlObjetivo() {
    if (this.ocupado || !this.partida) return;
    const { tarea, diagnostico } = this.guia; const o = this.objetivo; const p = this.partida;
    if (diagnostico && p.guiada) this.diagnosticar();
    else if (tarea && this.ui.fichaDe(o?.userData.id) && p.lista(tarea, this.cinturon)) this.seguir(tarea);
    else if (o && this.alcance.suelto(o) && !this.alcance.llega(o)) { this.alejar(); this.ui.insistir(); } // si mirabas una pieza de cerca, vuelve a verse el camino
    else if (o) this.tocar(o);
  }

  // Aro, flechas del piso y señal en pantalla, según dónde estés parado.
  #senales(tiempo) {
    const o = this.objetivo; const { guiaPiso, flecha, nav } = this.mundo; const { marcador } = this.ui;
    const activa = Boolean(o) && !this.ocupado && !this.manejo.activo && !this.circuito && !this.ui.modalAbierto();
    const { id, lugar, clase } = o?.userData || {};
    const mirando = this.camara.modo === 'enfoque';
    if (o) flecha.visible = mirando && !this.ocupado && !this.circuito && !this.manejo.activo; // de cerca manda la flecha pequeña
    marcador.ver(activa && !(mirando && this.foco === id && this.ui.fichaDe(id) && clase !== 'repuesto')); // sobra si ya tienes abierta la tarjeta de lo que sigue
    let camino = false;
    if (activa) {
      const p = this.personaje.pos;
      const [x, z] = clase === 'pieza' || clase === 'equipo' ? (o === this.mundo.fantasma ? this.#puesto(id) : this.sitio(id, this.desde)) : lugar;
      if (!this.rutaVista || Math.hypot(x - this.rutaVista.x, z - this.rutaVista.z) > 0.1 || (tiempo - this.rutaVista.t > 0.25 && p.distanceTo(this.rutaVista.p) > 0.3)) {
        guiaPiso.poner([{ x: p.x, z: p.z }, ...nav.ruta(p.x, p.z, x, z)]);
        this.rutaVista = { x, z, t: tiempo, p: p.clone() };
      }
      const falta = Math.hypot(x - p.x, z - p.z) < 0.6 ? 0 : guiaPiso.largo;
      camino = falta > 0 && !mirando;
      marcador.poner(this.textoObjetivo, falta);
      marcador.actualizar(this.camara.cam, this.mundo.encimaDe(o, CABEZA));
    }
    guiaPiso.ver(camino);
    // Tecla E sobre lo que alcanzas. Si es lo mismo que señala la guía, basta con un letrero.
    const { cosa } = this.alcance; if (cosa?.obj === o) marcador.ver(false);
    this.ui.tomar(cosa, this.camara.cam, cosa && this.mundo.encimaDe(cosa.obj, CABEZA), cosa?.obj === o);
    this.ui.consejo(activa && !mirando && this.alcance.consejo(o));
  }

  // ---------- Entrada ----------
  #eventos() {
    const apuntar = (e) => {
      const r = this.lienzo.getBoundingClientRect();
      this.puntero.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.raton = e; this.punteroNuevo = true;
    };
    this.lienzo.addEventListener('pointermove', apuntar);
    this.lienzo.addEventListener('pointerleave', () => { this.mundo.resaltar(null); this.ui.etiqueta(null); });
    this.lienzo.addEventListener('click', (e) => {
      if (this.gestos.tragarClic()) return;
      if (this.ui.mensajes.abierto && !this.camara.arrastro) this.ui.mensajes.llamar();
      if (this.camara.arrastro || !this.partida || this.ui.modalAbierto()) return;
      apuntar(e);
      const g = this.#bajoPuntero();
      this.tocar(g.obj, g.punto);
    });
    const mover = { KeyW: 'w', KeyS: 's', KeyA: 'a', KeyD: 'd' };
    const mirar = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE'];
    addEventListener('keydown', (e) => {
      if (this.ui.modalAbierto() || e.ctrlKey || e.metaKey) return;
      const llave = e.code === 'KeyE' && this.manejo.activo && this.manejo.pide === 'llave'; // en el carro, E también es la llave
      if (mirar.includes(e.code) && !llave && this.camara.modo !== 'menu') {
        e.preventDefault(); if (e.code !== 'KeyE') this.flechas.add(e.code); else if (!e.repeat) this.alcance.oprimir();
        return;
      }
      if (!this.partida || this.gestos.tecla(e, true)) return;
      if (mover[e.code]) { this.teclas.add(mover[e.code]); e.preventDefault(); return; }
      if (e.repeat) return;
      if (this.manejo.activo) {
        if (llave || e.code === 'Space') { this.manejo.llave = true; this.manejo.botones.add('llave'); e.preventDefault(); }
        if (e.code === 'KeyC') this.manejo.cambiarVista();
        if (e.code === 'KeyN') this.manejo.salto = true;
        return;
      }
      if (/^Digit[1-5]$/.test(e.code)) { const id = this.cinturon.items[+e.code[5] - 1]; if (id) this.cinturon.elegir(id === this.cinturon.activo ? null : id); }
      if (e.code === 'Escape' && !this.ocupado) this.alejar();
      if (e.code === 'KeyV' && !this.ui.bMotor.hidden) this.verMotor();
      if (e.code === 'KeyX') this.rayosX = !this.rayosX;
      if (e.code === 'Space' && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); this.irAlObjetivo(); }
    });
    addEventListener('keyup', (e) => { if (e.code === 'KeyE') this.alcance.soltar(); this.gestos.tecla(e, false); this.teclas.delete(mover[e.code]); this.flechas.delete(e.code); if (e.code === 'KeyE' || e.code === 'Space') this.manejo.botones.delete('llave'); });
    addEventListener('blur', () => { this.alcance.oprimida = 0; this.gestos.soltar(); this.gestos.teclas.clear(); this.teclas.clear(); this.flechas.clear(); this.manejo.botones.clear(); });
  }

  #bajoPuntero() {
    this.rayo.setFromCamera(this.puntero, this.camara.cam);
    const { motor } = this.mundo;
    const lista = this.mundo.interactivos.filter((o) => o.visible && (motor.visible || o.parent !== motor) && !(o === this.mundo.cuerpo && mat.carro.transparent));
    const h = this.rayo.intersectObjects(lista, false).find((x) => x.object.parent !== this.personaje.mano);
    if (h) return { obj: h.object };
    const punto = new THREE.Vector3();
    return this.rayo.ray.intersectPlane(new THREE.Plane(ARRIBA, 0), punto) ? { obj: null, punto } : {};
  }

  // Flechas del teclado: la vista gira hacia donde apuntan. Q y E hacen lo mismo hacia los lados.
  #girarVista(dt) {
    if (!this.flechas.size || this.ui.modalAbierto()) return;
    const si = (...k) => (k.some((x) => this.flechas.has(x)) ? 1 : 0);
    this.camara.voltear(si('ArrowRight', 'KeyE') - si('ArrowLeft', 'KeyQ'), si('ArrowUp') - si('ArrowDown'), dt);
  }

  // Vector de caminata según la cámara.
  #manual() {
    if (!this.teclas.size || this.ocupado || !this.partida || this.manejo.activo || this.ui.modalAbierto()) return null;
    const x = (this.teclas.has('d') ? 1 : 0) - (this.teclas.has('a') ? 1 : 0);
    const z = (this.teclas.has('s') ? 1 : 0) - (this.teclas.has('w') ? 1 : 0);
    if (!x && !z) return null;
    const a = this.camara.theta; const n = Math.hypot(x, z);
    return { x: (x * Math.cos(a) + z * Math.sin(a)) / n, z: (-x * Math.sin(a) + z * Math.cos(a)) / n };
  }

  // ¿La carrocería tapa la línea entre la cámara y la pieza? El vano abierto deja ver.
  #tapaCarro(a, b) {
    const y = this.mundo.camioneta.position.y;
    for (let i = 0; i < 26; i++) {
      const p = CABEZA.lerpVectors(a, b, i / 26); const x = p.x; const h = p.y - y; const z = Math.abs(p.z);
      if (x < -2.45 || x > 2.46 || z > 0.87) continue;
      if (h > 1.13 && z < 0.74 && x > 0.72 && Math.abs(x - 0.76 - (h - 1.13) * 0.574) < 0.07 && h < 2.45) return true; // capó levantado
      if (h > (x > 0.76 ? 1.12 : x > -0.95 ? 1.72 : 1.07) || (x > 0.79 && x < 2.2 && z < 0.655)) continue; // por encima, o dentro del vano
      if (h > (z > 0.6 ? 0.42 : x < 0.79 ? 0.52 : 0.4)) return true;
    }
    return false;
  }

  // Desvanece lo que tapa al personaje o a la pieza que estás mirando.
  #estorbos() {
    if (this.manejo.activo && !this.circuito) { desvanecer('carro', false); desvanecer('chasis', false, 0.12); desvanecer('columna', false, 0.15); return; }
    const total = this.rayosX || Boolean(this.circuito) || Boolean(this.guiaActiva);
    const pieza = this.foco && this.mundo.piezas[this.mirada];
    const oculta = pieza?.tapada && this.camara.modo === 'enfoque';
    const enfoca = pieza && this.camara.sigue !== pieza.malla && pieza.padre === this.mundo.motor;
    const a = this.camara.cam.position;
    const { estorba: cerca } = this.manos; // de cerca, lo que se atraviesa entre los ojos y las manos
    const tapada = enfoca && this.#tapaCarro(a, this.camara.objetivo);
    let carro = total || tapada || Boolean(cerca.carro) || oculta; let columna = Boolean(enfoca || this.circuito);
    if (!carro && this.camara.modo === 'seguir') {
      const b = this.personaje.pos.clone(); b.y += 1.2;
      const dir = b.sub(a); const largo = dir.length();
      const rayo = new THREE.Ray(a, dir.normalize()); const p = new THREE.Vector3();
      const tapa = (x1, x2, y1, y2, z1, z2) => { CAJA.min.set(x1, y1, z1); CAJA.max.set(x2, y2, z2); return CAJA.containsPoint(a) || (rayo.intersectBox(CAJA, p) && p.distanceTo(a) < largo); };
      const y = this.mundo.camioneta.position.y;
      carro = Boolean(tapa(-2.45, 2.4, y + 0.4, y + 1.62, -0.85, 0.85));
      columna = Boolean(tapa(-0.2, 0.4, 0, 3.6, 1.55, 2) || tapa(-0.2, 0.4, 0, 3.6, -2, -1.55));
    }
    desvanecer('carro', carro);
    desvanecer('chasis', Boolean(tapada || cerca.chasis || (enfoca && a.y < this.camara.objetivo.y + 0.15)) || Boolean(this.circuito) || this.rayosX, 0.12);
    desvanecer('columna', columna, 0.15);
  }

  actualizar(dt, tiempo) {
    this.#girarVista(dt);
    const manual = this.#manual();
    if (manual && this.camara.modo === 'enfoque') this.alejar();
    this.manejo.actualizar(dt);
    this.mundo.ocupantes.ver(this.manejo.activo && this.manejo.modo !== 'grua' && !this.circuito, this.camara.cam.position);
    this.personaje.actualizar(dt, manual, this.mundo.nav.libre);
    this.mundo.actualizar(dt, tiempo, this.camara.cam);
    this.mundo.cliente.animar(dt, tiempo, this.personaje.pos, this.partida?.fase === 'cliente' && !this.ui.modalAbierto());
    for (const f of Object.values(this.flujos)) f.actualizar(dt);
    this.camara.actualizar(dt);
    this.gestos.actualizar(dt); this.llenado?.cuadro(dt);
    mat.vidrio.visible = !this.camara.adentro; // desde el puesto del conductor se mira sin vidrio: más claro y más liviano
    this.#estorbos();
    // El personaje se oculta si queda entre la cámara y la pieza enfocada.
    let ver = true;
    if (this.camara.modo === 'enfoque') {
      const a = this.camara.cam.position; const b = this.camara.objetivo;
      const p = this.personaje.pos; const vx = b.x - a.x; const vz = b.z - a.z;
      const t = THREE.MathUtils.clamp(((p.x - a.x) * vx + (p.z - a.z) * vz) / (vx * vx + vz * vz || 1), 0, 1);
      ver = a.distanceTo(CABEZA.set(p.x, 1.4, p.z)) > 1.05 && Math.hypot(a.x + vx * t - p.x, a.z + vz * t - p.z) > (t > 0.95 ? 0.2 : 0.42);
    }
    this.personaje.mostrar(ver && !this.circuito && !this.manejo.activo && !this.manos.cerca);
    if (this.punteroNuevo) {
      this.punteroNuevo = false;
      const libre = this.partida && !this.ocupado && !this.ui.modalAbierto() && !this.camara.arrastro;
      this.apuntado = libre ? this.#bajoPuntero().obj : null;
      this.mundo.resaltar(this.apuntado);
      this.ui.etiqueta(this.apuntado?.userData, this.raton);
      this.lienzo.style.cursor = this.gestos.op ? '' : this.apuntado ? 'pointer' : '';
    }
    this.alcance.actualizar(this.apuntado); this.#senales(tiempo);
    this.ui.enCuadro?.(this.camara.cam);
  }
}
