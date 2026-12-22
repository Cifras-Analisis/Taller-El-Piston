// Solo desarrollo: juega un trabajo completo siguiendo la guía, a cámara rápida.
// En la consola del navegador (npm run dev):
//   const { jugar } = await import('/scripts/autojuego.js'); await jugar('tapon')
import * as THREE from 'three';

let reloj = performance.now() + 1e6;
if (window.__juego) Object.assign(window.__juego.nitidez, { cronometro: null, cuadro() {} }); // en las pruebas la nitidez no cambia sola

// ---------- Manos de mentiras: hacen los movimientos con un ratón o un teclado inventados ----------
// Se prende con juego.gestos.robot = 'raton', 'teclas' o 'cede' (deja que lo haga el mecánico)
let mano = null; let fotografo = null;
const raton = (tipo, x, y) => window.__juego.juego.lienzo.dispatchEvent(new PointerEvent(tipo, { pointerId: 7, button: 0, clientX: x, clientY: y, bubbles: true }));
const tecla = (tipo, code) => dispatchEvent(new KeyboardEvent(tipo, { code, bubbles: true, cancelable: true }));
// A dónde va el ratón en cada cuadro. n: cuadros con el botón oprimido
const RATON = {
  girar(g, m) { m.a = (m.a ?? 0.9) - g.op.sentido * g.visto * 0.4; return [g.cx + Math.cos(m.a) * 92, g.cy + Math.sin(m.a) * 92]; },
  jalar: (g, m) => [m.x + g.rumbo.x * m.n * 22, m.y + g.rumbo.y * m.n * 22],
  bombear: (g, m) => [m.x, m.y + [0, 45, 90, 45][m.n % 4]],
  mover: (g, m) => [m.x + [0, 60, 0, -60][m.n % 4], m.y],
  frotar(g, m) { const f = g.op.foco(); return [f.x + (m.n % 2 ? 72 : -72), f.y]; },
  sostener: (g) => [g.cx, g.cy],
};
const TECLAS = {
  girar: (g) => (g.op.sentido * g.visto > 0 ? 'KeyA' : 'KeyD'), jalar: (g) => (Boolean(g.op.entra) !== Boolean(g.op.sube) ? 'KeyW' : 'KeyS'), bombear: (g, m) => (m.n % 5 < 3 ? 'KeyS' : null),
  mover: (g, m) => (m.n % 6 < 3 ? 'KeyA' : 'KeyD'), frotar: () => 'KeyA', sostener: () => 'Space', tocar: (g) => (g.espera ? null : 'Space'), buscar: (g) => (g.mira === null ? 'Space' : null),
};
function soltarMano() {
  if (!mano) return;
  if (mano.tecla) tecla('keyup', mano.tecla);
  if (mano.oprimido) { raton('pointerup', mano.ux, mano.uy); window.__juego.juego.lienzo.dispatchEvent(new MouseEvent('click', { clientX: mano.ux, clientY: mano.uy, bubbles: true })); }
  mano = null;
}
async function manejarMano(juego) {
  const g = juego.gestos; const { op } = g;
  if (mano && mano.op !== op) soltarMano();
  if (!op || juego.ui.modalAbierto()) return;
  mano ||= { op, espera: 0, n: 0 }; const m = mano;
  if (m.espera++ < 13) return; // mientras llega la cámara
  if (fotografo && !m.foto && (g.k > 0.4 || (op.puntos && m.n === 6))) { m.foto = true; await fotografo(juego, g); if (g.op !== op) return; }
  if (g.robot === 'cede') { tecla('keydown', 'KeyN'); return; }
  if (op.tipo === 'verter') { // inclina hasta que alcance, espera a que baje y oprime el botón que toca
    if (!op.basta()) { if (g.robot === 'teclas') { if (!m.tecla) { m.tecla = 'Space'; tecla('keydown', 'Space'); } } else if (!m.oprimido) { m.oprimido = true; m.ux = g.cx; m.uy = g.cy; raton('pointerdown', m.ux, m.uy); } return; }
    if (m.tecla) { tecla('keyup', m.tecla); m.tecla = null; } if (m.oprimido) { m.oprimido = false; raton('pointerup', m.ux, m.uy); }
    if (op.quieto()) document.querySelector(`.pieGesto [data-mini="${op.toca()}"]`).click();
    return;
  }
  if (g.robot === 'teclas') {
    const t = TECLAS[op.tipo](g, m); m.n++;
    if (t !== m.tecla) { if (m.tecla) tecla('keyup', m.tecla); m.tecla = t; if (t) tecla('keydown', t); } else if (op.puntos && t) { tecla('keyup', t); m.tecla = null; }
    return;
  }
  m.n++;
  if (op.tipo === 'buscar') { const p = g.lugares[g.vistos.findIndex((x) => x < 1)]; if (p) raton('pointermove', p.x, p.y); return; }
  if (op.tipo === 'tocar') { const p = g.lugares[g.i]; if (!g.espera && p) { raton('pointerdown', p.x, p.y); raton('pointerup', p.x, p.y); } return; }
  if (!m.oprimido) { m.oprimido = true; m.x = g.cx; m.y = g.cy; m.n = 0; [m.ux, m.uy] = RATON[op.tipo](g, m); raton('pointerdown', m.ux, m.uy); return; }
  [m.ux, m.uy] = RATON[op.tipo](g, m); raton('pointermove', m.ux, m.uy);
}

const texto = (t) => [...document.querySelectorAll('#ui button')].find((b) => b.textContent.trim().startsWith(t) && b.offsetParent);

export async function correr(hasta, max = 1500) {
  const { cuadro, renderer, juego } = window.__juego;
  renderer.setAnimationLoop(null);
  await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); // que el juego termine lo que venía del último clic
  for (let i = 0; i < max; i++) {
    if (window.__quieto?.(juego)) return true; // para detenerse a mirar algo: window.__quieto = (juego) => …
    if (juego.manejo.piloto && juego.ui.mensajes.abierto && !juego.ui.dialogos.abierto) { // el piloto pasa los textos y deja que el juego termine lo que venía después
      const { pregunta, el } = juego.ui.mensajes; el.querySelector(pregunta ? `[data-op="${pregunta.buena}"]` : '[data-seguir]').click(); // si es una pregunta, contesta bien
      await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
    }
    if (hasta()) return true;
    cuadro(reloj += 50);
    if (juego.gestos.robot) await manejarMano(juego);
    await Promise.resolve(); await Promise.resolve();
    if (i % 25 === 0) await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
  }
  return hasta();
}
export function normal() { const { cuadro, renderer } = window.__juego; renderer.setAnimationLoop(cuadro); }

// Resuelve los minijuegos por sus botones [data-mini].
const mini = (n) => document.querySelector(`.llenar [data-mini="${n}"]`);
const dice = () => document.querySelector('.llenar .respuesta').textContent;
async function minijuego() {
  if (mini('bombear')) {
    mini('tornillo').click(); for (let i = 0; i < 6; i++) mini('bombear').click();
    mini('tornillo').click(); for (let i = 0; i < 4; i++) mini('bombear').click();
  } else if (mini('barra')) {
    mini('barra').value = 66; mini('barra').dispatchEvent(new Event('input')); mini('probar').click();
  } else if (mini('torque')) {
    const [min, max] = window.__juego.juego.ui.dialogos.pide; mini('torque').value = ((min + max) / 2).toFixed(1); mini('torque').dispatchEvent(new Event('input'));
  } else if (mini('calentar')) {
    for (const n of [0, 1]) { mini('calentar').click(); while (mini('cerrar').disabled) await new Promise((r) => setTimeout(r, 100)); if (!n) mini('cerrar').click(); }
  } else if (mini('hoja-0.40')) {
    mini('hoja-0.40').click(); for (let c = 0; c < 3; c++) { ajustar(); mini('cerrar').click(); }
    ajustar();
  }
  mini('cerrar').click();
}
function ajustar() {
  for (let k = 0; k < 6; k++) {
    mini('galga').click();
    if (dice().includes('En su punto') || dice().includes('en su punto')) return;
    mini(dice().includes('no entra') ? 'mas' : 'menos').click();
  }
}

// Lo suelto se toma como lo hace una persona: lo marca, camina hasta allá y oprime E.
async function agarrar(juego, o) {
  const a = juego.alcance;
  if (!a.suelto(o) || a.llega(o)) { if (a.suelto(o)) a.usar(o); else juego.tocar(o); return; }
  juego.tocar(o); if (juego.ocupado || (o.userData.clase !== 'pieza' && juego.cinturon.tiene(o.userData.id))) throw new Error(`lo tomó desde lejos: ${o.userData.id}`);
  let ya = false; juego.caminarA(...juego.parada(o)).then(() => { ya = true; });
  await correr(() => ya, 3000); await correr(() => a.cosa?.obj === o, 40);
  if (a.cosa?.obj !== o) throw new Error(`no lo alcanza con E: ${o.userData.id}, falta ${a.falta(o).toFixed(2)}, ofrece ${a.cosa?.texto}`);
  a.usar();
}

// parar: id de tarea en la que se detiene, para mirar o tomar una foto.
export async function jugar(idTrabajo, { modo = 'aprendiz', parar } = {}) {
  const { juego } = window.__juego;
  const caso = juego.ui.casos.find((c) => c.trabajos.some((t) => t.id === idTrabajo)); juego.manejo.piloto = true;
  if (juego.partida?.trabajo.id !== idTrabajo) juego.empezar(caso, caso.trabajos.find((t) => t.id === idTrabajo), modo);
  const p = juego.partida; const c = juego.cinturon; const diario = [];
  let maximo = 0;
  for (let vuelta = 0; vuelta < 160; vuelta++) {
    maximo = Math.max(maximo, window.__juego.renderer.info.render.calls);
    if (window.__quieto?.(juego)) return { parado: 'quieto', diario, maximo };
    if (p.fase === 'fin') break;
    if (juego.ocupado && !juego.ui.modalAbierto()) { if (!await correr(() => !juego.ocupado || juego.ui.modalAbierto(), 3000)) return { error: 'se quedó ocupado', gesto: juego.gestos.op?.titulo, diario }; continue; } // levantando el capó
    if (juego.ui.modalAbierto()) {
      const b = texto('Empezar') || texto('Llevarla') || texto('Continuar') || texto('Llamar') || texto('Cerrar');
      if (!b) return { error: 'ventana sin salida', ventana: [...document.querySelectorAll('.capa:not([hidden]) .dialogo, .mensaje:not([hidden])')].map((x) => x.innerText.slice(0, 160)), diario };
      b.click(); await correr(() => false, 1); continue; // deja que el juego termine lo que venía después del texto
    }
    const g = p.guia(c);
    if (g.diagnostico) {
      juego.diagnosticar();
      [...document.querySelectorAll('.opcion')].find((b) => b.textContent.startsWith(p.caso.hipotesis[p.trabajo.causa].nombre)).click();
      continue;
    }
    if (!g.objeto) return { error: `sin objeto: ${g.texto}`, diario };
    if (parar && (g.tarea?.id === parar || p.fase === parar)) return { parado: g.texto, diario, maximo };
    const antes = JSON.stringify([p.hechos.size, c.items, p.mundo.elevador.arriba, p.fase, p.epp]);
    const cambio = () => JSON.stringify([p.hechos.size, c.items, p.mundo.elevador.arriba, p.fase, p.epp]) !== antes || p.fase === 'fin';
    if (g.tarea?.herramienta && c.tiene(g.tarea.herramienta)) c.elegir(g.tarea.herramienta);
    try { await agarrar(juego, g.objeto); } catch (e) { return { error: e.message, diario }; }
    await correr(() => (cambio() && !juego.ocupado) || juego.ui.modalAbierto() || !juego.ui.ficha.hidden, 3000);
    if (!cambio() && !juego.ui.modalAbierto()) {
      if (window.__vistas) {
        await correr(() => false, 45);
        const id = g.tarea.vista || g.tarea.usa || g.tarea.objetivo || g.tarea.pieza;
        if (juego.mirada === id && p.mundo.piezas[id].malla.visible) { const r = visible(id); if (r.ve < 0.35) window.__vistas[`${id} ${p.mundo.elevador.arriba ? 'arriba' : 'abajo'} ${r.ve} ${JSON.stringify(r.tapan)}`] = `${idTrabajo}/${g.tarea.id}`; }
      }
      const b = texto(g.tarea.accion);
      if (!b) return { error: `sin botón: ${g.tarea.accion}`, diario };
      b.click();
      await correr(() => cambio() || juego.ui.modalAbierto() || texto('Continuar'), 3000);
      if (window.__quieto?.(juego)) return { parado: 'quieto', diario, maximo };
      if (document.querySelector('.llenar')) { if (parar === 'mini') return { parado: 'mini', diario, maximo }; await minijuego(); await correr(cambio); }
      if (texto('Continuar')) { if (parar === 'circuito') return { parado: 'circuito', diario, maximo }; texto('Continuar').click(); await correr(cambio); }
    }
    if (!cambio() && !juego.ui.modalAbierto()) return { error: `no avanza en: ${g.texto}`, estado: JSON.stringify([juego.ocupado, juego.manejo.activo, juego.manejo.texto, juego.manejo.pide, juego.manejo.giro, juego.manejo.dando, juego.manejo.modo, juego.manejo.esperas.length, juego.personaje.pos.toArray(), juego.ui.circ.panel.hidden]), aviso: document.querySelector('.mensaje').textContent, diario };
    diario.push(g.texto);
  }
  return { fase: p.fase, errores: p.errores, pasos: diario.length, maximo, diario };
}

// Qué se atraviesa entre la cámara y los puntos donde se trabaja (nada: cadena vacía)
function tapado(j, g) {
  const rayo = new THREE.Raycaster(); const cam = j.camara.cam; const { manos } = j; const sin = new Set([j.mundo.piezas[j.foco]?.malla, ...manos.manos.mallas, manos.util, manos.mugre.malla, j.mundo.fantasma, j.mundo.flecha]); const r = new Set();
  const puntos = g.op.puntos ? g.op.puntos.map((p) => g.lugarDe(p)) : [g.punto()];
  for (const p of puntos) {
    const d = p.clone().sub(cam.position); rayo.far = d.length() - 0.035; rayo.set(cam.position, d.normalize());
    for (const { object: o } of rayo.intersectObject(j.mundo.escena, true)) {
      let ve = !sin.has(o); for (let x = o; x; x = x.parent) if (!x.visible) ve = false;
      if (ve && !(o.material.transparent && o.material.opacity < 0.6)) { r.add(o.userData.id || [o.type, ...Object.entries(window.__juego.mat || {}).filter(([, m]) => m === o.material).map(([k]) => k), o.parent?.userData.id].join(':')); break; }
    }
    const q = p.clone().project(cam); if (Math.abs(q.x) > 0.97 || Math.abs(q.y) > 0.97) r.add('fuera de la pantalla');
  }
  return [...r].join(', ');
}

// Juega con las manos de mentiras y pide una foto a mitad de cada movimiento: window.__foto queda lista y se borra cuando la tomen.
// solo: pasos que interesan. Sin lista, todos. window.__ver(juego, gesto): algo más para anotar junto a la foto.
export async function mirar(id, solo = [], robot = 'raton', opciones = {}) {
  const { renderer: R, escena, juego } = window.__juego; const dibujar = R.render; const vistos = new Set();
  R.render = () => { escena.updateMatrixWorld(); juego.camara.cam.updateMatrixWorld(); };
  fotografo = async (j, g) => {
    const paso = j.partida.guia(j.cinturon).tarea?.id || 'capo'; const nombre = `${paso}-${g.op.tipo}-${g.op.titulo}`; if ((solo.length && !solo.includes(paso)) || vistos.has(nombre)) return;
    vistos.add(nombre); dibujar.call(R, escena, j.camara.cam);
    window.__foto = { nombre, dato: `${Math.round(g.cx)},${Math.round(g.cy)} k=${g.k.toFixed(2)}${tapado(j, g) && ` TAPADO: ${tapado(j, g)}`}${window.__ver ? ` ${JSON.stringify(window.__ver(j, g))}` : ''}` }; while (window.__foto) await new Promise((r) => setTimeout(r, 20));
  };
  juego.menu(); juego.gestos.robot = robot;
  try { const r = await jugar(id, opciones); return r.fase === 'fin' ? `bien ${r.pasos} pasos, errores ${Object.values(r.errores)}` : JSON.stringify({ ...r, diario: r.diario?.slice(-3) }); } finally { fotografo = null; R.render = dibujar; juego.gestos.robot = false; }
}

// Qué parte de una pieza se ve desde la cámara (0 a 1) y qué la tapa.
export function visible(id) {
  const { juego } = window.__juego; const m = juego.mundo; const malla = m.piezas[id].malla; const cam = juego.camara.cam;
  const g = malla.geometry.attributes.position; const v = new THREE.Vector3(); const rayo = new THREE.Raycaster(); const tapan = {};
  let bien = 0; let n = 0;
  const lista = m.interactivos.filter((o) => { let p = o; while (p) { if (!p.visible) return false; p = p.parent; } return !(o === m.cuerpo && o.material.transparent); });
  if (!m.vano.material.transparent) lista.push(m.vano, m.capo);
  for (let i = 0; i < g.count; i += Math.max(1, Math.floor(g.count / 50))) {
    v.fromBufferAttribute(g, i).applyMatrix4(malla.matrixWorld);
    const p = v.clone().project(cam); if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1) { n++; tapan.fuera = (tapan.fuera || 0) + 1; continue; }
    rayo.set(cam.position, v.clone().sub(cam.position).normalize());
    const h = rayo.intersectObjects(lista, false)[0]; n++;
    if (!h || h.object === malla || h.distance > v.distanceTo(cam.position) - 0.01) bien++; else { const k = h.object.userData.id; tapan[k] = (tapan[k] || 0) + 1; }
  }
  return { ve: +(bien / n).toFixed(2), tapan };
}
// Mide la vista de cada pieza del motor sin jugar. alto: con la camioneta en el elevador.
export async function vistas(alto = false, ids) {
  const { juego: j } = window.__juego; const r = {};
  await j.mundo.elevador.mover(alto, 0);
  for (const id of ids || Object.keys(j.mundo.piezas).filter((k) => j.mundo.piezas[k].padre === j.mundo.motor && j.mundo.piezas[k].vista)) {
    j.enfocar(id); await correr(() => false, 45); const v = visible(id); r[id] = `${v.ve} ${JSON.stringify(v.tapan)}`;
  }
  return r;
}
// Sin dibujar, para probar todo más rápido.
export function rapido() { const { renderer, escena, juego } = window.__juego; renderer.render = () => { escena.updateMatrixWorld(); juego.camara.cam.updateMatrixWorld(); }; }

// Dibuja solo uno de cada tantos cuadros: el juego corre completo y se siguen contando los dibujos, pero termina mucho antes.
export function ligero(cada = 6) {
  const { renderer, escena, juego } = window.__juego; const dibujar = renderer.render; let n = 0;
  renderer.setPixelRatio(1); renderer.setSize(240, 180, false);
  renderer.render = (e, c) => { if (n++ % cada === 0) dibujar.call(renderer, e, c); else { escena.updateMatrixWorld(); juego.camara.cam.updateMatrixWorld(); } };
}

// Corre el juego a su velocidad normal un momento. Da los cuadros por segundo y los ms que gastan la tarjeta gráfica y el procesador.
// calentar: tiempo que no se cuenta, mientras la tarjeta gráfica toma velocidad (en un portátil comparte energía con el procesador).
export async function real(ms = 2600, calentar = 1500) {
  const { renderer: R, cuadro } = window.__juego; const gl = R.getContext(); const reloj2 = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const enCola = []; const gpu = []; const cpu = []; const dt = []; let antes = 0; let ini = 0;
  const medio = (l, k = 0.5) => (l.length ? l.sort((a, b) => a - b)[Math.floor(l.length * k)].toFixed(1) : '?');
  return new Promise((listo) => {
    R.setAnimationLoop((t) => {
      ini = ini || t; const cuenta = t - ini > calentar;
      const q = reloj2 && gl.createQuery(); if (q) gl.beginQuery(reloj2.TIME_ELAPSED_EXT, q);
      const a = performance.now(); cuadro(t); if (cuenta) cpu.push(performance.now() - a);
      if (q) { gl.endQuery(reloj2.TIME_ELAPSED_EXT); enCola.push([q, cuenta]); }
      while (enCola.length && gl.getQueryParameter(enCola[0][0], gl.QUERY_RESULT_AVAILABLE)) { const [x, si] = enCola.shift(); if (si) gpu.push(gl.getQueryParameter(x, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(x); }
      if (cuenta) dt.push(t - antes); antes = t;
      if (t - ini < ms) return;
      R.setAnimationLoop(null); const total = dt.reduce((x, y) => x + y, 0);
      listo({ fps: Math.round((dt.length * 1000) / total), lento: medio(dt, 0.95), gpu: medio(gpu), cpu: medio(cpu) });
    });
  });
}

// Mide los sitios más pesados, uno por uno. Deben dar 60 cuadros por segundo. quien: función que mide (por defecto, "real").
export async function tiempos(quien = () => real()) {
  const { juego: j, renderer: R, escena } = window.__juego; const g = j.manejo; const m = j.mundo; const r = {};
  const dibujar = R.render; const callado = () => { R.render = () => { escena.updateMatrixWorld(); j.camara.cam.updateMatrixWorld(); }; };
  callado();
  const medir = async (nombre) => { await correr(() => false, 40); R.render = dibujar; r[nombre] = { ...await quien(nombre), dibujos: R.info.render.calls, miles: Math.round(R.info.render.triangles / 1000) }; callado(); };
  j.menu(); await medir('menú');
  const c = j.ui.casos.find((x) => x.trabajos.some((t) => t.id === 'filtro-aire')); g.piloto = true;
  j.empezar(c, c.trabajos.find((t) => t.id === 'filtro-aire'), 'aprendiz'); await medir('inicio en la vía');
  j.tocar(j.objetivo); await correr(() => j.ui.modalAbierto()); (texto('Llevarla') || texto('Empezar')).click(); j.tocar(j.objetivo);
  await correr(() => g.modo === 'viaje' && g.s > 60, 2400); await medir('manejando, adentro');
  g.cambiarVista(); await medir('manejando, desde atrás');
  await correr(() => j.partida.fase === 'inspeccion' && !j.ocupado, 2400); await medir('taller');
  const mirar = async (id, nombre) => { j.tocar(m.piezas[id].malla); await correr(() => !j.ui.ficha.hidden, 900); await medir(nombre); };
  await mirar('bomba-inyeccion', 'motor de cerca'); await mirar('radiador', 'radiador de cerca');
  await m.elevador.mover(true, 0); await mirar('carter', 'debajo, en el elevador'); await m.elevador.mover(false, 0);
  j.menu(); await jugar('corriente', { parar: 'negro' }); await medir('en la orilla, capó abierto'); await mirar('alternador', 'motor de cerca, en la vía');
  R.render = dibujar; return r;
}

// Mide la velocidad en plena mitad de los movimientos de un trabajo, con la mano moviéndose sin parar. cuales: comienzos de título; vacío, todos.
export async function tiemposManos(id, cuales = []) {
  const { renderer: R, escena, juego: j, cuadro } = window.__juego; const dibujar = R.render; const r = {};
  const callado = () => { R.render = () => { escena.updateMatrixWorld(); j.camara.cam.updateMatrixWorld(); }; };
  fotografo = async (_, g) => {
    const { op } = g; const nombre = `${op.tipo}: ${op.titulo}`; if (r[nombre] || (cuales.length && !cuales.some((x) => op.titulo.startsWith(x)))) return;
    R.render = dibujar; window.__juego.cuadro = (t) => { const s = Math.sin(t / 180); op.cada?.(0.4 + 0.2 * s); op.mirar?.(g.cx + s * 70, g.cy); op.apuntar?.(g.cx + s * 90, g.cy + s * 40); op.mover?.(s); cuadro(t); };
    r[nombre] = { ...await real(2300, 900), dibujos: R.info.render.calls, miles: Math.round(R.info.render.triangles / 1000) }; window.__juego.cuadro = cuadro; callado();
  };
  callado(); j.menu(); j.gestos.robot = 'raton';
  try { await jugar(id); } finally { fotografo = null; j.gestos.robot = false; R.render = dibujar; }
  return r;
}

// Se sale al menú en distintos momentos del manejo y revisa que no quede nada a medias.
export async function salidas() {
  const { juego: j } = window.__juego; const m = j.mundo; const g = j.manejo; const r = {};
  const telon = () => +j.ui.telon.style.opacity;
  const montar = async (id) => {
    const c = j.ui.casos.find((x) => x.trabajos.some((t) => t.id === id));
    j.menu(); j.empezar(c, c.trabajos.find((t) => t.id === id), 'aprendiz');
    j.tocar(j.objetivo); await correr(() => j.ui.modalAbierto());
    (texto('Llevarla') || texto('Empezar')).click(); j.tocar(j.objetivo);
  };
  const enTaller = (que) => async (id) => { j.menu(); await jugar(id, { parar: 'inspeccion' }); await correr(() => telon() === 0 && !j.ocupado); que(); };
  const ruta = enTaller(() => { j.ocupado = true; j.probarEnVia(); }); const neutro = enTaller(() => { j.ocupado = true; g.probar({}); });
  const momentos = [
    ['caminando a la puerta', 'tapon', montar, () => j.personaje.pos.x < -0.2 && !g.activo],
    ['abriendo la puerta', 'tapon', montar, () => g.activo && j.ui.cabina.el.hidden],
    ['esperando la llave', 'tapon', montar, () => g.pide === 'llave', false],
    ['dando arranque', 'tapon', montar, () => g.dando > 0.6],
    ['mirando los testigos', 'tapon', montar, () => g.prendido && Boolean(g.testigos)],
    ['andando', 'tapon', montar, () => g.modo === 'viaje' && g.s > 90],
    ['llegando', 'tapon', montar, () => g.modo === 'llega' && telon() > 0.4],
    ['entrando al taller', 'tapon', montar, () => j.partida.fase === 'inspeccion' && telon() > 0.2],
    ['pidiendo la grúa', 'sensor', montar, () => g.texto.startsWith('Así no se puede')],
    ['llega la grúa', 'sensor', montar, () => j.ui.telon.textContent.startsWith('Llega') && telon() > 0.5],
    ['en la grúa', 'sensor', montar, () => g.modo === 'grua'],
    ['saliendo a prueba de ruta', 'filtro-aire', ruta, () => telon() > 0.5],
    ['en prueba de ruta', 'filtro-aire', ruta, () => g.modo === 'viaje' && g.s > 100],
    ['volviendo de la prueba', 'filtro-aire', ruta, () => g.modo === 'llega' && telon() > 0.5],
    ['bajándose', 'filtro-aire', ruta, () => m.guardados === null && g.activo && g.modo === null && telon() === 0 && !g.prendido && j.ui.cabina.el.hidden],
    ['probando en neutro', 'tapon', neutro, () => g.modo === 'neutro' && g.vueltas > 0.4],
  ];
  for (const [nombre, id, preparar, cuando, piloto = true] of momentos) {
    g.piloto = piloto; await preparar(id); g.piloto = piloto;
    if (!await correr(cuando, 2400)) { r[nombre] = 'no llegó a ese momento'; continue; }
    j.menu(); await correr(() => false, 90);
    const mal = Object.entries({
      camara: j.camara.modo !== 'menu', lente: Math.abs(j.camara.cam.fov - 50) > 0.5, tablero: !j.ui.cabina.el.hidden, telon: telon() !== 0, manejo: g.activo || g.prendido || g.esperas.length > 0,
      via: m.enVia || m.paisaje.grupo.visible, camioneta: m.camioneta.position.length() > 0.01 || Math.abs(m.camioneta.rotation.y) > 0.001, grua: m.paisaje.grua.visible, tiembla: Boolean(m.vibrar),
      guardados: Boolean(m.guardados), taller: !m.delTaller.every((o) => o.visible), pantalla: !j.ui.taller.hidden, ocupado: j.ocupado, mecanico: !j.personaje.g.visible,
    }).filter(([, si]) => si).map(([k]) => k);
    r[nombre] = mal.length ? `MAL: ${mal.join(', ')}` : 'limpio';
  }
  g.piloto = true; const final = await jugar('tapon', { parar: 'inspeccion' }); r.despues = final.parado || final;
  return r;
}

// Lo mismo, pero saliendo a mitad de un movimiento de las manos. parte y de: para repartir los momentos entre varias pruebas.
// cede: cuando el mecánico lo está terminando (tecla N)
const A_MEDIAS = [
  ['Levanta el capó', 'tapon'], ['Levanta el capó', 'recalentada'], ['Saca la varilla', 'tapon'], ['Límpiala con el trapo', 'tapon'], ['Revisar el contorno', 'tapa-valvulas'], ['Destapa la boca', 'cambio-aceite'],
  ['Sube la camioneta', 'tapon'], ['Medir la batería', 'bornes'], ['Mueve el borne', 'bornes'], ['Afloja la tuerca', 'bornes'], ['Cepillar', 'bornes'], ['Jala hasta', 'filtro-aire'], ['Limpiar por dentro', 'filtro-aire'],
  ['Gira hasta', 'tapa-radiador'], ['Abre la abrazadera', 'manguera'], ['Envuelve', 'recalentada'], ['Bombea el gato', 'llanta'], ['Abre la válvula', 'llanta'], ['Baja la camioneta', 'cambio-aceite'],
  ['Hunde la correa', 'correa-floja'], ['Raspar', 'carter'], ['Haz palanca', 'carter'], ['Jala la caja', 'reten'], ['Bombea el pedal', 'reten'], ['Rojo', 'corriente'],
  ['Levanta el capó', 'sensor', true], ['Sube la camioneta', 'carter', true], ['Afloja la tuerca', 'bateria', true], ['Limpiar óxido', 'manguera', true], ['Bombea el gato', 'llanta', true], ['Raspar', 'carter', true],
];
export async function salidasManos(parte = 0, de = 1) {
  const { juego: j } = window.__juego; const m = j.mundo; const { manos, gestos, ui } = j; const r = {}; const FUERA = {};
  const puestas = () => JSON.stringify(Object.values(m.herramientas).map((h) => h.visible && [h.parent?.uuid, ...h.position.toArray(), ...h.scale.toArray()].map((x) => (typeof x === 'number' ? +x.toFixed(3) : x))));
  j.menu(); await correr(() => false, 60); const capo = m.capo.rotation.z; const tablero = puestas();
  for (const [i, [titulo, id, cede]] of A_MEDIAS.entries()) {
    if (i % de !== parte) continue;
    const nombre = `${titulo} (${id})${cede ? ' cedido' : ''}`; gestos.robot = 'raton'; let llego = false;
    fotografo = async (_, g) => {
      if (!g.op.titulo.startsWith(titulo)) return;
      llego = true; if (cede) { tecla('keydown', 'KeyN'); gestos.robot = false; await correr(() => false, 6); }
      throw FUERA;
    };
    j.menu();
    try { await jugar(id); } catch (e) { if (e !== FUERA) { r[nombre] = `ERROR ${e.stack}`; continue; } } finally { fotografo = null; gestos.robot = false; mano = null; }
    if (!llego) { r[nombre] = 'no llegó a ese momento'; continue; }
    j.menu(); await correr(() => false, 90);
    const mal = Object.entries({
      gesto: Boolean(gestos.op) || gestos.abajo || gestos.teclas.size > 0, herramienta: Boolean(manos.util) || puestas() !== tablero, cerca: manos.cerca, estorba: Object.keys(manos.estorba).length > 0,
      manos: manos.manos.mallas.some((x) => x.visible), mugre: manos.mugre.malla.visible, guia: !ui.gestos.pie.hidden || !ui.gestos.aro.hidden || !ui.gestos.puntos.hidden, linterna: !ui.gestos.noche.hidden, cinturon: ui.raiz?.classList.contains('conGesto'),
      capo: Math.abs(m.capo.rotation.z - capo) > 0.001, camara: j.camara.modo !== 'menu', camioneta: m.camioneta.position.length() > 0.01, ocupado: j.ocupado, mecanico: !j.personaje.g.visible, carro: Object.entries(window.__juego.mat).some(([k, x]) => ['carro', 'chasis', 'columna'].includes(k) && x.transparent),
    }).filter(([, si]) => si).map(([k]) => k);
    r[nombre] = mal.length ? `MAL: ${mal.join(', ')}` : 'limpio';
  }
  gestos.robot = false; j.menu(); const final = await jugar('sensor', { parar: 'reparacion' }); r.despues = final.parado || final;
  return r;
}

// Juega una lista de trabajos seguidos y resume. Sin lista: todos.
export async function todos(ids, opciones) {
  const { juego } = window.__juego; const lista = ids || juego.ui.casos.flatMap((c) => c.trabajos.map((t) => t.id));
  window.__resumen = {};
  for (const id of lista) {
    juego.menu();
    let r; try { r = await jugar(id, opciones); } catch (e) { r = { error: e.stack.slice(0, 400) }; }
    window.__resumen[id] = r.fase === 'fin' ? `bien ${r.pasos} pasos, ${r.maximo} dibujos, errores ${Object.values(r.errores)}` : { ...r, diario: r.diario?.slice(-3) };
  }
  window.__resumen.listo = true;
  return window.__resumen;
}

export async function responder() {
  await new Promise((r) => setTimeout(r, 60));
  while (document.querySelector('.opcion')) {
    const t = document.querySelector('.dialogo h2').textContent;
    const caso = window.__juego.juego.partida.caso;
    const q = [...caso.trabajos.flatMap((x) => x.quiz), ...caso.quizGeneral].find((x) => x.p === t);
    [...document.querySelectorAll('.opcion')].find((b) => b.textContent === q.o[q.c]).click();
    (texto('Siguiente') || texto('Terminar')).click();
    await new Promise((r) => setTimeout(r, 30));
  }
  return document.querySelector('.dialogo')?.innerText;
}

// Toca una pieza por su id y espera a que la cámara llegue.
export async function ir(id) {
  const { juego: j } = window.__juego;
  j.tocar(j.mundo.piezas[id].malla);
  await correr(() => !j.ui.ficha.hidden || j.ui.modalAbierto(), 500);
  await correr(() => false, 40);
  return id;
}
