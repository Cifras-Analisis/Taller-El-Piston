// Reglas de un trabajo: fases, pasos pendientes, errores, pistas y guía.
// No toca el 3D ni el HTML: eso lo hacen acciones.js y ui/.
import { expandirPasos } from './pasos.js';
import herramientas from '../datos/herramientas.json';
import repuestos from '../datos/repuestos.json';

// Fases: cliente → viaje (solo si se arregla en el taller) → inspeccion → hipotesis → reparacion → prueba → fin

export class Partida {
  // guiada: la guía señala cada paso. Solo va sin guía la prueba con trabajos al azar.
  constructor(caso, trabajo, guiada, mundo) {
    this.caso = caso; this.trabajo = trabajo; this.guiada = guiada; this.mundo = mundo;
    this.fase = 'cliente';
    this.puntos = caso.inspeccion.puntos.map((p) => {
      const hallazgo = trabajo.hallazgos[p.id]; // si no hay falla ahí, vale el texto del caso, a menos que el trabajo tenga el suyo
      return { ...p, ...trabajo.lecturas?.[p.id], texto: hallazgo || trabajo.textos?.[p.id] || p.texto, significa: trabajo.significados?.[p.id] || p.significa, fotos: trabajo.fotos?.[p.id], hallazgo: Boolean(hallazgo) }; // lecturas: lo que marca el aparato en este trabajo
    });
    this.pasos = expandirPasos(caso, trabajo);
    this.pruebas = (trabajo.prueba || caso.prueba).pasos.map((p) => ({
      ...p, ...(p.pieza === '*' ? { pieza: trabajo.piezaFinal, elevador: trabajo.elevadorFinal } : {}), texto: trabajo.pruebas?.[p.id] || p.texto,
    }));
    // Prueba de ruta: solo en los trabajos donde la falla se siente andando
    if (trabajo.ruta && !this.pruebas.some((p) => p.anim === 'ruta')) {
      const k = this.pruebas.findIndex((p) => p.id === 'prueba-revisar');
      this.pruebas.splice(k, 0, { id: 'prueba-ruta', pieza: 'tablero', accion: 'Salir a probarla en la vía', anim: 'ruta', elevador: 'abajo', requiere: ['prueba-encender'], sinRequisito: 'Primero prende el motor y revisa los bombillos.', texto: trabajo.ruta.texto });
      this.pruebas[k + 1] = { ...this.pruebas[k + 1], requiere: ['prueba-ruta'], sinRequisito: 'Primero sal a probarla.' };
    }
    this.hechos = new Set();
    this.descartadas = new Set();
    this.errores = { diagnostico: 0, precision: 0, orden: 0 };
    this.pistas = 0;
    this.notas = [];
    this.epp = false;
    this.vistas = new Set(); // herramientas que ya se explicaron
    this.nivelPerfecto = false;
  }

  get clave() { return `${this.caso.id}/${this.trabajo.id}`; }

  // Lista de tareas de la fase actual, con los mismos campos para todas.
  get tareas() {
    if (this.fase === 'inspeccion') return this.puntos;
    if (this.fase === 'reparacion') return this.pasos;
    if (this.fase === 'prueba') return this.pruebas;
    return [];
  }

  pendientes() { return this.tareas.filter((t) => !this.hechos.has(t.id)); }

  falta(t) { return (t.requiere || []).filter((r) => !this.hechos.has(r)); }

  // Acciones posibles al tocar una pieza (sin decir todavía si es el momento correcto).
  accionesDe(id) {
    const estado = this.mundo.piezas[id]?.estado;
    return this.pendientes().filter((t) => {
      if ((t.usa || t.objetivo || t.pieza) !== id) return false;
      if (t.usa) return true;
      if (t.tipo === 'quitar') return estado === 'montada';
      if (t.tipo === 'poner') return estado !== 'montada';
      if (t.estado) return estado === t.estado;
      return true;
    });
  }

  // Circuito que se muestra en la prueba final (null = ninguno).
  get sistema() { return this.trabajo.sistema === undefined ? this.caso.sistema : this.trabajo.sistema; }

  notaDe(id) { return this.puntos.filter((p) => p.pieza === id && this.hechos.has(p.id)).map((p) => p.texto); }

  puedeDiagnosticar() {
    const { obligatorias, minimo } = this.caso.inspeccion;
    const n = this.puntos.filter((p) => this.hechos.has(p.id)).length;
    return obligatorias.every((o) => this.hechos.has(o)) && n >= minimo;
  }

  // La guía propone diagnosticar cuando ya viste la falla: con pruebas y no por descarte.
  yaVisteLaFalla() { return this.puedeDiagnosticar() && this.puntos.every((p) => !p.hallazgo || this.hechos.has(p.id)); }

  // Revisa si una tarea se puede hacer. Devuelve null si todo está bien,
  // o { tipo, texto } con lo que falla. "orden" y "precision" cuentan como error.
  revisar(t, cinturon, activo = cinturon.activo) {
    if (this.falta(t).length) {
      const texto = t.errorOrden || t.sinRequisito || 'Todavía no: hay un paso antes de este.';
      return { tipo: this.fase === 'reparacion' ? 'orden' : 'aviso', texto };
    }
    if (t.elevador && (t.elevador === 'arriba') !== this.mundo.elevador.arriba) {
      return { tipo: 'aviso', texto: t.elevador === 'arriba' ? 'No alcanzas. Sube la camioneta con el control del elevador.' : 'Esto se hace con la camioneta en el piso. Baja el elevador.' };
    }
    if (t.herramienta && activo !== t.herramienta) {
      const dilo = this.guiada ? ` Necesitas: ${herramientas[t.herramienta].nombre}.` : '';
      if (!activo || !herramientas[activo]) return { tipo: 'aviso', texto: `Con la mano no se puede. Escoge una herramienta.${dilo}` };
      return { tipo: this.fase === 'reparacion' ? 'precision' : 'aviso', texto: `${herramientas[activo].nombre} no sirve para esto.${dilo}` };
    }
    if (t.repuesto && !cinturon.tiene(t.repuesto)) {
      return { tipo: 'aviso', texto: `Te falta el repuesto: ${repuestos[t.repuesto].nombre}. Está ${this.mundo.enVia ? 'en la lona' : 'en el estante'}.` };
    }
    return null;
  }

  // ¿Ya se puede hacer con solo oprimir Espacio? Cuenta también la herramienta que está en el cinturón sin escoger.
  lista(t, cinturon) { return !this.revisar(t, cinturon, cinturon.tiene(t.herramienta) ? t.herramienta : cinturon.activo); }

  // Qué sigue: texto y objeto 3D que hay que tocar.
  guia(cinturon) {
    const m = this.mundo;
    if (this.fase === 'cliente') return { texto: 'Habla con el cliente', objeto: m.cliente };
    if (this.fase === 'viaje') return { texto: 'Súbete a la camioneta', objeto: m.piezas.tablero.malla };
    if (this.fase === 'hipotesis' || (this.fase === 'inspeccion' && this.yaVisteLaFalla())) return { texto: 'Abre el diagnóstico y elige la causa', objeto: null, diagnostico: true };
    const t = this.pendientes().find((x) => !this.falta(x).length);
    if (!t) return { texto: '', objeto: null };
    if (t.herramienta && !cinturon.tiene(t.herramienta)) return { texto: `Toma: ${herramientas[t.herramienta].nombre}`, tarea: t, objeto: m.herramientas[t.herramienta] };
    if (t.repuesto && !cinturon.tiene(t.repuesto)) return { texto: `Toma${m.enVia ? '' : ' del estante'}: ${repuestos[t.repuesto].nombre}`, tarea: t, objeto: m.herramientas[t.repuesto] };
    if (t.elevador && (t.elevador === 'arriba') !== m.elevador.arriba) return { texto: t.elevador === 'arriba' ? 'Sube el elevador' : 'Baja el elevador', tarea: t, objeto: m.piezas.elevador.malla };
    const id = t.usa || t.objetivo || t.pieza;
    const p = m.piezas[id];
    const objeto = t.usa ? p.malla : t.tipo === 'poner' && (t.repuesto || p.quieto) ? (p.quieto ? p.malla : m.fantasma) : (p?.malla || m.herramientas[id]);
    return { texto: t.titulo || t.accion, tarea: t, objeto };
  }

  // Pieza cuyo hueco se muestra en azul.
  huecoVisible() {
    if (this.fase !== 'reparacion') return null;
    const t = this.pendientes().find((x) => x.tipo === 'poner' && !this.falta(x).length && !this.mundo.piezas[x.objetivo].quieto && (x.repuesto || this.guiada));
    return t ? t.objetivo : null;
  }

  avance() {
    const n = this.tareas.length;
    return { hechos: this.tareas.filter((t) => this.hechos.has(t.id)).length, total: n };
  }
}
