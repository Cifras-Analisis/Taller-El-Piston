// Ejecuta una tarea en el 3D: el personaje camina, y con las manos se afloja, se jala, se encaja o se limpia.
import * as THREE from 'three';
import { animar, esperar } from '../nucleo/animacion.js';
import { son } from '../nucleo/sonido.js';
import { LUGARES as P } from '../mundo/medidas.js';
import { tornillosDe } from '../mundo/tornillos.js';
import { trabajar, gatoBotella, encintar, despegar, guardarVarilla } from './oficios.js';
import { llenar } from './llenado.js';
import { pideTorque } from '../ui/lectura.js';

const ver = (j, id, si = true) => { j.mundo.piezas[id].malla.visible = si; };

// Un paso que pide tocar uno o varios puntos. toca(i): qué pasa con cada uno
const tocar = (j, t, puntos, toca, extra) => trabajar(j.manos, { ...t, herramienta: null, gesto: { tipo: 'tocar', puntos, toca, ...extra } });
const PINZA_ROJA = [0.62, 1.0, 0.54, 'Al positivo']; const PINZA_NEGRA = [0.335, 0.905, 0.2, 'A un hierro del motor'];

// Animaciones con nombre que puede pedir el JSON con "anim". Las que faltan aquí salen del gesto de cada herramienta: oficios.js
const ANIMS = {
  'pernos-fuera': async (j) => { await j.manos.tornillos('carter', 'ratchet', 1); await animar(0.6, () => {}); ver(j, 'pernos-carter', false); },
  'pernos-dentro': async (j, t) => { await graduar(j, t); ver(j, 'pernos-carter'); tornillosDe(j.mundo, 'carter').forEach((t) => t.poner(1)); await j.manos.tornillos('carter', 'torquimetro', 0); },
  // Subirse, dar llave y acelerar en neutro para ver la falla
  encender: async (j) => {
    await j.manejo.probar(j.partida.trabajo.falla);
    if (j.partida.trabajo.fuga) j.mundo.efectos.mostrarFuga(j.partida.trabajo.fuga);
  },
  'encender-flujo': async (j) => {
    j.mundo.efectos.limpiar();
    await j.manejo.probar({}, { seguir: true });
    await j.verFlujo(j.partida.sistema);
    await j.manejo.bajarse();
  },
  ruta: (j) => j.probarEnVia(),
  'drenar-refrigerante': async (j, t) => { await trabajar(j.manos, t); j.manos.terminar(); await j.mundo.drenar('refrigerante'); },
  'drenar-separador': async (j, t) => { // sale primero el agua y el flotador va bajando
    await trabajar(j.manos, t); const { nivel } = j.mundo.piezas.separador.malla.userData; j.mundo.efectos.mostrarFuga('separador'); await animar(3, (k) => nivel(1 - 0.97 * k)); j.mundo.efectos.limpiar();
  },
  // ---------- Carretera ----------
  triangulos: async (j) => {
    ver(j, 'triangulos', false); son.tomar();
    j.camara.seguir(j.personaje.g);
    await j.caminarA(-6.3, -0.75); son.metal();
    await j.caminarA(6.4, -0.75); son.metal();
    ver(j, 'triangulos-puestos');
  },
  cunas: async (j) => { son.tomar(); await esperar(1); ver(j, 'cunas-puestas'); son.metal(); await esperar(0.7); },
  'gato-subir': (j) => gatoBotella(j.manos, true),
  'gato-bajar': (j) => gatoBotella(j.manos, false),
  'aux-poner': async (j) => { son.metal(); ver(j, 'bateria-auxiliar'); await esperar(1.1); },
  'cable-rojo': (j, t) => tocar(j, t, [PINZA_ROJA], () => { ver(j, 'cable-rojo'); son.metal(); }),
  'cable-negro': (j, t) => tocar(j, t, [PINZA_NEGRA], () => { ver(j, 'cable-negro'); son.metal(); }),
  'cables-fuera': async (j, t) => {
    await tocar(j, t, [[...PINZA_NEGRA.slice(0, 3), 'Primero la negra'], [...PINZA_ROJA.slice(0, 3), 'Después la roja']], (i) => { son.tomar(); ver(j, i ? 'cable-rojo' : 'cable-negro', false); }, { en: [0.48, 0.96, 0.38], radio: 1 });
    ver(j, 'bateria-auxiliar', false);
  },
  'arranque-auxiliar': (j) => j.manejo.probar({ texto: '¡Prendió! Déjala trabajando.' }),
  parchar: (j, t) => encintar(j.manos, t),
};

// Pasos que se resuelven en una ventana (ui/minijuegos.js).
const MINIJUEGOS = { purgar: 'purga', tensar: 'tension', calibrar: 'valvulas', probar: 'termostato' };

// Con torquímetro, primero se gradúa en lo que pide el manual. Si no tenemos ese dato, el paso lo dice.
async function graduar(j, t) {
  if (t.herramienta !== 'torquimetro' || !pideTorque(t)) return;
  const { excesos } = await j.ui.dialogos.graduar(t); j.partida.errores.precision += excesos;
}

// Pieza a la que se le van a apretar tornillos: aparecen puestos, pero flojos
function alistar(j, id) { if (id !== 'carter') tornillosDe(j.mundo, id).forEach((t) => { t.guardar(false); if (t.k < 0.02) t.poner(1); }); }

// Devuelve, si hace falta, lo que se hace después de leer el resultado (guardar la varilla).
export async function ejecutar(j, t) {
  const { mundo, personaje, manos } = j;
  const id = t.objetivo || t.pieza;
  const p = mundo.piezas[id];

  if (t.tipo === 'mover') {
    await j.irAObjeto(id);
    son.elevador(1);
    const [x, z] = t.destino === 'caneca' ? [P.caneca.x - 0.9, P.caneca.z - 0.7] : t.destino === 'bidon' ? [P.bidon.x - 1, P.bidon.z - 0.7] : t.destino === 'bajo-radiador' ? [2.95, 0.75] : t.destino === 'origen' ? [P[id].x + 0.7, P[id].z] : [1.35, 1.5];
    j.camara.seguir(personaje.g);
    await Promise.all([mundo.moverEquipo(id, t.destino), j.caminarA(x, z)]);
    return;
  }
  if (t.tipo === 'llenar') {
    await j.irAObjeto(id, t.vista); const r = await llenar(j, t);
    if ((t.fluido || 'aceite') === 'aceite') j.partida.nivelPerfecto = r.perfecto && !r.excesos;
    j.partida.errores.precision += r.excesos; manos.terminar();
    return;
  }
  if (MINIJUEGOS[t.tipo]) {
    await j.irAObjeto(id, t.vista);
    personaje.pose = j.poseDe(t.vista || id);
    const r = await j.ui.dialogos[MINIJUEGOS[t.tipo]](t);
    if (t.tipo === 'tensar') tornillosDe(mundo, 'alternador').forEach((x) => x.poner(0)); // templada: quedan apretados
    j.partida.errores.precision += r.excesos;
    personaje.pose = 'quieto';
    return;
  }
  if (t.tipo === 'poner') {
    if (t.usa) mundo.intercambiar(id, t.usa);
    const traer = !t.repuesto && !p.quieto && id !== 'caja' && p.malla.parent === mundo.escena;
    if (traer) { // recoge la pieza de la mesa y la lleva al carro
      await j.irAObjeto(id);
      personaje.brazos.attach(p.malla);
      personaje.pose = 'cargar';
      son.tomar();
      await animar(0.8, ((a) => (k) => p.malla.position.lerpVectors(a, new THREE.Vector3(0, 0, 0), k))(p.malla.position.clone()));
      j.camara.seguir(personaje.g);
    }
    await j.irAPuesto(id);
    personaje.pose = j.poseDe(id);
    j.enfocar(id);
    if (!p.giro) alistar(j, id);
    if (t.anim === 'subir-caja') {
      await mundo.subirCaja({
        bombear: (cada) => { son.tomar(); return manos.pedal(mundo.gato, cada); },
        meter: (cada) => manos.empujarCaja('Empuja la caja hasta que entre en el embrague', cada, true),
      });
    } else await mundo.poner(id, { nueva: Boolean(t.repuesto), como: (r) => manos.pieza(id, r, { entra: true, herramienta: t.herramienta }) });
    mundo.mostrarFantasma(null); await graduar(j, t);
    if (!p.giro) await manos.tornillos(id, t.herramienta || 'mano', t.usa ? 0.3 : 0);
    manos.terminar();
    son.metal();
    return;
  }

  await j.irAObjeto(id, t.vista);
  personaje.pose = j.poseDe(t.vista || id);
  if (t.tipo === 'quitar') {
    if (!p.giro && t.herramienta) await manos.tornillos(id, t.herramienta, 1);
    if (t.herramienta === 'espatula') await despegar(manos, id);
    if (t.anim === 'bajar-caja') {
      await mundo.bajarCaja({ jalar: async (cada) => { await manos.empujarCaja('Jala la caja hacia atrás hasta que suelte el embrague', cada); manos.terminar(); } });
      return;
    }
    const pegada = ['alicate', 'destornillador'].includes(t.herramienta) && !p.giro; // las mangueras se pegan a la boca
    let extra = [];
    await mundo.quitar(id, {
      desecha: t.desecha,
      como: async (r) => {
        await manos.pieza(id, r, { herramienta: t.herramienta, duro: pegada ? 0.2 : 0 });
        tornillosDe(mundo, id).forEach((x) => x.guardar?.(true));
        extra = (t.tambien || []).map((e) => mundo.quitar(e, { desecha: true }));
        if (t.anim === 'drenar') manos.terminar();
      },
    });
    await Promise.all(extra);
    if (t.anim === 'drenar') await mundo.drenar();
    manos.terminar();
    return;
  }
  if (ANIMS[t.anim]) await ANIMS[t.anim](j, t);
  else if (t.herramienta || t.gesto || t.tipo !== 'accion') await trabajar(manos, t);
  else { son.tomar(); await esperar(1.5); }
  if (t.gesto === 'varilla') return async () => { await guardarVarilla(manos); manos.terminar(); }; // queda afuera, a la vista, hasta que digas cómo está
  manos.terminar();
}
