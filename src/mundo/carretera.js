// La berma donde está varada la camioneta: lonas, pasto, señal de la vía y equipo de viaje.
import * as THREE from 'three';
import { Constructor, A, bulto } from '../nucleo/constructor.js';
import { mat } from '../nucleo/materiales.js';
import { MOTOR_X, LUGARES as P } from './medidas.js';
import { EJE_DEL } from './carroceria.js';

const ROJO = ['#cf2f1c', 0.05, 0.35]; const NARANJA = ['#f07a24', 0, 0.5]; const CROMO = ['#dde2e5', 1, 0.16];
const semilla = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

// Lona arrugada, con dobleces marcados, dobladillo y ojales
function lona(c, { x, z, ancho, fondo }, color, hilo, ojales) {
  const alto = (a, b) => 0.007 + 0.0055 * (1 + Math.sin(a * 5.1 + Math.sin(b * 4) * 1.6) * Math.sin(b * 6.3 + a * 1.7));
  const punto = (a, b) => [x + a * ancho * (0.5 + 0.004 * Math.sin(b * 9)), alto(a * ancho, b * fondo), z + b * fondo * (0.5 + 0.012 * Math.sin(a * 7))];
  c.lamina((u, v) => punto(u * 2 - 1, 1 - v * 2), Math.round(ancho * 16), Math.round(fondo * 16), color).matiz((a, y, b) => {
    const doblez = Math.min(Math.abs(((a - x + 40) % 0.62) - 0.31), Math.abs(((b - z + 40) % 0.5) - 0.25)); // marcas de cuando estaba doblada
    return 0.86 + 9 * (y - 0.007) + (doblez < 0.02 ? 0.1 : 0);
  });
  const borde = 60; const vuelta = (u) => { const w = (u * 4) % 4; const f = (w % 1) * 2 - 1; return [[f, -1], [1, f], [-f, 1], [-1, -f]][Math.floor(w) % 4]; };
  c.lamina((u, v) => { const [a, b] = vuelta(u); const k = 1 - v * 0.035; const q = punto(a * (1 - v * 0.02), b * k); q[1] += 0.003; return q; }, borde * 4, 1, hilo);
  if (ojales) for (let i = 0; i < 7; i++) for (const b of [-0.93, 0.93]) { const q = punto(-0.975 + (i / 6) * 1.95, b); c.aro(0.013, 0.004, A.laton, [q[0], q[1] + 0.005, q[2]], 'y', 14); }
}

const CAMPO = { x: P.lona.x, z: P.lona.z - 0.15, ancho: 4.6, fondo: 0.7 }; // despejado: estuche y gato
// Matas de pasto, flores y piedritas al borde de la berma
function suelto(c) {
  const azar = semilla(4127); const lejos = (x, z, l, m) => Math.abs(x - l.x) > l.ancho / 2 + m || Math.abs(z - l.z) > l.fondo / 2 + m;
  for (let i = 0; i < 430; i++) {
    const x = -8 + azar() * 17; const z = 2.36 + azar() ** 1.5 * 4.2; const t = 0.7 + azar() * 0.7; const gira = azar() * 6; const verde = ['#5f8440', '#6d9148', '#7fa457', '#92b05c'][Math.floor(azar() * 4)];
    if (!lejos(x, z, P.lona, 0.16) || !lejos(x, z, P.mesa, 0.12) || !lejos(x, z, CAMPO, 0)) continue;
    for (let k = 0; k < 6; k++) {
      const w = gira + k * 1.05; const abre = (0.045 + azar() * 0.05) * t; const h = (0.08 + azar() * 0.09) * t; const an = 0.0075 * t; const sx = Math.cos(w) * an; const sz = -Math.sin(w) * an;
      c.lamina((u, v) => { const f = 1 - u * 0.95; const r = abre * u * u; return [x + Math.sin(w) * (r + 0.01) + sx * f * (v * 2 - 1), -0.01 + h * Math.sin(u * 1.45), z + Math.cos(w) * (r + 0.01) + sz * f * (v * 2 - 1)]; }, 3, 1, [verde, 0, 0.95]).matiz((a, y) => 0.68 + Math.max(0, y) * 4.2);
    }
    if (i % 17 === 0) { const f = [x + Math.sin(gira) * 0.05, 0.13 * t, z + Math.cos(gira) * 0.05]; c.capsula([x, 0, z], f, 0.0025, ['#7f9c55', 0, 1], 5); for (let k = 0; k < 6; k++) c.esfera(0.011, [i % 2 ? '#f4f1e6' : '#f0c02c', 0, 0.8], [f[0] + Math.cos(k * 1.047) * 0.013, f[1], f[2] + Math.sin(k * 1.047) * 0.013], [1, 0.45, 1], 6); c.esfera(0.009, ['#d9902a', 0, 0.8], [f[0], f[1] + 0.003, f[2]], [1, 0.7, 1], 6); }
  }
  for (let i = 0; i < 90; i++) {
    const x = -8 + azar() * 17; const z = 1.35 + azar() * 1.15; const r = 0.012 + azar() ** 3 * 0.05; const g = azar() * 6;
    if (r > 0.03 && z < 1.9) continue; // las grandes, lejos de donde se camina
    c.agregar(bulto((v) => 1 + 0.22 * Math.sin(v.x * 3 + g) * Math.cos(v.z * 4 + g), r > 0.03 ? 2 : 1), [['#a59b8b', '#8f8779', '#b7ad9c'][i % 3], 0, 0.95], [x, r * 0.25, z], [0, g, 0], [r * 1.25, r * 0.7, r]);
  }
}

// Pinza de los cables de iniciar. p: dónde muerde, d: hacia dónde sale el cable
function pinza(c, p, d, color) {
  const v = new THREE.Vector3(...d).normalize(); const n = new THREE.Vector3(0, 0, 1).cross(v).normalize(); const en = (a, b) => [p[0] + v.x * a + n.x * b, p[1] + v.y * a + n.y * b, p[2] + v.z * a + n.z * b];
  for (const s of [-1, 1]) { c.capsula(en(-0.012, s * 0.008), en(0.03, s * 0.006), 0.0065, A.laton, 10); c.capsula(en(0.028, s * 0.006), en(0.09, s * 0.017), 0.0085, color, 12); }
  c.cil(0.009, 0.009, 0.02, CROMO, en(0.03, 0), 'z', 14);
}

export function crearCarretera(escena, registrar, letreros) {
  const grupo = new THREE.Group();
  grupo.visible = false;
  escena.add(grupo);
  const c = new Constructor();
  // Lonas: una para herramientas y otra para poner las piezas
  lona(c, P.lona, ['#2c66ad', 0.05, 0.6], ['#1f4e8c', 0.05, 0.6], true);
  lona(c, P.mesa, ['#c39a5f', 0, 0.9], ['#a67d43', 0, 0.9], false);
  const lonas = c.malla();
  grupo.add(lonas);
  // Señal de la vía y monte de la orilla
  const v = new Constructor();
  for (const x of [13.45, 14.55]) v.cil(0.045, 0.045, 2.75, A.aluminio, [x, 1.35, 4.31], 'y', 12);
  v.caja(1.9, 0.86, 0.035, ['#1f7a45', 0.1, 0.6], [14, 2.35, 4.27], [0, 0, 0], 0.016);
  suelto(v);
  grupo.add(v.malla(), letreros.letrero('via', 1.8, 0.78, [14, 2.35, 4.245], [0, Math.PI, 0]));

  // ---------- Equipo de viaje ----------
  const eq = (id, malla, op) => registrar(id, malla, { equipo: true, soloEn: 'carretera', ...op }, escena);
  // Triángulo reflectivo: borde rojo, franja naranja y patas en cruz
  const triangulo = (t, x, z, giro) => {
    const cx = Math.cos(giro); const cz = Math.sin(giro); const en = (a, y, d = 0) => [x + cx * a + cz * d, y, z + cz * a - cx * d];
    const p = (g, r) => en(Math.cos(g) * r, 0.175 + Math.sin(g) * r);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 2; const b = a + (Math.PI * 2) / 3;
      t.capsula(p(a, 0.25), p(b, 0.25), 0.0175, ROJO, 12); t.capsula(p(a, 0.188), p(b, 0.188), 0.0135, NARANJA, 10);
      for (let k = 1; k < 6; k++) { const f = k / 6; const q = p(a, 0.25).map((n, m) => n + (p(b, 0.25)[m] - n) * f); t.esfera(0.0195, ['#ff8a78', 0.2, 0.15], q, [0.72, 0.72, 0.72], 8); }
    }
    for (const d of [-1, 1]) t.capsula(en(-0.17, 0.014, 0.1 * d), en(0.17, 0.014, -0.1 * d), 0.0115, A.acero, 10);
    return t.capsula(en(0, 0.014), en(0, 0.05), 0.012, A.acero, 10);
  };
  const tg = new Constructor();
  tg.caja(0.46, 0.078, 0.13, ROJO, [0, 0.04, 0], [0, 0, 0], 0.03).caja(0.462, 0.006, 0.132, ['#8f1f12', 0, 0.6], [0, 0.043, 0], [0, 0, 0], 0.002);
  tg.tubo([[-0.06, 0.055, 0.064], [-0.05, 0.062, 0.095], [0.05, 0.062, 0.095], [0.06, 0.055, 0.064]], 0.008, A.negro, 16); for (const x of [-0.15, 0.15]) tg.caja(0.035, 0.03, 0.01, A.acero, [x, 0.045, 0.066], [0, 0, 0], 0.003);
  for (let i = 0; i < 3; i++) { const g = (i / 3) * Math.PI * 2 + Math.PI / 2; const k = g + (Math.PI * 2) / 3; tg.capsula([Math.cos(g) * 0.045, 0.081, -Math.sin(g) * 0.045 + 0.01], [Math.cos(k) * 0.045, 0.081, -Math.sin(k) * 0.045 + 0.01], 0.0055, A.blanco, 8); }
  const estuche = tg.malla(); estuche.position.set(P.lona.x - 1.95, 0, P.lona.z - 0.2);
  eq('triangulos', estuche, { lugar: [P.lona.x - 1.95, P.lona.z - 0.95], vista: [0.4, 0.8, -1], radio: 1.3 });
  const puestos = triangulo(triangulo(new Constructor(), -6.6, -1.35, Math.PI / 2), 6.7, -1.35, Math.PI / 2).malla();
  eq('triangulos-puestos', puestos, { oculta: true, fijo: true });

  // Cuñas: la cara curva se mete debajo de la llanta y la abraza
  const cu = new Constructor(); const AM = ['#eba41b', 0, 0.5];
  for (const q of [-1, 1]) {
    const curva = Array.from({ length: 11 }, (_, i) => { const y = 0.014 + i * 0.0125; return [EJE_DEL + q * (Math.sqrt(0.3575 ** 2 - (0.36 - y) ** 2) + 0.004), y]; });
    cu.perfil([[EJE_DEL + q * 0.33, 0.004], [EJE_DEL + q * 0.07, 0.004], ...curva, [EJE_DEL + q * 0.305, 0.139], [EJE_DEL + q * 0.33, 0.12]], 0.17, AM, -0.72, 0.005);
    for (const y of [0.035, 0.065, 0.095]) cu.caja(0.008, 0.01, 0.12, ['#b87a0e', 0, 0.7], [EJE_DEL + q * 0.334, y, -0.72], [0, 0, 0], 0.003);
    cu.tubo([[EJE_DEL + q * 0.3, 0.13, -0.79], [EJE_DEL + q * 0.33, 0.175, -0.76], [EJE_DEL + q * 0.33, 0.175, -0.68], [EJE_DEL + q * 0.3, 0.13, -0.65]], 0.006, A.negro, 16); // lazo para sacarla
  }
  eq('cunas-puestas', cu.malla(), { oculta: true, fijo: true });

  // Gato de botella: el vástago es aparte y es lo que sube
  const gt = new Constructor();
  gt.caja(0.17, 0.028, 0.15, ['#a52416', 0.3, 0.45], [0, 0.014, 0], [0, 0, 0], 0.01).torno([[0.07, 0.028], [0.066, 0.04], [0.06, 0.045], [0.06, 0.15], [0.054, 0.158], [0.054, 0.17], [0.047, 0.176], [0.028, 0.177]], ROJO, [0, 0, 0], 'y', 28).cil(0.052, 0.052, 0.012, ['#a52416', 0.3, 0.45], [0, 0.166, 0], 'y', 8);
  gt.cil(0.017, 0.019, 0.085, ROJO, [0.072, 0.07, 0], 'y', 16).cil(0.009, 0.009, 0.05, CROMO, [0.072, 0.13, 0], 'y', 12).caja(0.034, 0.02, 0.026, ['#a52416', 0.3, 0.45], [0.082, 0.152, 0], [0, 0, 0.3], 0.005).capsula([0.088, 0.154, 0], [0.24, 0.205, 0], 0.0088, CROMO, 12).capsula([0.2, 0.192, 0], [0.245, 0.207, 0], 0.0125, A.negro, 12).marcar('palanca', 3);
  gt.cil(0.007, 0.007, 0.03, A.laton, [-0.03, 0.045, 0.076], 'z', 10).caja(0.026, 0.006, 0.006, A.laton, [-0.03, 0.045, 0.092], [0, 0, 0], 0.002).marcar('valvula', 2);
  const gb = gt.malla(); gb.position.set(P.lona.x + 1.85, 0, P.lona.z - 0.25);
  const ram = new Constructor().cil(0.027, 0.027, 0.15, CROMO, [0, 0.16, 0], 'y', 22).torno([[0.014, 0.23], [0.014, 0.244], [0.03, 0.246], [0.032, 0.252], [0.024, 0.256], [0, 0.254]], ['#8d979e', 0.9, 0.4], [0, 0, 0], 'y', 22).malla();
  ram.raycast = () => {}; gb.add(ram); gb.userData.ram = ram; gb.userData.partes = [ram];
  eq('gato-botella', gb, { lugar: [P.lona.x + 1.85, P.lona.z - 0.95], vista: [0.5, 0.5, 1], radio: 1.3 });

  // Batería auxiliar y sus cables
  const bx = new Constructor();
  bx.caja(0.27, 0.15, 0.18, ['#20262c', 0, 0.45], [0, 0.076, 0], [0, 0, 0], 0.012).caja(0.28, 0.04, 0.19, ['#2b3238', 0, 0.4], [0, 0.17, 0], [0, 0, 0], 0.01).caja(0.2, 0.07, 0.184, ['#2e9e58', 0, 0.45], [0, 0.08, 0], [0, 0, 0], 0.004).caja(0.2, 0.016, 0.186, A.blanco, [0, 0.08, 0], [0, 0, 0], 0.003);
  for (let i = 0; i < 6; i++) bx.cil(0.0105, 0.0105, 0.008, ['#171b1f', 0, 0.5], [-0.095 + i * 0.038, 0.193, -0.045], 'y', 14);
  for (const [x, a] of [[-0.08, A.negro], [0.08, ROJO]]) bx.torno([[0.021, 0.19], [0.021, 0.196], [0.0135, 0.197], [0.012, 0.217], [0.009, 0.219], [0, 0.219]], ['#b9c0c5', 0.9, 0.35], [x, 0, 0], 'y', 18).aro(0.019, 0.004, a, [x, 0.193, 0], 'y', 20);
  bx.tubo([[-0.12, 0.19, 0.02], [-0.1, 0.235, 0.05], [0.1, 0.235, 0.05], [0.12, 0.19, 0.02]], 0.008, A.negro, 20);
  const aux = bx.malla(); aux.position.set(2.8, 0, 0.7);
  eq('bateria-auxiliar', aux, { oculta: true, lugar: [3.25, 1.15], vista: [0.8, 0.8, 0.8], radio: 1.5 });
  const cable = (id, col, puntos) => {
    const k = new Constructor().tubo(puntos, 0.0095, col, 40); const n = puntos.length; const hacia = (a, b) => puntos[b].map((q, i) => q - puntos[a][i]);
    pinza(k, puntos[0], hacia(0, 1), col); pinza(k, puntos[n - 1], hacia(n - 1, n - 2), col);
    eq(id, k.malla(), { oculta: true, fijo: true });
  };
  // Rojo: positivo con positivo. Negro: negativo del auxiliar a un hierro del motor.
  cable('cable-rojo', ROJO, [[2.88, 0.21, 0.7], [2.86, 0.45, 0.73], [2.76, 0.86, 0.72], [2.52, 1.13, 0.68], [2.25, 1.14, 0.62], [MOTOR_X + 0.62, 0.99, 0.54]]);
  cable('cable-negro', ['#262c32', 0, 0.45], [[2.72, 0.21, 0.7], [2.71, 0.46, 0.67], [2.65, 0.86, 0.56], [2.42, 1.13, 0.42], [2.0, 1.12, 0.28], [MOTOR_X + 0.335, 0.9, 0.2]]);

  return {
    grupo,
    // enCaso: con las lonas y el equipo para arreglar ahí mismo
    ver(si, enCaso) { grupo.visible = si; lonas.visible = enCaso; },
  };
}
