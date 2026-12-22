// Lo que se hace con las manos además de quitar y poner: limpiar, alumbrar, medir, sentir si algo tiene juego…
// Cada paso del JSON puede pedir uno con "gesto": "buscar" o "gesto": { "tipo": "frotar", "mugre": "sulfato" }.
// Si no lo pide, sale de la herramienta: ver SEGUN.
import * as THREE from 'three';
import { animar, esperar, llevar } from '../nucleo/animacion.js';
import { son } from '../nucleo/sonido.js';
import { LUGARES as P } from '../mundo/medidas.js';
import { Trozo, hundir } from '../mundo/trozos.js';
import { tornillosDe } from '../mundo/tornillos.js';
import { HOJA, enHoja } from '../mundo/motor.js';
import { V, esfera, centroDe } from './manos.js';

// Qué gesto y qué mugre van con cada herramienta
const SEGUN = {
  trapo: { tipo: 'frotar', mugre: 'grasa' }, cepillo: { tipo: 'frotar', mugre: 'oxido' }, espatula: { tipo: 'frotar', mugre: 'empaque' }, desengrasante: { tipo: 'frotar', mugre: 'grasa' },
  linterna: { tipo: 'buscar' }, multimetro: { tipo: 'tocar', nombres: ['Punta negra', 'Punta roja'] }, destornillador: { tipo: 'tocar' }, alicate: { tipo: 'mover' },
};
const COMO = { cepillo: 'Con el clic oprimido, cepilla de lado a lado', espatula: 'Con el clic oprimido, raspa de lado a lado', desengrasante: 'Con el clic oprimido, rocía de lado a lado' };
const idDe = (t) => t.objetivo || t.pieza;
// Lo que pide el JSON (un gesto o varios seguidos), completado con lo que trae la herramienta
function gestosDe(t) {
  const base = SEGUN[t.herramienta] || { tipo: 'buscar' };
  return [t.gesto || base].flat().map((g) => (typeof g === 'string' ? { tipo: g } : g)).map((g) => ({ ...(g.tipo === base.tipo && base), ...g }));
}

// Hace el trabajo de un paso. Vuelve cuando el jugador termina.
export async function trabajar(m, t) { for (const g of gestosDe(t)) await OFICIOS[g.tipo](m, t, g); }

// Sitio de una pieza en el motor, aunque ahora esté en la mesa
const sitioDe = (p) => { p.padre.updateWorldMatrix(true, false); return p.padre.localToWorld(p.pos.clone()); };

// Acerca la cámara al punto donde se trabaja y lo devuelve
function encuadrar(m, t, g) {
  const { piezas, motor } = m.mundo; const id = g.pieza || idDe(t); const p = piezas[t.vista || id];
  m.enfocar(idDe(t), t.vista); motor.updateWorldMatrix(true, false);
  const medio = g.puntos && g.puntos.reduce((s, q) => s.add(new THREE.Vector3(q[0], q[1], q[2])), new THREE.Vector3()).divideScalar(g.puntos.length);
  const c = g.en ? (g.pieza ? piezas[id].malla : motor).localToWorld(V(g.en)) : medio && !g.pieza ? motor.localToWorld(medio) : t.vista ? sitioDe(p) : centroDe(p);
  const radio = Math.min(m.j.camara.mRadio, g.radio || 0.85); const cara = g.cara && V(g.cara).transformDirection(motor.matrixWorld); // cara: hacia dónde mira lo que se limpia
  m.acercar(c, cara ? m.desde(c, cara, m.atras, radio).dir : m.atras.clone(), radio);
  return c;
}

// Reparte puntos sobre lo que se ve alrededor de "c", en un óvalo de rx por ry pixeles
function sembrar(m, c, cuantos, rx, ry, lejos) {
  const q = c.clone().project(m.ojo); const solidos = m.solidos(); const r = []; const v = new THREE.Vector2();
  for (let i = 0; i < cuantos * 2 && r.length < cuantos; i++) {
    const l = Math.sqrt((i + 0.5) / (cuantos * 1.3)); const a = i * 2.4;
    m.rayo.setFromCamera(v.set(q.x + (Math.cos(a) * l * rx * 2) / innerWidth, q.y + (Math.sin(a) * l * ry * 2) / innerHeight), m.ojo);
    const h = m.rayo.intersectObjects(solidos, false)[0]; if (!h || h.point.distanceTo(c) > lejos) continue;
    const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.dot(m.rayo.ray.direction) > 0) n.negate();
    r.push({ p: h.point.addScaledVector(n, 0.0008), n, r: ((24 + (i % 3) * 7) * 0.93 * h.distance) / innerHeight });
  }
  return r.length ? r : [{ p: c, n: m.atras.clone(), r: 0.03 }];
}

const OFICIOS = {
  // Limpiar. mugre: ver mundo/mugre.js. ancho y alto: hasta dónde está sucio, en pixeles
  async frotar(m, t, g) {
    const c = encuadrar(m, t, g); const { efectos } = m.mundo; const { mugre } = m; const lava = ['lavar', 'parchar'].includes(t.anim) || (t.anim === 'limpiar' && m.j.partida.fase === 'inspeccion'); // se lleva la fuga
    const centros = g.puntos ? g.puntos.map((p) => m.mundo.motor.localToWorld(V(p))) : [c];
    const lugares = g.lugares?.map((p) => ({ p, n: m.atras.clone(), r: 0.009, de: 0 })) || centros.flatMap((q, de) => sembrar(m, q, Math.floor(18 / centros.length), g.ancho || 135, g.alto || 82, g.lejos || 0.22).map((s) => ({ ...s, de })));
    mugre.poner(g.mugre, lugares, g.mugre === 'vaselina');
    const aqui = mugre.centro(c.clone()); const falta = aqui.clone(); // el aro se corre poco a poco a donde todavía falta
    m.tomar(t.herramienta); const pantalla = (p) => m.g.pantalla(p);
    await m.g.hacer({
      tipo: 'frotar', titulo: g.titulo || t.accion, como: g.como || COMO[t.herramienta], punto: () => aqui.lerp(mugre.centro(falta), 0.12), sonido: t.herramienta === 'desengrasante' ? son.rocia : son.frota,
      pasar: (x, y, n) => mugre.pasar(x, y, n, pantalla), foco: () => pantalla(mugre.sucio.p), mirar: (x, y) => posar(m, x, y), borrar: (k) => mugre.borrar(k), cada: (k) => { if (lava) efectos.limpiando(k); g.avanza?.(k); },
    });
    mugre.quitar(); if (lava) efectos.limpiar();
  },

  // Mirar de cerca, con linterna o sin ella
  async buscar(m, t, g) {
    const c = encuadrar(m, t, g); const { piezas, motor, efectos } = m.mundo; const luz = t.herramienta === 'linterna'; const { mancha } = efectos;
    const falla = mancha && esfera(mancha); const cerca = falla && falla.distanceTo(c) < 0.32;
    const puntos = g.puntos ? g.puntos.map((p) => motor.localToWorld(V(p))) : m.sitios(piezas[g.pieza || idDe(t)].malla, g.cuantos || 3, cerca && falla);
    m.tomar(luz ? 'linterna' : null); const plano = new THREE.Plane().setFromNormalAndCoplanarPoint(m.atras, c); const p = new THREE.Vector3();
    await m.g.hacer({
      tipo: 'buscar', titulo: g.titulo || t.accion, como: luz ? 'Pasa la luz por cada círculo' : 'Lleva la mano a cada círculo', puntos: puntos.map((en) => ({ en })),
      apuntar: (x, y) => { if (m.g.rayo(x, y).ray.intersectPlane(plano, p)) m.apuntar(p, m.atras); if (luz) m.j.ui.gestos.luz(x, y); },
    });
    m.j.ui.gestos.luz(null);
  },

  // Tocar unos puntos en orden: las puntas del multímetro, una pinza, un repuesto pequeño
  async tocar(m, t, g) {
    const c = encuadrar(m, t, g); const { piezas, motor } = m.mundo; const base = g.pieza || g.suelta ? piezas[g.pieza || idDe(t)].malla : motor;
    const puntos = g.puntos ? g.puntos.map(([x, y, z, nombre]) => ({ en: base.localToWorld(new THREE.Vector3(x, y, z)), nombre })) : m.sitios(piezas[idDe(t)].malla, g.cuantos || 2).map((en, i) => ({ en, nombre: g.nombres?.[i] }));
    if (g.mugre) m.mugre.poner(g.mugre, puntos.map(({ en }) => ({ p: en, n: m.atras.clone(), r: 0.024 })));
    m.tomar(t.herramienta); const lejos = c.clone().addScaledVector(m.codo, 0.05).addScaledVector(m.atras, 0.09); let a = lejos;
    const ir = async (b, seg) => { const de = a; a = b; await animar(seg, (k) => m.apuntar(de.clone().lerp(b, k), m.atras)); };
    m.apuntar(lejos, m.atras);
    const toca = async (i) => {
      const { en } = puntos[i]; if (t.herramienta === 'multimetro') m.lado(puntos.length > 2 || i % 2 ? 1 : -1);
      await ir(en, 0.5); (g.sonido ? son[g.sonido] : son.tic)(); if (g.mugre) m.mugre.puntos[i].vida = 0; m.mugre.repintar();
      await g.toca?.(i); await animar(0.2, () => {}); await ir(en.clone().lerp(lejos, 0.55), 0.34);
    };
    await m.g.hacer({ tipo: 'tocar', titulo: g.titulo || t.accion, como: g.como, puntos: puntos.map((p) => ({ ...p, toca })) });
    if (g.alFinal) son[g.alFinal]();
  },

  // Mover algo de lado a lado para sentir si tiene juego. trozo: solo una parte de la pieza. cuanto: radianes. corre: metros
  async mover(m, t, g) {
    encuadrar(m, t, g); const { malla } = m.mundo.piezas[g.pieza || idDe(t)]; const c = g.en ? m.mundo.motor.localToWorld(V(g.en)) : m.sitios(malla, 1)[0]; const eje = V(g.eje || [0, 1, 0]);
    const q = malla.quaternion.clone(); const parte = g.trozo && Trozo.de(malla, malla.geometry.userData.trozos[g.trozo]); const cl = malla.worldToLocal(c.clone());
    m.tomar(null); const lado = m.der;
    const mover = (s) => {
      if (parte) parte.girar(cl, eje, s * (g.cuanto || 0), s * (g.corre || 0)); else malla.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(eje, s * (g.cuanto ?? 0.012)));
      m.apuntar(c.clone().addScaledVector(lado, s * (parte ? 0.004 : 0.008)).addScaledVector(m.atras, 0.02), m.atras);
    };
    mover(0);
    await m.g.hacer({ tipo: 'mover', titulo: g.titulo || t.accion, veces: g.veces || 3, punto: () => c, sonido: g.sonido ? son[g.sonido] : undefined, mover });
    mover(0);
  },

  // Darle vueltas a una parte: una llave de drenaje, el cigüeñal, el ventilador. con: otras piezas que giran igual
  async girar(m, t, g) {
    const c = encuadrar(m, t, g); const { piezas } = m.mundo; const malla = piezas[g.pieza || idDe(t)].malla; const n = V(g.eje).transformDirection(malla.matrixWorld);
    const parte = g.trozo && Trozo.de(malla, malla.geometry.userData.trozos[g.trozo]); const cl = malla.worldToLocal(c.clone()); const giran = [...(g.trozo ? [] : [malla]), ...(g.con || []).map((id) => piezas[id].malla)].map((o) => [o, o.quaternion.clone()]);
    const { dir } = m.desde(c, n, m.atras, 0.62); m.acercar(c, dir, g.radio || 0.62); m.tomar(g.mano ? null : t.herramienta, 0.95);
    const marco = m.marco(n); const s = g.aprieta ? -1 : 1; const vueltas = g.vueltas || 0.8; const q = new THREE.Quaternion(); const eje = V(g.eje);
    const poner = (k) => { const a = s * k * vueltas * Math.PI * 2; parte?.girar(cl, eje, a, g.sale ? g.sale * k : 0); for (const [o, q0] of giran) o.quaternion.copy(q0).multiply(q.setFromAxisAngle(eje, a)); g.cada?.(k); };
    const brazo = g.brazo || 0; // dónde se agarra: a qué distancia del centro
    await m.g.hacer({
      tipo: 'girar', titulo: g.titulo || t.accion, punto: () => c, marco, sentido: s, vueltas, verbo: g.verbo, cada: poner, sonido: g.sonido ? son[g.sonido] : undefined,
      mango: (a) => (m.uso && !m.uso.plana ? m.llave(c, marco, a) : m.tapa(c.clone().addScaledVector(marco.u, Math.cos(a) * brazo).addScaledVector(marco.w, Math.sin(a) * brazo), marco, a)),
    });
    if (g.vuelve) await animar(1, (k) => poner(1 - k));
  },

  // Subir y bajar algo con la mano: la perilla de cebado
  async bombear(m, t, g) {
    const c = encuadrar(m, t, g); const { malla } = m.mundo.piezas[idDe(t)]; const parte = Trozo.de(malla, malla.geometry.userData.trozos[g.trozo]); const M = new THREE.Matrix4(); const p = c.clone().add(new THREE.Vector3(0, 0.045, 0));
    m.tomar(null); const palanca = (k) => { parte.mover(M.makeTranslation(0, -g.baja * k, 0)); m.manos.apoyar(p.clone().setY(p.y - g.baja * k), new THREE.Vector3(0, 1, 0), m.codo.clone().setY(0.25), 0, 0.05); };
    palanca(0); await m.g.hacer({ tipo: 'bombear', titulo: g.titulo || t.accion, veces: g.veces || 4, punto: () => p, palanca }); palanca(0);
  },

  // Oprimir con el dedo y ver cuánto cede: la correa
  async hundir(m, t, g) {
    const c = encuadrar(m, t, g); const { malla } = m.mundo.piezas[idDe(t)]; const n = V(g.eje).normalize(); const cede = hundir(malla, malla.worldToLocal(c.clone()), n, 0.085);
    m.tomar(null); const oprimir = (k) => { cede(-(g.cuanto || 0.012) * k); m.apuntar(c.clone().addScaledVector(n, 0.004 - 0.012 * k), n); }; let hondo = 0;
    oprimir(0);
    await m.g.hacer({ tipo: 'sostener', titulo: g.titulo || t.accion, como: 'Oprime con el dedo: deja el clic oprimido', seg: 2, punto: () => c, oprime: (si) => { const de = hondo; hondo = si ? 1 : 0; animar(0.45, (k) => oprimir(de + (hondo - de) * k)); }, cada: () => {} });
    await esperar(0.2); oprimir(0);
  },

  // La varilla: sacarla, limpiarla, meterla hasta el fondo, volver a sacarla y mirar la punta de cerca
  async varilla(m, t) {
    const r = m.mundo.recorrido('varilla'); const { malla } = m.mundo.piezas.varilla; const { mojar } = malla.userData;
    mojar(5.5, t.sucio); // sale untada mucho más arriba del nivel, por lo que salpica: por eso se limpia y se mete otra vez
    await m.pieza('varilla', r, { titulo: 'Saca la varilla' }); malla.updateWorldMatrix(true, false);
    await OFICIOS.frotar(m, t, { mugre: 'grasa', titulo: 'Límpiala: el aceite que trae no sirve para medir', en: enHoja(0.26), pieza: 'varilla', radio: 0.55, lugares: Array.from({ length: 12 }, (_, i) => malla.localToWorld(enHoja(0.335 - i * 0.0125))), avanza: (k) => mojar(k >= 1 ? null : 5.5 - 6.3 * k, t.sucio) });
    await m.pieza('varilla', r, { entra: true, titulo: 'Métela hasta el fondo' }); mojar(t.lee ?? 0.5, t.sucio);
    await m.pieza('varilla', r, { titulo: 'Sácala otra vez, derecho y sin afán' });
    await mirarPunta(m);
  },

  // Destapar algo para mirar adentro y volver a taparlo. adentro: lo que se mira
  async destapar(m, t, g) {
    const id = idDe(t); const r = m.mundo.recorrido(id);
    const { malla } = m.mundo.piezas[id];
    await m.pieza(id, r, { titulo: g.titulo, herramienta: t.herramienta === 'trapo' ? 'trapo' : null });
    if (g.adentro) { malla.visible = false; await OFICIOS.buscar(m, { ...t, objetivo: g.adentro, vista: undefined }, { cuantos: 2, puntos: g.puntos, titulo: 'Mira cómo está por dentro' }); malla.visible = true; } else await esperar(0.6);
    m.tomar(null); await animar(1.1, (k) => r.sacar(1 - k)); son.toc();
  },

  // Aflojar o apretar sin quitar la pieza. hasta: 0 apretado … 1 suelto. vuelve: después quedan como estaban
  async tornillos(m, t, g) {
    const id = idDe(t); const lista = tornillosDe(m.mundo, id); if (g.de) lista.forEach((x) => x.poner(g.de));
    await m.tornillos(id, t.herramienta, g.hasta, { cuantos: g.cuantos, lista });
    if (g.vuelve) { await esperar(0.5); await animar(0.9, (k) => lista.forEach((x) => x.poner(g.hasta * (1 - k)))); }
  },
};
export const GESTOS = Object.keys(OFICIOS);

// Acerca los ojos a la punta de la varilla: ahí están los dos huequitos y lo mojado. Queda afuera hasta que la midas.
export async function mirarPunta(m) {
  const { malla } = m.mundo.piezas.varilla; malla.updateWorldMatrix(true, false);
  m.tomar(null); m.acercar(malla.localToWorld(enHoja(HOJA.max - 0.004)), new THREE.Vector3(0.12, 0.42, -1).normalize(), 0.13); son.tomar();
  await esperar(1.1);
}
// Medir después de echar: la sacas, el trapo la limpia de una pasada, entra hasta el fondo y la vuelves a sacar. nivel(): lo que hay en ese momento
export async function medirVarilla(m, nivel) {
  const r = m.mundo.recorrido('varilla'); const { malla } = m.mundo.piezas.varilla; const { mojar } = malla.userData; const en = (l) => malla.localToWorld(enHoja(l));
  mojar(5.5); await m.pieza('varilla', r, { titulo: 'Saca la varilla' }); malla.updateWorldMatrix(true, false);
  m.acercar(en(0.26), m.atras.clone(), 0.55); m.tomar('trapo'); let eco = 0;
  await animar(1.5, (k) => { const n = 5.5 - 6.2 * k; mojar(k >= 1 ? null : n); m.apuntar(en(Math.min(HOJA.punta, HOJA.min - (HOJA.min - HOJA.max) * n)), m.atras); if (k > eco) { eco += 0.24; son.frota(); } });
  m.tomar(null); await animar(1, (k) => r.sacar(1 - k)); son.toc(); await esperar(0.6);
  const n = nivel(); mojar(n); await m.pieza('varilla', r, { titulo: 'Sácala otra vez y mira la punta' });
  await mirarPunta(m); return n;
}
export function guardarVarilla(m) { const r = m.mundo.recorrido('varilla'); m.mundo.piezas.varilla.malla.userData.mojar(null); return animar(0.8, (k) => r.sacar(1 - k)); }

// Lleva la herramienta a donde apunta el puntero, siguiendo la superficie que se está limpiando
function posar(m, x, y) {
  const { ray } = m.g.rayo(x, y); const n = new THREE.Vector3(); const v = new THREE.Vector3(); let suma = 0; let d = 0;
  for (const s of m.mugre.puntos) { const a = m.g.pantalla(s.p); const w = 1 / ((a.x - x) ** 2 + (a.y - y) ** 2 + 500); suma += w; d += w * v.copy(s.p).sub(ray.origin).dot(ray.direction); n.addScaledVector(s.n, w); }
  m.apuntar(ray.at(d / suma, v), n.normalize());
}

// ---------- Trabajos que no son de una sola pieza ----------
// Levanta el capó con la mano, desde el borde de adelante
export async function levantarCapo(m) {
  const { mundo, j } = m; const { capo } = mundo; const borde = new THREE.Vector3(1.525, -0.15, 0.14); const punto = () => { capo.updateWorldMatrix(true, false); return capo.localToWorld(borde.clone()); };
  await j.caminarA(2.95, 0.25); j.personaje.mirarA(0, 0);
  m.acercar(new THREE.Vector3(1.9, 1.44, 0.1), new THREE.Vector3(1, 0.33, 0.62), 2.8); // cabe el capó cerrado y abierto, sin que lo tape el cuadro de abajo
  m.tomar(null);
  const recorrido = borde.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), 1.05).sub(borde); const mano = () => m.manos.apoyar(punto(), new THREE.Vector3(0.3, -1, 0), new THREE.Vector3(1, -0.3, 0.25), 0, 0.045); // la palma va debajo del borde
  mano(); son.metal();
  await m.jalar({ titulo: 'Levanta el capó', como: 'Con el clic oprimido, súbelo hacia donde va la flecha', sube: true, punto, origen: punto(), recorrido, cada: (k) => { mundo.abrirCapo(k); mano(); } });
  son.capo(); m.terminar();
}

// Botón del elevador: sube o baja mientras lo dejas oprimido
export function conElevador(m, subir) {
  return (cada) => m.g.hacer({ tipo: 'sostener', titulo: subir ? 'Sube la camioneta' : 'Baja la camioneta', como: 'Deja el clic oprimido en el botón', seg: 4, punto: () => m.mundo.elevador.boton, oprime: son.zumbido, cada });
}

// El gato de botella: se bombea para subir, y para bajar se abre la válvula
export async function gatoBotella(m, subir) {
  const { camioneta, piezas } = m.mundo; const g = piezas['gato-botella'].malla; const { trozos } = g.geometry.userData; const { rotation: r, position: p } = camioneta;
  const de = { x: r.x, z: r.z, y: p.y }; const alzar = (k) => { r.x = de.x + ((subir ? -0.075 : 0) - de.x) * k; r.z = de.z * (1 - k); p.y = de.y + ((subir ? 0.03 : 0) - de.y) * k; g.userData.ram.position.y = (subir ? k : 1 - k) * 0.09; };
  if (subir) { son.tomar(); await llevar(g, new THREE.Vector3(-1.5, 0.02, 0.4), null, 1.4); }
  const t = { objetivo: 'gato-botella' };
  if (subir) {
    m.enfocar('gato-botella'); m.acercar(g.localToWorld(new THREE.Vector3(0.08, 0.16, 0)), new THREE.Vector3(0.75, 0.3, 0.9), 0.95); m.tomar(null);
    const parte = Trozo.de(g, trozos.palanca); const eje = new THREE.Vector3(0, 0, 1); const c = new THREE.Vector3(0.082, 0.152, 0); const punta = new THREE.Vector3(0.232, 0.203, 0);
    const palanca = (k) => { const a = 0.42 - 0.8 * k; parte.girar(c, eje, a); m.empunar(g.localToWorld(punta.clone().sub(c).applyAxisAngle(eje, a).add(c)), new THREE.Vector3(1, 0.3, 0).applyAxisAngle(eje, a), m.codo); };
    palanca(0);
    await m.g.hacer({ tipo: 'bombear', titulo: 'Bombea el gato hasta despegar la llanta', veces: 5, punto: () => g.localToWorld(punta.clone()), palanca, cada: alzar });
    parte.volver();
  } else {
    await OFICIOS.girar(m, t, { pieza: 'gato-botella', trozo: 'valvula', en: [-0.03, 0.045, 0.09], eje: [0, 0, 1], vueltas: 1, titulo: 'Abre la válvula despacio', cada: alzar });
    m.terminar(); await llevar(g, new THREE.Vector3(P.lona.x + 1.85, 0, P.lona.z - 0.25), null, 1.4);
  }
}

// Cinta alrededor de la manguera: cada vuelta tapa un pedazo
export async function encintar(m, t) {
  const g = { en: [0.6, 0.985, -0.085], radio: 0.62 }; const c = encuadrar(m, t, g); const { efectos } = m.mundo; const { parche } = efectos; const total = parche.geometry.index.count; const n = new THREE.Vector3(0.11, -0.03, -0.08).normalize(); if (n.dot(m.atras) < 0) n.negate();
  m.tomar('cinta', 0.8); const marco = m.marco(n); parche.geometry.setDrawRange(0, 0); parche.visible = true;
  await m.g.hacer({ tipo: 'girar', titulo: 'Envuelve la manguera con la cinta', punto: () => c, marco, sentido: 1, vueltas: 2.5, verbo: 'para envolver', sonido: son.cinta, mango: (a) => m.rollo(c, marco, a, 0.085), cada: (k) => { parche.geometry.setDrawRange(0, Math.floor((total * k) / 3) * 3); } });
  parche.geometry.setDrawRange(0, Infinity); efectos.limpiar(); parche.visible = true;
}

// Despegar una pieza pegada, haciendo palanca con la espátula en el borde
export async function despegar(m, id) {
  const { malla, vista } = m.mundo.piezas[id]; const p = malla.position.clone(); m.enfocar(id); const [b] = m.sitios(malla, 1); const c = b.clone(); c.y = malla.geometry.boundingBox ? malla.localToWorld(malla.geometry.boundingBox.max.clone()).y - 0.012 : c.y;
  m.acercar(c, V(vista), 0.75); m.tomar('espatula'); const n = m.atras.clone().setY(0).normalize();
  const palanca = (k) => { m.apuntar(c.clone().addScaledVector(m.arriba, 0.012 * k), n.clone().addScaledVector(m.arriba, 0.5 * k).normalize()); malla.position.y = p.y - 0.006 * k; };
  palanca(0); await m.g.hacer({ tipo: 'bombear', titulo: 'Haz palanca con la espátula', veces: 2, punto: () => c, palanca, golpe: son.zafar }); malla.position.copy(p);
}
