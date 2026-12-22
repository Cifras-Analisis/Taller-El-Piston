// Vano del motor como en la foto: latas interiores, servofreno, depósitos, caja de
// fusibles, tubos del cortafuegos y ducto de aire. Es ambiente: no se desarma.
import { Constructor, A } from '../nucleo/constructor.js';
import { mat } from '../nucleo/materiales.js';
import { MOTOR_X } from './medidas.js';
import { PINTURA2 } from './carroceria.js';

const LATA = ['#8b9095', 0.45, 0.45]; const NEGRO = ['#17191b', 0.1, 0.42]; const ZINC = ['#cfd3c4', 0.85, 0.3];
const LECHOSO = ['#d8d6bd', 0, 0.45]; const CAUCHO = ['#1b1d1f', 0, 0.75]; const CLIP = ['#cdb83f', 0, 0.6];

export function crearVano(grupo) {
  const c = new Constructor(); // coordenadas del motor
  // Latas laterales con doblez arriba
  for (const s of [-1, 1]) {
    c.lamina((u, v) => { const x = -0.6 + 1.47 * u; const p = [[0.6, 0.5], [0.66, 0.62], [0.675, 0.85], [0.67, 0.99], [0.69, 1.015], [0.74, 1.02]]; const i = Math.min(4, Math.floor(v * 5)); const t = v * 5 - i; const baja = 0.09 * Math.max(0, u - 0.45); return [x, p[i][1] + (p[i + 1][1] - p[i][1]) * t - baja, s * (p[i][0] + (p[i + 1][0] - p[i][0]) * t)]; }, 10, 15, LATA);
    for (let i = 0; i < 4; i++) c.cil(0.009, 0.009, 0.01, A.acero, [-0.45 + i * 0.36, 1.022 - (i > 1 ? 0.03 : 0), 0.71 * s], 'y', 6);
  }
  // Cortafuegos y panel del frente
  c.lamina((u, v) => { const z = -0.7 + 1.4 * u; return [-0.578 - 0.012 * Math.cos(v * 9) * (v < 0.7 ? 1 : 0), 0.45 + 0.66 * v, -z]; }, 6, 24, LATA);
  c.caja(0.075, 0.03, 1.36, LATA, [0.845, 0.925, 0], [0, 0, 0], 0.012);
  c.caja(0.02, 0.14, 1.3, LATA, [0.876, 0.86, 0], [0, 0, 0], 0.006);
  for (const z of [-0.55, -0.3, 0.3, 0.55]) c.cil(0.008, 0.008, 0.01, A.acero, [0.845, 0.944, z], 'y', 6);
  c.caja(0.07, 0.03, 0.09, NEGRO, [0.85, 0.945, 0.02], [0, 0, 0], 0.01); // chapa del capó

  // Servofreno, bomba de freno y su depósito
  const zf = -0.4;
  c.torno([[0, -0.06], [0.1, -0.055], [0.122, -0.03], [0.124, 0.0], [0.115, 0.01], [0.112, 0.03], [0.075, 0.055], [0.04, 0.06], [0, 0.06]], NEGRO, [-0.535, 0.965, zf], 'x', 40);
  c.capsula([-0.46, 0.965, zf], [-0.34, 0.965, zf], 0.021, A.aluminio);
  c.torno([[0.02, 0], [0.024, 0.02], [0.038, 0.03], [0.04, 0.06], [0.034, 0.066]], LECHOSO, [-0.42, 0.985, zf], 'y', 24);
  c.torno([[0.038, 0], [0.04, 0.004], [0.04, 0.02], [0.034, 0.026], [0, 0.027]], NEGRO, [-0.42, 1.045, zf], 'y', 26);
  c.cil(0.013, 0.013, 0.003, A.amarillo, [-0.42, 1.073, zf], 'y', 8);
  for (const d of [0, 0.045]) c.tubo([[-0.36 - d, 0.95, zf + 0.02], [-0.34 - d, 0.9, zf + 0.07], [-0.45, 0.8, zf + 0.12 + d], [-0.58, 0.72, zf + 0.12]], 0.004, ZINC, 14);
  // Depósito pequeño del embrague
  c.torno([[0.02, 0], [0.024, 0.045], [0.026, 0.05], [0.026, 0.064], [0, 0.066]], NEGRO, [-0.565, 0.995, -0.565], 'y', 20);
  c.capsula([-0.58, 0.985, -0.565], [-0.5, 0.98, -0.565], 0.015, A.hierro);
  // Depósito de la dirección hidráulica: vaso negro y azul con tapa blanca
  const zd = [-0.215, 0, -0.415];
  c.torno([[0, 0], [0.042, 0.002], [0.045, 0.05]], NEGRO, [zd[0], 0.86, zd[2]], 'y', 26);
  c.torno([[0.045, 0], [0.047, 0.03]], ['#4d5f70', 0.1, 0.3], [zd[0], 0.91, zd[2]], 'y', 26);
  c.torno([[0.047, 0], [0.047, 0.018], [0.052, 0.022]], LECHOSO, [zd[0], 0.94, zd[2]], 'y', 26);
  c.torno([[0.055, 0], [0.056, 0.022], [0.05, 0.032], [0.02, 0.031], [0, 0.03]], ['#e6e3cf', 0, 0.5], [zd[0], 0.96, zd[2]], 'y', 30);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; c.capsula([zd[0] + Math.cos(a) * 0.056, 0.963, zd[2] + Math.sin(a) * 0.056], [zd[0] + Math.cos(a) * 0.056, 0.98, zd[2] + Math.sin(a) * 0.056], 0.004, ['#e6e3cf', 0, 0.5], 6); }
  c.tubo([[zd[0], 0.865, zd[2]], [-0.14, 0.8, -0.36], [0.1, 0.68, -0.32], [0.3, 0.67, -0.26]], 0.011, CAUCHO, 18);

  // Caja de fusibles y relés detrás de la batería
  c.caja(0.2, 0.085, 0.12, NEGRO, [0.2, 0.945, 0.575], [0, 0.06, 0], 0.014);
  c.caja(0.17, 0.012, 0.1, ['#24282b', 0.1, 0.5], [0.2, 0.992, 0.575], [0, 0.06, 0], 0.005);
  for (let i = 0; i < 4; i++) c.capsula([0.14 + i * 0.04, 1.0, 0.54], [0.14 + i * 0.04, 1.0, 0.61], 0.004, NEGRO, 6);
  c.caja(0.04, 0.05, 0.035, NEGRO, [0.03, 0.95, 0.63], [0, 0, 0], 0.006);
  for (let i = 0; i < 4; i++) c.tubo([[0.1, 0.94 - i * 0.012, 0.56], [-0.05, 0.9 - i * 0.01, 0.52 + i * 0.012], [-0.3, 0.95 + i * 0.01, 0.56], [-0.57, 0.98 + i * 0.012, 0.48]], 0.005, CAUCHO, 18);
  // Motor de la válvula del cortafuegos y su cable
  c.torno([[0, 0], [0.036, 0.004], [0.04, 0.03], [0.03, 0.055], [0.012, 0.06], [0, 0.06]], NEGRO, [-0.58, 1.0, 0.5], 'x', 24);
  c.tubo([[-0.52, 1.0, 0.5], [-0.42, 1.03, 0.52], [-0.38, 0.9, 0.58], [-0.4, 0.75, 0.6]], 0.006, CAUCHO, 16);

  // Tubos del cortafuegos con grapas amarillas
  for (const [y, r] of [[1.065, 0.0085], [1.035, 0.0055], [1.015, 0.0045]]) c.tubo([[-0.57, y - 0.01, -0.22], [-0.575, y, -0.1], [-0.575, y, 0.28], [-0.55, y - 0.02, 0.36], [-0.3, 0.92, 0.42], [-0.02, 0.74, 0.46]], r, ZINC, 36);
  for (const z of [-0.12, 0.06, 0.22]) c.caja(0.03, 0.075, 0.022, CLIP, [-0.572, 1.04, z], [0, 0, 0], 0.005);
  c.tubo([[-0.56, 1.06, -0.22], [-0.5, 1.05, -0.26], [-0.45, 0.98, -0.28], [-0.43, 0.9, -0.29]], 0.014, CAUCHO, 14); // vacío del servofreno

  // Ducto de aire "ISUZU" junto al guardabarros izquierdo y botella del lavavidrios
  c.lamina((u, v) => { const a = v * Math.PI * 2; const x = 0.2 + 0.55 * u; const y = 0.9 - 0.02 * u; return [x, y + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.6 * 0.055, -0.625 + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.6 * 0.03]; }, 8, 24, NEGRO);
  c.capsula([0.2, 0.9, -0.625], [0.2, 0.93, -0.625], 0.042, NEGRO, 14);
  c.tubo([[0.7, 0.88, -0.62], [0.74, 0.84, -0.58], [0.7, 0.8, -0.52], [0.6, 0.79, -0.5]], 0.04, NEGRO, 16);
  c.caja(0.075, 0.045, 0.05, ZINC, [0.03, 0.8, -0.6], [0, 0, 0], 0.006); // válvula reguladora
  c.tubo([[0.05, 0.8, -0.57], [0.13, 0.78, -0.55], [0.2, 0.72, -0.57]], 0.012, CAUCHO, 10);
  // Manguera delgada y mazo de cables junto al radiador
  c.tubo([[0.6, 0.95, 0.62], [0.72, 0.93, 0.5], [0.82, 0.92, 0.33], [0.84, 0.9, 0]], 0.008, CAUCHO, 18);
  const m = c.malla([0, 0, 0], mat.vano);
  m.position.x = MOTOR_X; m.name = 'vano';
  grupo.add(m);
  return m;
}
