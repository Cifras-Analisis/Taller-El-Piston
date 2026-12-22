// Todo lo que va detrás del motor: retén, volante, embrague, caja, cardán y lo que estorba.
import * as THREE from 'three';
import { Constructor, A } from '../nucleo/constructor.js';
import { pinon, engrana, extruir, silueta } from './mecanica.js';
import { ronda, rosca, hueco, brida, cinta, tuerca } from './formas.js';

const G = Math.PI / 2;
const FUNDIDO = ['#8a9194', 0.75, 0.44]; const PULIDO = ['#b9bfc3', 0.92, 0.28];

// El piñón del arranque entra en los dientes de la corona del volante. Centros en [y, z]
const CORONA = { y: 0.58, z: 0, r: 0.1765, n: 110 }; const ARRANQUE = { y: 0.6, z: 0.2, r: 0.0245, n: 15 };

export function crearTransmision(registrar) {
  const c = () => new Constructor();
  const debajo = (x, z) => ({ abajo: [x, z > 0 ? 1.2 : -1.2], arriba: [x, z] });

  // Retén: aro de caucho con un labio que abraza el cigüeñal. Un resortico lo mantiene apretado.
  const re = c(); const CAUCHO = ['#a8432a', 0, 0.6];
  re.torno([[0.0705, -0.0062], [0.0712, -0.0045], [0.0705, 0.0052], [0.069, 0.0064], [0.0605, 0.0064], [0.0595, 0.004], [0.0592, -0.0036], [0.0535, -0.0052], [0.0545, -0.0066], [0.0705, -0.0062]], CAUCHO, [-0.297, 0.58, 0], 'x', 40);
  re.torno([[0.0592, -0.0036], [0.0535, -0.0052], [0.0478, -0.0042], [0.0468, -0.001], [0.0482, 0.0022], [0.0525, 0.0036], [0.0532, 0.0012], [0.0522, -0.0018], [0.0592, -0.0036]], ['#5d2a1c', 0, 0.55], [-0.297, 0.58, 0], 'x', 40);
  re.aro(0.0523, 0.0016, A.acero, [-0.2932, 0.58, 0], 'x', 40);
  registrar('reten', re.malla([-0.297, 0.58, 0]), { ...debajo(0.6, 0.45), vista: [-1, -0.12, 0.45], radio: 0.75, salida: [-0.2, 0, 0], mesa: [0.62, -0.2, [0, 0, G]] });

  // Volante: disco pesado de hierro. En el borde, la corona de dientes que mueve el arranque; en la cara, la pista donde aprieta el embrague.
  const vo = c();
  vo.torno([[0.0135, 0.0125], [0.052, 0.0125], [0.064, 0.0035], [0.112, 0.0035], [0.124, 0.0135], [0.1655, 0.0135], [0.167, 0.012], [0.167, -0.0125], [0.1645, -0.0142], [0.1235, -0.0142], [0.1225, -0.0162], [0.0715, -0.0162], [0.0665, -0.0088], [0.0455, -0.0088], [0.0435, -0.0118], [0.0135, -0.0118], [0.0135, 0.0125]], A.hierro, [-0.33, 0.58, 0], 'x', 44);
  vo.torno([[0.0722, -0.0164], [0.1218, -0.0164]], PULIDO, [-0.33, 0.58, 0], 'x', 44);
  for (const r of [0.084, 0.097, 0.11]) vo.torno([[r, -0.0166], [r + 0.0016, -0.0166]], ['#8f979c', 0.9, 0.35], [-0.33, 0.58, 0], 'x', 44); // huellas del embrague
  pinon(vo, CORONA, 0.0125, [-0.322, 0.58, 0], ['#a3abb0', 0.9, 0.34], 0.1615, 0, false);
  ronda(6, (s, t) => { vo.cil(0.009, 0.009, 0.01, A.laton, [-0.347, 0.58 + s * 0.032, t * 0.032], 'x', 6); hueco(vo, 0.004, [-0.3445, 0.58 + Math.cos(0.3) * s * 0.1275 - Math.sin(0.3) * t * 0.1275, Math.sin(0.3) * s * 0.1275 + Math.cos(0.3) * t * 0.1275]); }); // pernos al cigüeñal y huecos de la prensa
  for (const a of [0.82, 0.82 + Math.PI]) vo.cil(0.0042, 0.0042, 0.012, A.acero, [-0.349, 0.58 + Math.cos(a) * 0.1275, Math.sin(a) * 0.1275], 'x', 12); // guías
  vo.torno([[0.0082, -0.013], [0.0134, -0.013], [0.0134, -0.004], [0.0082, -0.004]], ['#b08a4a', 0.85, 0.35], [-0.33, 0.58, 0], 'x', 20); // balinera donde se apoya el eje de la caja
  registrar('volante', vo.malla([-0.33, 0.58, 0]), { ...debajo(0.6, 0.45), vista: [-1, 0, 0.5], radio: 0.95, salida: [-0.3, 0, 0], mesa: [-0.62, 0.1, [0, 0, G]], carga: true });

  // Embrague. Por un lado el disco con su forro, sus remaches y sus resortes; por el otro la prensa con las lengüetas del diafragma.
  const pr = c(); const FORRO = ['#6f5338', 0.05, 0.85];
  pr.torno([[0.0745, 0.0042], [0.1125, 0.0042], [0.1125, 0.0008], [0.0745, 0.0008], [0.0745, 0.0042]], FORRO, [-0.352, 0.58, 0], 'x', 40);
  pr.torno([[0.0745, -0.0008], [0.1125, -0.0008], [0.1125, -0.0042], [0.0745, -0.0042], [0.0745, -0.0008]], FORRO, [-0.352, 0.58, 0], 'x', 40);
  pr.cil(0.111, 0.111, 0.0014, PULIDO, [-0.352, 0.58, 0], 'x', 40);
  ronda(20, (s, t, a) => { pr.caja(0.0006, 0.0375, 0.0016, ['#3b2b1c', 0, 0.9], [-0.3476, 0.58 + s * 0.0935, t * 0.0935], [a, 0, 0]); });
  ronda(20, (s, t, a, k) => { const r = k % 2 ? 0.085 : 0.1025; pr.cil(0.0021, 0.0021, 0.0007, A.laton, [-0.3476, 0.58 + s * r, t * r], 'x', 9); }, 0.157);
  pr.torno([[0.0095, 0.012], [0.0165, 0.012], [0.0165, 0.005], [0.028, 0.004], [0.028, 0.0018], [0.0615, 0.0018], [0.0625, 0.0008]], ['#7f888e', 0.85, 0.4], [-0.352, 0.58, 0], 'x', 32);
  ronda(18, (s, t, a) => pr.caja(0.012, 0.0022, 0.0018, ['#7f888e', 0.85, 0.4], [-0.346, 0.58 + s * 0.0088, t * 0.0088], [a, 0, 0])); // estrías: por aquí entra el eje de la caja
  ronda(4, (s, t) => { const p = [-0.3496, 0.58 + s * 0.0445, t * 0.0445]; const l = [-t * 0.0125, s * 0.0125]; pr.capsula([p[0], p[1] - l[0], p[2] - l[1]], [p[0], p[1] + l[0], p[2] + l[1]], 0.0078, ['#15181b', 0, 0.9], 10); for (let q = -2; q <= 2; q++) pr.aro(0.0062, 0.0014, ['#3f6fa8', 0.6, 0.35], [p[0] + 0.0012, p[1] + l[0] * q * 0.42, p[2] + l[1] * q * 0.42], Math.abs(s) > 0.5 ? 'z' : 'y', 12); }); // resortes que suavizan la entrada
  pr.torno([[0.0735, -0.0055], [0.1165, -0.0055], [0.1165, -0.0175], [0.0735, -0.0175], [0.0735, -0.0055]], A.hierro, [-0.352, 0.58, 0], 'x', 40); // plato que aprieta
  const TAPA = ['#aab1b6', 0.8, 0.38];
  pr.torno([[0.135, -0.0088], [0.135, -0.0108], [0.1235, -0.0112], [0.1205, -0.0185], [0.1165, -0.0305], [0.108, -0.0368], [0.0865, -0.0385], [0.0845, -0.0365]], TAPA, [-0.352, 0.58, 0], 'x', 48);
  pr.cil(0.085, 0.085, 0.002, ['#0f1214', 0.1, 0.9], [-0.373, 0.58, 0], 'x', 36);
  const lengua = extruir(silueta([[0.0265, -0.0033], [0.0265, 0.0033], [0.04, 0.0058], [0.085, 0.0128], [0.085, -0.0128], [0.04, -0.0058]]), 0.0024, 0.0004);
  ronda(18, (_, __, a) => pr.agregar(lengua, PULIDO, [-0.3905, 0.58, 0], [a, 0, 0.085])); // diafragma: un resorte en forma de estrella
  ronda(6, (s, t, a) => { pr.capsula([-0.3735, 0.58 + Math.cos(a - 0.17) * 0.1172, Math.sin(a - 0.17) * 0.1172], [-0.3735, 0.58 + Math.cos(a + 0.17) * 0.1172, Math.sin(a + 0.17) * 0.1172], 0.0052, ['#14171a', 0, 0.9], 8); }, 0.3 + Math.PI / 6); // ventanas
  ronda(6, (s, t) => pr.cil(0.0105, 0.0105, 0.0014, A.laton, [-0.3636, 0.58 + s * 0.1275, t * 0.1275], 'x', 16).cil(0.0072, 0.0072, 0.0085, A.laton, [-0.3685, 0.58 + s * 0.1275, t * 0.1275], 'x', 6), 0.3);
  registrar('embrague', pr.malla([-0.362, 0.58, 0]), { ...debajo(0.6, 0.45), vista: [-1, 0, 0.55], radio: 0.95, salida: [-0.35, 0, 0], mesa: [-0.22, 0.1, [0, 0, -G]], carga: true }); // en la mesa queda con las lengüetas hacia arriba

  // Caja de cambios: campana, cuerpo con nervios y cola
  const cj = c();
  cj.torno([[0.108, -0.14], [0.118, -0.12], [0.16, -0.02], [0.196, 0.07], [0.204, 0.108], [0.214, 0.112], [0.214, 0.125], [0.196, 0.125]], FUNDIDO, [-0.42, 0.58, 0], 'x', 36);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + 0.2; cj.capsula([-0.54, 0.58 + Math.cos(a) * 0.112, Math.sin(a) * 0.112], [-0.325, 0.58 + Math.cos(a) * 0.202, Math.sin(a) * 0.202], 0.0065, FUNDIDO, 8); }
  cj.cil(0.185, 0.185, 0.004, A.negro, [-0.294, 0.58, 0], 'x', 28);
  cj.cil(0.013, 0.013, 0.1, A.acero, [-0.26, 0.58, 0], 'x', 14);
  cj.caja(0.4, 0.215, 0.2, FUNDIDO, [-0.73, 0.565, 0], [0, 0, 0], 0.06);
  for (let i = 0; i < 4; i++) cj.caja(0.014, 0.23, 0.215, FUNDIDO, [-0.58 - i * 0.1, 0.565, 0], [0, 0, 0], 0.006);
  for (const z of [-0.104, 0.104]) cj.cil(0.017, 0.017, 0.014, A.acero, [-0.74, 0.525, z], 'z', 6);
  cj.torno([[0.05, -0.1], [0.056, -0.09], [0.06, -0.02], [0.088, 0.09], [0.09, 0.1]], FUNDIDO, [-1.0, 0.57, 0], 'x', 26);
  cj.cil(0.04, 0.04, 0.03, A.acero, [-1.09, 0.57, 0], 'x', 20);
  cj.caja(0.16, 0.05, 0.12, FUNDIDO, [-0.86, 0.69, 0], [0, 0, 0], 0.02);
  cj.capsula([-0.92, 0.68, 0], [-1.06, 0.66, 0], 0.045, FUNDIDO, 16);
  for (let i = 0; i < 9; i++) { // pernos de la campana
    const a = (i / 9) * Math.PI * 2;
    cj.cil(0.009, 0.009, 0.014, A.laton, [-0.316, 0.58 + Math.cos(a) * 0.206, Math.sin(a) * 0.206], 'x', 6);
  }
  // Boca del arranque: por el hueco se ven los dientes del volante
  cj.cil(0.052, 0.056, 0.05, FUNDIDO, [-0.296, ARRANQUE.y, ARRANQUE.z], 'x', 28);
  brida(cj, { y: 0.6, z: ARRANQUE.z, r: 0.052 }, [-1, 1].map((s) => ({ y: 0.6 + s * 0.048, z: ARRANQUE.z + s * 0.048, r: 0.0165 })), 0.03, FUNDIDO, [-0.2845, 0, 0]);
  cj.cil(0.0365, 0.0365, 0.003, A.negro, [-0.2705, ARRANQUE.y, ARRANQUE.z], 'x', 26);
  for (let i = -5; i <= 5; i++) { const a = 1.4711 + i * 0.03; cj.caja(0.004, 0.0085, 0.0034, A.acero, [-0.2685, 0.58 + Math.cos(a) * 0.1755, Math.sin(a) * 0.1755], [a, 0, 0], 0.0006); }
  registrar('caja', cj.malla([-0.68, 0.57, 0]), { ...debajo(0.75, 0.75), vista: [0.1, -0.3, 1], radio: 1.5, salida: [-0.42, 0, 0] });

  const pa = c();
  pa.tubo([[-1.05, 0.69, 0], [-1.06, 0.78, 0], [-1.1, 0.9, -0.01], [-1.15, 1.0, -0.02]], 0.0085, A.acero, 12);
  pa.torno([[0.0, -0.032], [0.014, -0.03], [0.02, -0.01], [0.026, 0.01], [0.02, 0.028], [0, 0.032]], A.negro, [-1.16, 1.02, -0.022], 'y', 18);
  pa.torno([[0.078, 0], [0.07, 0.014], [0.05, 0.02], [0.046, 0.034], [0.03, 0.042], [0.026, 0.058], [0.012, 0.07]], A.caucho, [-1.055, 0.735, 0], 'y', 20);
  registrar('palanca', pa.malla([-1.05, 0.8, 0]), { ...debajo(0.25, -0.75), vista: [0.5, 0.6, -1], radio: 1.3, salida: [0, 0.3, 0], mesa: [0.35, 0.28, [0, 0, G]] });

  const so = c();
  so.caja(0.09, 0.035, 0.84, A.negro, [-0.95, 0.425, 0], [0, 0, 0], 0.014);
  so.caja(0.08, 0.04, 0.1, A.caucho, [-0.95, 0.458, 0], [0, 0, 0], 0.012);
  for (const z of [-0.38, 0.38]) so.cil(0.011, 0.011, 0.014, A.laton, [-0.95, 0.403, z], 'y', 6);
  registrar('soporte-caja', so.malla([-0.95, 0.435, 0]), { ...debajo(0.1, 0.8), vista: [-0.5, -0.5, 1], radio: 1.3, salida: [0, -0.15, 0], mesa: [0.1, -0.28, [0, G, 0]], carga: true });

  // Motor de arranque con reducción: motor eléctrico abajo, automático arriba (saca el piñón y conecta la corriente) y piñón en la punta
  const ar = c(); const [ay, az] = [ARRANQUE.y, ARRANQUE.z]; const NEGRA = ['#2b3136', 0.45, 0.48];
  ar.torno([[0, -0.066], [0.04, -0.066], [0.0445, -0.062], [0.0445, 0.052], [0.043, 0.054]], NEGRA, [-0.166, ay, az], 'x', 32);
  ar.torno([[0.0455, 0.052], [0.0455, 0.062], [0.04, 0.074], [0.026, 0.078], [0.022, 0.084], [0, 0.085]], FUNDIDO, [-0.166, ay, az], 'x', 32); // tapa de atrás
  for (const s of [-1, 1]) { ar.capsula([-0.225, ay + s * 0.0475, az - s * 0.004], [-0.1, ay + s * 0.0475, az - s * 0.004], 0.0028, PULIDO, 8); tuerca(ar, 0.006, 0.005, PULIDO, [-0.098, ay + s * 0.0475, az - s * 0.004], 'x'); ar.cil(0.0036, 0.0036, 0.003, PULIDO, [-0.0855, ay + s * 0.014, az], 'x', 10); }
  ar.torno([[0.0475, -0.028], [0.0495, -0.02], [0.0495, 0.018], [0.045, 0.026]], FUNDIDO, [-0.247, ay, az], 'x', 32); // caja de la reducción
  ar.capsula([-0.243, ay + 0.02, az], [-0.243, ay + 0.062, az], 0.03, FUNDIDO, 18);
  brida(ar, { y: ay, z: az, r: 0.05 }, [-1, 1].map((s) => ({ y: ay + s * 0.048, z: az + s * 0.048, r: 0.0165 })), 0.013, FUNDIDO, [-0.262, 0, 0]); // orejas con los dos pernos que lo sujetan
  for (const d of [-0.048, 0.048]) ar.cil(0.013, 0.013, 0.0018, A.laton, [-0.2546, ay + d, az + d], 'x', 18).cil(0.0095, 0.0095, 0.011, A.laton, [-0.248, ay + d, az + d], 'x', 6);
  ar.cil(0.0355, 0.0355, 0.008, FUNDIDO, [-0.272, ay, az], 'x', 28).cil(0.0165, 0.0165, 0.022, PULIDO, [-0.286, ay, az], 'x', 20).cil(0.0075, 0.0075, 0.05, PULIDO, [-0.312, ay, az], 'x', 14);
  const pi = c(); pinon(pi, ARRANQUE, 0.017, [0, 0, 0], PULIDO, 0.0076);
  ar.agregar(pi.geometria(), ['#b9bfc3', 0.92, 0.28], [-0.3205, ay, az], [engrana(CORONA, 0, ARRANQUE), 0, 0]); // piñón
  ar.torno([[0, -0.05], [0.0255, -0.05], [0.0275, -0.047], [0.0275, 0.033], [0.0265, 0.035], [0, 0.035]], ['#c3c8ca', 0.9, 0.3], [-0.18, 0.667, az], 'x', 28); // automático
  ar.torno([[0.0262, 0.035], [0.0262, 0.043], [0.022, 0.049], [0, 0.049]], ['#17191c', 0, 0.55], [-0.18, 0.667, az], 'x', 24);
  for (const d of [-0.0115, 0.0115]) ar.cil(0.006, 0.006, 0.007, A.laton, [-0.128, 0.667, az + d], 'x', 6) && rosca(ar, 0.0036, 0.022, A.laton, [-0.121, 0.667, az + d], 'x');
  ar.caja(0.012, 0.0014, 0.0064, PULIDO, [-0.127, 0.685, az]); // por aquí llega la orden de la llave
  cinta(ar, [[-0.124, 0.664, az - 0.0115], [-0.116, 0.652, az - 0.012], [-0.118, 0.638, az - 0.006], [-0.128, 0.632, az]], 0.011, 0.0022, ['#b06a35', 0.8, 0.45], [0, 0, 1], 14);
  ar.caja(0.05, 0.0012, 0.03, ['#cfd6da', 0.8, 0.35], [-0.16, ay - 0.0445, az + 0.004], [0, 0, 0]);
  registrar('arranque', ar.malla([-0.18, 0.62, az]), { ...debajo(0.95, 0.85), vista: [0.2, -0.25, 1], radio: 0.85, salida: [0.14, -0.05, 0.1], mesa: [0.3, 0.02, [0, 0, 0]], carga: true });

  const es = c();
  es.torno([[0, -0.042], [0.017, -0.041], [0.022, -0.034], [0.022, 0.03], [0.018, 0.04], [0, 0.041]], A.aluminio, [-0.43, 0.6, -0.2], 'x', 24);
  es.torno([[0.02, 0.012], [0.021, 0.004], [0.014, 0], [0.019, -0.006], [0.011, -0.011], [0.015, -0.017], [0.007, -0.022]], A.caucho, [-0.483, 0.6, -0.2], 'x', 22); // guardapolvo
  es.capsula([-0.495, 0.6, -0.2], [-0.53, 0.6, -0.2], 0.006, A.acero, 12);
  es.capsula([-0.44, 0.566, -0.192], [-0.44, 0.634, -0.192], 0.013, A.aluminio, 16); // orejas con sus dos pernos
  for (const y of [0.566, 0.634]) es.cil(0.0085, 0.0085, 0.01, A.laton, [-0.44, y, -0.21], 'z', 6);
  es.cil(0.008, 0.008, 0.014, A.laton, [-0.405, 0.622, -0.205], 'y', 6);
  es.tubo([[-0.405, 0.628, -0.206], [-0.38, 0.67, -0.25], [-0.375, 0.73, -0.285], [-0.4, 0.8, -0.3]], 0.006, A.caucho, 22);
  registrar('esclavo', es.malla([-0.44, 0.6, -0.2]), { ...debajo(0.9, -0.85), vista: [-0.3, -0.25, -1], radio: 0.8, salida: [0.02, -0.08, -0.12], quieto: true });

  // Cardán: tubo largo con una cruceta en cada punta, para poder girar aunque suba y baje el eje de atrás
  const cd = c(); const TUBO = ['#3b4248', 0.6, 0.5]; const [c1, c2] = [[-1.176, 0.5615, 0], [-2.585, 0.4335, 0]];
  cd.capsula([-1.24, 0.5555, 0], [-2.52, 0.4395, 0], 0.036, TUBO, 22);
  for (const [[x, y], s] of [[c1, 1], [c2, -1]]) {
    cd.cil(0.0085, 0.0085, 0.082, PULIDO, [x, y, 0], 'y', 14).cil(0.0085, 0.0085, 0.082, PULIDO, [x, y, 0], 'z', 14).esfera(0.0145, PULIDO, [x, y, 0], [1, 1, 1], 14); // cruceta
    for (const k of [-1, 1]) { cd.caja(0.05, 0.0125, 0.032, TUBO, [x + s * 0.017, y + k * 0.0335, 0], [0, 0, 0], 0.005).caja(0.052, 0.032, 0.0125, TUBO, [x - s * 0.02, y - s * 0.002, k * 0.0335], [0, 0, 0], 0.005); cd.cil(0.0125, 0.0125, 0.0035, PULIDO, [x, y + k * 0.0405, 0], 'y', 16).cil(0.0125, 0.0125, 0.0035, PULIDO, [x, y, k * 0.0405], 'z', 16); }
    cd.torno([[0, -0.012], [0.026, -0.012], [0.04, 0.004], [0.04, 0.012], [0, 0.012]], TUBO, [x - s * 0.05, y - 0.0045 * s, 0], 'x', 22, [1, -s, 1]);
    cd.cil(0.05, 0.05, 0.011, PULIDO, [x + s * 0.0455, y + 0.004 * s, 0], 'x', 24);
  }
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; cd.cil(0.0085, 0.0085, 0.012, A.laton, [-1.142, 0.5655 + Math.cos(a) * 0.041, Math.sin(a) * 0.041], 'x', 6); } // pernos de la brida
  cd.caja(0.05, 0.004, 0.012, A.amarillo, [-1.28, 0.5885, 0], [0, 0, 0.09]); // marca para montarlo en la misma posición
  registrar('cardan', cd.malla([-1.87, 0.5, 0]), { ...debajo(-0.5, 0.75), vista: [0.3, -0.35, 1], radio: 1.9, salida: [-0.05, -0.2, 0], piso: true, carga: true });
}
