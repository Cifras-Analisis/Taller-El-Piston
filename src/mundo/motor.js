// Lo que se desarma del motor 4JB1T: tapa de válvulas, balancines, varilla, sensor, filtro, colador y cárter.
// Coordenadas del motor: X hacia el frente, Y hacia arriba, Z hacia el lado derecho de la camioneta.
// La distribución se copió de una foto real; las formas son esquemáticas: verificar en manual de taller Isuzu 4JB1T.
import * as THREE from 'three';
import { Constructor, A } from '../nucleo/constructor.js';
import { mat } from '../nucleo/materiales.js';
import { crearBloque } from './bloque.js';
import { hueco, ronda, rosca, filtroEnroscable } from './formas.js';
import { extruir, silueta, formaBalancin, resorte, CILINDROS, VALV, TROCOIDE } from './mecanica.js';

const TAPA = ['#6d7478', 0.7, 0.42];
const FUNDIDO = ['#858b8d', 0.75, 0.42]; const PERNO = ['#c9cdb9', 0.9, 0.32];

// La hoja de la varilla: a cuántos metros del aro quedan la punta y las dos marcas
export const HOJA = { punta: 0.34, min: 0.326, max: 0.302 };
export const enHoja = (l) => new THREE.Vector3(0, -0.834 * l, 0.551 * l);

export function crearMotor(registrar, atlas) {
  const c = () => new Constructor();
  const IZQ = { abajo: [1.4, -1.25], arriba: [1.4, -0.85] };

  crearBloque(registrar, IZQ);

  // ---------- Tapa de válvulas, llenado, varilla ----------
  const tv = c();
  tv.caja(0.535, 0.014, 0.198, TAPA, [0, 0.977, 0], [0, 0, 0], 0.006);
  tv.caja(0.52, 0.062, 0.178, TAPA, [0, 1.004, 0], [0, 0, 0], 0.03);
  for (const z of [-0.052, 0.052]) tv.capsula([-0.21, 1.034, z], [0.14, 1.034, z], 0.0045, FUNDIDO, 8);
  for (const x of [-0.16, 0.13]) { tv.cil(0.015, 0.017, 0.008, A.negro, [x, 1.036, 0], 'y', 16); tv.cil(0.0095, 0.0095, 0.012, PERNO, [x, 1.044, 0], 'y', 6); }
  tv.torno([[0.04, 0], [0.038, 0.012], [0.032, 0.016]], TAPA, [0.215, 1.03, 0.055], 'y', 22); // cuello de llenado
  tv.torno([[0.028, 0], [0.03, 0.02], [0.024, 0.028], [0, 0.029]], A.negro, [-0.22, 1.03, 0.05], 'y', 20); // respiradero
  tv.tubo([[-0.22, 1.05, 0.05], [-0.225, 1.052, 0.1], [-0.2, 1.02, 0.15], [-0.14, 0.99, 0.18]], 0.009, A.caucho, 14);
  const mTapa = tv.malla([0, 1.0, 0]);
  registrar('tapa-valvulas', mTapa, { ...IZQ, vista: [0.7, 1.4, -0.5], radio: 1.0, salida: [0, 0.2, 0], mesa: [-0.35, 0.05, [0, 0, 0]], lleva: ['tapa-aceite'], carga: true });
  mTapa.add(atlas.calca('isuzu', 0.15, 0.036, [-0.075, 0.036, 0], [-Math.PI / 2, 0, Math.PI / 2]));
  const ep = c();
  for (const z of [-1, 1]) ep.caja(0.535, 0.008, 0.012, A.negro, [0, 0.968, 0.092 * z], [0, 0, 0], 0.003);
  for (const x of [-1, 1]) ep.caja(0.012, 0.008, 0.19, A.negro, [0.262 * x, 0.968, 0], [0, 0, 0], 0.003);
  registrar('empaque-tapa', ep.malla([0, 0.968, 0]), { ...IZQ, vista: [0.7, 1.4, -0.5], radio: 0.9, salida: [0, 0.16, 0] });
  // Balancines: solo se ven sin la tapa de válvulas. Cada cilindro tiene dos: el de escape y el de admisión
  const bl = c(); const E = VALV.eje;
  bl.cil(0.0105, 0.0105, 0.5, A.acero, [0, E.y, E.z], 'x', 18);
  const pata = extruir(silueta([[0.969, E.z - 0.021], [0.969, E.z + 0.021], [0.978, E.z + 0.021], [E.y + 0.002, E.z + 0.0155], [E.y + 0.014, E.z + 0.008], [E.y + 0.014, E.z - 0.008], [E.y + 0.002, E.z - 0.0155], [0.978, E.z - 0.021]]), 0.019, 0.002);
  for (const x0 of CILINDROS) {
    bl.agregar(pata, FUNDIDO, [x0, 0, 0]).cil(0.0075, 0.0075, 0.009, PERNO, [x0, E.y + 0.0185, E.z], 'y', 6); // soporte del eje
    for (const d of VALV.x) {
      formaBalancin(bl, [x0 + d, E.y, E.z]); resorte(bl, [x0 + d, VALV.asiento, VALV.z]);
      bl.torno([[0.0036, 0], [0.0118, 0], [0.0118, 0.0045], [0.006, 0.007], [0.0036, 0.007], [0.0036, 0.009], [0, 0.01]], A.acero, [x0 + d, 0.98, VALV.z], 'y', 20); // platillo y punta de la válvula
      bl.cil(0.0042, 0.0042, 0.018, A.acero, [x0 + d, 0.978, VALV.empuja], 'y', 10); // varilla empujadora: viene desde las levas
    }
  }
  registrar('balancines', bl.malla([0, 0.99, 0]), { ...IZQ, vista: [0.5, 1.4, -0.7], radio: 0.8 });

  // Tapa de llenado: negra, como la de la foto
  const tl = c();
  tl.torno([[0.036, 0], [0.037, 0.014], [0.03, 0.02], [0, 0.021]], ['#17191b', 0.05, 0.5], [0.215, 1.046, 0.055], 'y', 24);
  tl.caja(0.056, 0.014, 0.013, ['#17191b', 0.05, 0.5], [0.215, 1.071, 0.055], [0, 0.6, 0], 0.005);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; tl.capsula([0.215 + Math.cos(a) * 0.036, 1.049, 0.055 + Math.sin(a) * 0.036], [0.215 + Math.cos(a) * 0.036, 1.058, 0.055 + Math.sin(a) * 0.036], 0.0032, ['#17191b', 0.05, 0.5], 6); }
  registrar('tapa-aceite', tl.malla([0.215, 1.055, 0.055]), { vista: [0.9, 1.0, -0.3], radio: 0.85, abajo: [2.0, -1.25], arriba: [1.4, -0.85], salida: [0, 0.14, 0], giro: 'y' });

  const va = c();
  const v = (t, l = 0) => [-0.06 + l, 0.945 + t * 0.834, -0.362 - t * 0.551]; // sobre la línea del tubo guía
  va.aro(0.02, 0.005, A.amarillo, v(0.045), 'z', 22);
  va.capsula(v(0), v(0.022), 0.0065, A.amarillo, 10);
  va.barra(v(-0.34), v(0), 0.0065, 0.0016, A.acero);
  // Los dos huequitos cerca de la punta: el de abajo es el mínimo y el de arriba el máximo
  const lamina = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.834, -0.551).normalize());
  const hoyo = new THREE.CylinderGeometry(0.0013, 0.0013, 0.0019, 12).rotateX(Math.PI / 2).applyQuaternion(lamina);
  for (const l of [HOJA.min, HOJA.max]) va.agregar(hoyo, ['#0b0d0f', 0, 0.9], v(-l));
  const mVarilla = va.malla(v(0));
  // Aceite pegado a la hoja: se estira desde la punta hasta donde llegó el nivel
  const aceite = new THREE.Mesh(new THREE.BoxGeometry(0.0074, 1, 0.0025).translate(0, 0.5, 0), mat.pelicula);
  aceite.quaternion.copy(lamina); aceite.visible = false; aceite.raycast = () => {}; mVarilla.add(aceite);
  mVarilla.userData.mojar = (n, sucio) => { // n: 0 mínimo, 1 máximo, null seca
    aceite.visible = n !== null; if (n === null) return;
    const hasta = Math.min(HOJA.punta - 0.002, HOJA.min - (HOJA.min - HOJA.max) * n); aceite.scale.y = HOJA.punta - hasta;
    aceite.position.set(0, -0.834 * HOJA.punta, 0.551 * HOJA.punta); mat.pelicula.color.set(sucio ? 0x120b07 : 0x9a5a10); mat.pelicula.opacity = sucio ? 0.9 : 0.72;
  };
  registrar('varilla', mVarilla, { vista: [0.35, 0.7, -1], radio: 0.9, abajo: [1.3, -1.25], arriba: [1.3, -0.85], salida: [0, 0.34, -0.22] });

  // ---------- Sensor de presión ----------
  const se = c();
  rosca(se, 0.0105, 0.022, A.laton, [-0.2, 0.73, -0.1395], 'z', 11); hueco(se, 0.0028, [-0.2, 0.73, -0.1283], 'z'); // por este huequito siente la presión
  se.cil(0.021, 0.021, 0.0125, A.laton, [-0.2, 0.73, -0.1585], 'z', 6).cil(0.0185, 0.0205, 0.003, A.laton, [-0.2, 0.73, -0.1662], 'z', 24);
  se.torno([[0.0, -0.0275], [0.0095, -0.0275], [0.0115, -0.0255], [0.0125, -0.0165], [0.0172, -0.0135], [0.018, -0.011], [0.018, 0.0]], ['#31383f', 0.1, 0.5], [-0.2, 0.73, -0.1675], 'z', 24);
  se.caja(0.0068, 0.0009, 0.013, A.laton, [-0.2, 0.73, -0.2005]); // el borne del cable
  registrar('sensor-presion', se.malla([-0.2, 0.73, -0.165]), { ...IZQ, abajo: [1.15, -1.25], arriba: [1.15, -0.85], vista: [0.35, 0.03, -1], radio: 0.7, salida: [0, 0, -0.12], giro: 'z', mesa: [0.62, -0.2, [0, 0, 0]] });
  const co = c();
  co.caja(0.03, 0.03, 0.032, ['#c4301f', 0, 0.5], [-0.2, 0.73, -0.213], [0, 0, 0], 0.008);
  co.tubo([[-0.2, 0.73, -0.225], [-0.23, 0.76, -0.25], [-0.34, 0.86, -0.24], [-0.58, 0.92, -0.2]], 0.006, A.negro, 20);
  registrar('conector-sensor', co.malla([-0.2, 0.73, -0.213]), { abajo: [1.15, -1.25], arriba: [1.15, -0.85], vista: [0.35, 0.03, -1], radio: 0.7, salida: [-0.1, 0.09, -0.06], quieto: true });

  // ---------- Filtro de aceite ----------
  const fa = c();
  filtroEnroscable(fa, [0.07, -0.24], 0.575, 0.6965, 0.0482, A.blanco, [0.05, 0.085]);
  registrar('filtro-aceite', fa.malla([0.07, 0.635, -0.24]), { vista: [0.4, 0.1, -1], radio: 0.9, abajo: [1.5, -1.25], arriba: [1.42, -0.85], salida: [0, -0.12, -0.05], giro: 'y', mesa: [0.35, 0.2, [0, 0, 0]] });

  // Colador y tubo de la bomba de aceite: quedan a la vista sin cárter
  const cr = c(); const [cx, cy] = [TROCOIDE.x, TROCOIDE.y - 0.0155];
  cr.caja(0.032, 0.007, 0.094, A.acero, [cx, cy - 0.002, 0], [0, 0, 0], 0.003); // brida con sus dos pernos
  for (const z of [-0.036, 0.036]) cr.cil(0.0085, 0.0085, 0.01, PERNO, [cx, cy - 0.0105, z], 'y', 6);
  cr.tubo([[cx, cy, 0], [cx - 0.015, cy - 0.017, 0], [cx - 0.06, cy - 0.024, 0], [0, 0.437, 0], [-0.085, 0.428, 0], [-0.114, 0.408, 0], [-0.12, 0.376, 0]], 0.0115, A.acero, 40);
  // Campana con malla: la malla es lo que se tapa con lodo
  cr.torno([[0.012, 0.03], [0.02, 0.02], [0.046, 0.008], [0.052, 0.002], [0.052, -0.01], [0.0485, -0.012], [0.0475, -0.006]], ['#a8adb0', 0.9, 0.32], [-0.12, 0.367, 0], 'y', 30);
  cr.cil(0.0475, 0.0475, 0.0015, ['#4c4636', 0.5, 0.7], [-0.12, 0.358, 0], 'y', 28);
  for (let i = -5; i <= 5; i++) { const l = Math.sqrt(1 - (i / 5.6) ** 2) * 0.0475; for (const g of [0, 1]) cr.caja(g ? l * 2 : 0.0012, 0.0012, g ? 0.0012 : l * 2, A.laton, [-0.12 + (g ? 0 : i * 0.0085), 0.3566, g ? i * 0.0085 : 0]); }
  registrar('colador', cr.malla([0, 0.43, 0]), { vista: [0.6, -0.5, 0.8], radio: 0.85, abajo: [1.4, -1.25], arriba: [1.3, 0.8], salida: [0, -0.12, 0], mesa: [0.35, 0.1, [0, 0, 0]] });

  // ---------- Cárter, empaque, pernos y tapón ----------
  // Es una sola lámina estampada: playa adelante y honda atrás, donde se junta el aceite
  const ca = c(); const LATA = ['#343c44', 0.45, 0.5];
  const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const fondo = (x) => 0.331 + 0.104 * suave(-0.03, 0.075, x) + 0.008 * suave(0.075, 0.27, x);
  const marco = (u, w, d, r) => { // rectángulo de esquinas redondas: lados de 2w por 2d. Más puntos donde cambia de hondura
    const lados = [[w - r, d - r, 0], [-(w - r), d - r, 1], [-(w - r), -(d - r), 2], [w - r, -(d - r), 3]]; const n = Math.round(u * 96) % 96; const l = Math.floor(n / 24); const k = n % 24;
    const [cx0, cz0, g0] = lados[l]; if (k <= 7) { const a = (g0 + k / 7) * (Math.PI / 2); return [cx0 + Math.cos(a) * r, cz0 + Math.sin(a) * r]; }
    const [cx1, cz1, g1] = lados[(l + 1) % 4]; const t = (k - 7) / 17; const a = g1 * (Math.PI / 2); return [cx0 + (cx1 - cx0) * t + Math.cos(a) * r, cz0 + (cz1 - cz0) * t + Math.sin(a) * r];
  };
  ca.lamina((u, v) => {
    const i = Math.round(v * 16); const [x, z] = marco(1 - u, 0.2745, 0.125, 0.03); const [xf, zf] = marco(1 - u, 0.255, 0.105, 0.012); const y0 = fondo(x);
    if (i <= 3) return [x, 0.4905 - (0.4905 - (y0 + 0.024)) * (i / 3), z];
    if (i <= 9) { const a = ((i - 3) / 6) * (Math.PI / 2); const s = Math.sin(a); const c1 = Math.cos(a); const yf = fondo(xf) + 0.024 * (1 - s); return [xf + (x - xf) * c1, yf + (y0 - fondo(xf)) * c1, zf + (z - zf) * c1]; }
    const t = (i - 9) / 7; const xc = Math.max(-0.2, Math.min(0.2, xf)); const xx = xf + (xc - xf) * t; return [xx, fondo(xx), zf * (1 - t)];
  }, 96, 16, LATA);
  const ala = new THREE.Shape(Array.from({ length: 96 }, (_, i) => new THREE.Vector2(...marco(i / 96, 0.29, 0.1575, 0.024)))); ala.holes.push(new THREE.Path(Array.from({ length: 96 }, (_, i) => new THREE.Vector2(...marco(1 - i / 96, 0.2745, 0.125, 0.03)))));
  ca.agregar(new THREE.ExtrudeGeometry(ala, { depth: 0.0045, bevelEnabled: false }).rotateX(Math.PI / 2), LATA, [0, 0.4945, 0]);
  for (const z of [-1, 1]) for (let i = 0; i < 3; i++) ca.capsula([-0.21 + i * 0.07, 0.362, 0.1245 * z], [-0.21 + i * 0.07, 0.46, 0.1245 * z], 0.0045, LATA, 8); // nervios estampados
  ca.torno([[0.0125, 0.006], [0.027, 0.006], [0.029, 0.002], [0.029, -0.004]], LATA, [-0.15, 0.362, 0.1235], 'z', 24); // refuerzo donde enrosca el tapón
  registrar('carter', ca.malla([-0.05, 0.42, 0]), { vista: [0.7, -0.35, 0.9], radio: 1.25, abajo: [1.4, -1.25], arriba: [1.3, 0.8], salida: [0, -0.24, 0], mesa: [-0.4, 0, [0, 0, 0]], carga: true });

  const em = c();
  const corcho = ['#b5713a', 0, 0.8];
  for (const z of [-1, 1]) em.caja(0.584, 0.008, 0.03, corcho, [0, 0.4985, 0.144 * z]);
  for (const x of [-1, 1]) em.caja(0.03, 0.008, 0.3, corcho, [0.277 * x, 0.4985, 0]);
  registrar('empaque-carter', em.malla([0, 0.4985, 0]), { vista: [0.7, -0.35, 0.9], radio: 1.25, abajo: [1.4, -1.25], arriba: [1.3, 0.8], salida: [0, -0.2, 0] });

  const pe = c();
  pe.cil(0.0085, 0.0085, 0.01, A.acero, [0, 0, 0], 'y', 6);
  pe.cil(0.005, 0.005, 0.03, A.acero, [0, 0.015, 0], 'y', 6);
  const m = new THREE.Matrix4();
  const sitios = [];
  for (let i = 0; i < 7; i++) for (const z of [-0.147, 0.147]) sitios.push([-0.264 + i * 0.088, z]);
  for (const z of [-0.07, 0.07]) for (const x of [-0.28, 0.28]) sitios.push([x, z]);
  const pernos = new THREE.InstancedMesh(pe.geometria(), mat.base, sitios.length);
  pernos.position.set(0, 0.478, 0);
  pernos.userData.sitios = sitios;
  pernos.userData.uno = (i, caida) => { // caida: 0 puesto … 1 suelto. Se aflojan a la izquierda, vistos desde abajo
    const [x, z] = sitios[i]; pernos.setMatrixAt(i, m.makeRotationY(i - caida * 14).setPosition(x, -caida * 0.07, z)); pernos.instanceMatrix.needsUpdate = true;
  };
  pernos.userData.poner = (caida) => sitios.forEach((_, i) => pernos.userData.uno(i, caida));
  pernos.userData.poner(0);
  pernos.raycast = () => {};
  registrar('pernos-carter', pernos, { fijo: true });

  const ta = c();
  ta.cil(0.0175, 0.0175, 0.012, A.acero, [-0.15, 0.362, 0.1435], 'z', 6).torno([[0.0125, 0], [0.0125, 0.0025], [0, 0.0032]], A.acero, [-0.15, 0.362, 0.149], 'z', 20).cil(0.0215, 0.0215, 0.003, A.acero, [-0.15, 0.362, 0.136], 'z', 26); // cabeza con ala
  ta.torno([[0.0115, -0.0012], [0.0205, -0.0012], [0.0205, 0.0012], [0.0115, 0.0012], [0.0115, -0.0012]], ['#b5622e', 0.85, 0.35], [-0.15, 0.362, 0.133], 'z', 26); // arandela de cobre: se cambia siempre
  rosca(ta, 0.0108, 0.026, A.acero, [-0.15, 0.362, 0.119], 'z', 12).cil(0.0068, 0.0068, 0.004, ['#4a5056', 0.6, 0.4], [-0.15, 0.362, 0.105], 'z', 16); // imán: atrapa la viruta
  registrar('tapon', ta.malla([-0.15, 0.362, 0.137]), { vista: [0.35, -0.3, 1], radio: 0.65, abajo: [1.35, 1.25], arriba: [1.2, 0.8], salida: [0, 0, 0.13], giro: 'z', mesa: [0.66, 0.1, [Math.PI / 2, 0, 0]] });
}
