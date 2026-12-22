// Muebles y objetos del taller: banco, tablero, estante, mesa, compresor, llantas y sala de espera.
import { Constructor, A, bulto } from '../nucleo/constructor.js';
import { LIMITES as L, LUGARES as P } from './medidas.js';

const VIGA = ['#3b4650', 0.4, 0.5]; const LAMINA = ['#aab3b8', 0.75, 0.36]; const CARTON = ['#c4935a', 0, 0.9]; const CINTA = ['#e2cfa4', 0, 0.6];
const caucho = ['#1b1d1f', 0, 0.85];

export function amoblar(c, luz) {
  tablero(c, luz); estante(c); mesa(c); liquidos(c); compresor(c); sala(c); llantas(c);
}

// Rueda giratoria pequeña para mesas y equipos
export function rodachina(c, [x, y, z], r = 0.045, color = A.acero) {
  c.torno([[0, -0.014], [r * 0.8, -0.016], [r, -0.009], [r, 0.009], [r * 0.8, 0.016], [0, 0.014]], caucho, [x, r, z], 'z', 18).cil(r * 0.35, r * 0.35, 0.036, A.acero, [x, r, z], 'z', 10);
  c.caja(0.03, y - r, 0.05, color, [x, (y + r) / 2, z], [0, 0, 0], 0.008);
}

// Tablero de herramientas, banco de madera, cajonera, prensa, esmeril y radio
function tablero(c, luz) {
  const { x } = P.tableroHerramientas; const w = -L.z;
  c.caja(3.5, 1.38, 0.035, ['#d6a262', 0, 0.75], [x, 1.62, w + 0.03], [0, 0, 0], 0.012);
  for (let i = 0; i < 24; i++) for (let j = 0; j < 9; j++) c.agregar(circulo(), ['#8a5f30', 0, 0.9], [x - 1.61 + i * 0.14, 1.06 + j * 0.14, w + 0.049]); // huecos del tablero
  c.caja(3.62, 0.07, 0.08, A.madera, [x, 2.33, w + 0.045], [0, 0, 0], 0.02); for (const s of [-1, 1]) c.caja(0.07, 1.42, 0.08, A.madera, [x + s * 1.78, 1.62, w + 0.045], [0, 0, 0], 0.02);
  // Lámpara de brazo sobre el banco
  c.caja(3.0, 0.07, 0.16, ['#e8ecec', 0.2, 0.4], [x, 2.47, w + 0.2], [0, 0, 0], 0.03); luz.caja(2.8, 0.02, 0.08, ['#fffbe9', 0, 1], [x, 2.43, w + 0.2], [0, 0, 0], 0.008);
  // Banco
  c.caja(3.55, 0.075, 0.66, ['#b07d43', 0, 0.6], [x, 0.86, w + 0.35], [0, 0, 0], 0.025);
  for (let i = 0; i < 4; i++) c.caja(3.5, 0.002, 0.004, ['#8a5f30', 0, 0.9], [x, 0.8985, w + 0.14 + i * 0.14]); // tablas
  for (const s of [-1, 1]) for (const z of [0.12, 0.58]) c.capsula([x + s * 1.66, 0.02, w + z], [x + s * 1.66, 0.82, w + z], 0.032, VIGA, 12);
  c.capsula([x - 1.66, 0.22, w + 0.12], [x + 0.35, 0.22, w + 0.12], 0.02, VIGA); c.caja(1.9, 0.03, 0.46, LAMINA, [x - 0.68, 0.24, w + 0.35], [0, 0, 0], 0.01);
  // Cajonera roja
  c.caja(1.14, 0.74, 0.54, ['#bf2a1b', 0.25, 0.32], [x + 0.98, 0.45, w + 0.34], [0, 0, 0], 0.035);
  for (let i = 0; i < 4; i++) { const y = 0.18 + i * 0.17; c.caja(1.04, 0.145, 0.03, ['#d23a28', 0.25, 0.3], [x + 0.98, y, w + 0.612], [0, 0, 0], 0.014); c.capsula([x + 0.64, y + 0.035, w + 0.645], [x + 1.32, y + 0.035, w + 0.645], 0.0085, A.acero); for (const s of [-1, 1]) c.capsula([x + 0.98 + s * 0.3, y + 0.035, w + 0.62], [x + 0.98 + s * 0.3, y + 0.035, w + 0.645], 0.006, A.acero, 6); }
  // Prensa
  const px = x - 1.4; const pz = w + 0.45; const AZ = ['#2b66b0', 0.35, 0.4];
  c.torno([[0, 0], [0.085, 0], [0.085, 0.02], [0.05, 0.035], [0.045, 0.07]], AZ, [px, 0.897, pz], 'y', 20).caja(0.1, 0.075, 0.2, AZ, [px, 0.995, pz - 0.03], [0, 0, 0], 0.025);
  for (const [z, s] of [[0.045, 1], [0.13, -1]]) { c.caja(0.13, 0.095, 0.045, AZ, [px, 1.055, pz + z - 0.03], [0, 0, 0], 0.016); c.caja(0.135, 0.028, 0.014, A.acero, [px, 1.088, pz + z - 0.03 + s * 0.022]); }
  c.cil(0.013, 0.013, 0.2, A.acero, [px, 1.0, pz + 0.18], 'z', 12).capsula([px - 0.085, 0.985, pz + 0.26], [px + 0.085, 1.015, pz + 0.26], 0.0075, A.acero);
  // Esmeril de dos piedras
  const ex = x + 1.52; const ez = w + 0.36;
  c.cil(0.062, 0.062, 0.17, ['#2f8a5b', 0.3, 0.4], [ex, 1.03, ez], 'x', 22).caja(0.13, 0.07, 0.12, ['#2f8a5b', 0.3, 0.4], [ex, 0.94, ez], [0, 0, 0], 0.02);
  for (const s of [-1, 1]) { c.torno([[0.02, -0.014], [0.077, -0.014], [0.08, 0], [0.077, 0.014], [0.02, 0.014]], ['#9b9a94', 0, 0.95], [ex + s * 0.135, 1.03, ez], 'x', 26); c.lamina((u, v) => { const a = -0.5 + u * 3.5; return [ex + s * (0.115 + 0.044 * v), 1.03 + Math.sin(a) * 0.093, ez - Math.cos(a) * 0.093]; }, 18, 1, A.hierro); c.caja(0.04, 0.008, 0.05, A.acero, [ex + s * 0.135, 1.0, ez + 0.1]); }
  // Radio viejo y taza de tinto
  const rx = x - 1.05; const rz = w + 0.17;
  c.caja(0.3, 0.17, 0.09, ['#8d3b2a', 0.1, 0.4], [rx, 0.985, rz], [0, 0.18, 0], 0.03); for (const s of [-1, 1]) c.cil(0.05, 0.05, 0.012, ['#2a2f34', 0, 0.9], [rx + s * 0.085 + 0.006, 0.985, rz + 0.047 - s * 0.015], 'z', 22);
  c.capsula([rx + 0.11, 1.06, rz - 0.02], [rx + 0.27, 1.33, rz - 0.06], 0.0028, A.acero, 6); c.tubo([[rx - 0.1, 1.06, rz], [rx - 0.07, 1.11, rz], [rx + 0.07, 1.11, rz], [rx + 0.1, 1.06, rz]], 0.007, A.negro);
  taza(c, [x + 0.3, 0.898, w + 0.24], ['#f2f4f3', 0, 0.3]);
}
const circulo = () => { const g = new Constructor().cil(0.008, 0.008, 0.002, A.negro, [0, 0, 0], 'z', 6).geometria(); return g; };

function taza(c, [x, y, z], a) {
  c.torno([[0, 0.004], [0.024, 0.004], [0.034, 0.02], [0.038, 0.07], [0.035, 0.07], [0.031, 0.02], [0, 0.012]], a, [x, y, z], 'y', 18).cil(0.0345, 0.0345, 0.002, ['#2c170c', 0.1, 0.1], [x, y + 0.058, z], 'y', 16);
  c.aro(0.018, 0.005, a, [x + 0.045, y + 0.038, z], 'z', 14);
}

// Caja de cartón con cinta
function carton(c, w, h, d, [x, y, z], giro = 0, color = CARTON) {
  c.caja(w, h, d, color, [x, y + h / 2, z], [0, giro, 0], 0.012).caja(0.05, h + 0.004, d + 0.003, CINTA, [x, y + h / 2, z], [0, giro, 0], 0.012);
}

function estante(c) {
  const e = P.estante; const z = e.z - 0.1;
  for (const dx of [-1.2, 1.2]) for (const dz of [-0.21, 0.21]) c.caja(0.05, 2.06, 0.05, ['#2f6fb8', 0.3, 0.45], [e.x + dx, 1.03, z + dz], [0, 0, 0], 0.012);
  for (const y of [0.35, 0.95, 1.5, 1.98]) { c.caja(2.46, 0.03, 0.46, LAMINA, [e.x, y + 0.005, z], [0, 0, 0], 0.01); for (const s of [-1, 1]) c.caja(2.46, 0.055, 0.02, ['#e2872b', 0.2, 0.45], [e.x, y - 0.005, z + s * 0.225], [0, 0, 0], 0.008); }
  for (const s of [-1, 1]) c.barra([e.x + s * 1.2, 0.35, z - 0.21], [e.x + s * 1.2, 0.95, z + 0.21], 0.018, 0.006, A.hierro);
  // Abajo y arriba: cajas, tarros, filtros y rollos de manguera (los repuestos del caso van en el medio)
  carton(c, 0.42, 0.26, 0.32, [e.x - 0.92, 0.37, z], 0.05); carton(c, 0.3, 0.2, 0.28, [e.x - 0.5, 0.37, z], -0.12, ['#b5834c', 0, 0.9]);
  for (let i = 0; i < 5; i++) c.torno([[0, 0], [0.05, 0], [0.053, 0.01], [0.053, 0.11], [0.045, 0.125], [0, 0.125]], [['#1f4e8c', '#c4301f', '#e8ecec'][i % 3], 0.2, 0.35], [e.x - 0.16 + (i % 3) * 0.125, 0.37, z + (i > 2 ? 0.08 : -0.07)], 'y', 18);
  for (let i = 0; i < 4; i++) c.aro(0.15 - i * 0.012, 0.017, [i % 2 ? '#22272b' : '#2c3237', 0, 0.8], [e.x + 0.55, 0.39 + i * 0.033, z], 'y', 26);
  carton(c, 0.3, 0.3, 0.3, [e.x + 0.97, 0.37, z], 0.1, ['#5f86b3', 0, 0.85]);
  carton(c, 0.36, 0.2, 0.3, [e.x - 0.95, 2.0, z], 0.08); carton(c, 0.26, 0.16, 0.26, [e.x - 0.93, 2.2, z], -0.15, ['#b5834c', 0, 0.9]);
  for (let i = 0; i < 3; i++) galon(c, [e.x - 0.42 + i * 0.21, 2.0, z], [['#e0a82a', '#3f8f5a', '#c4301f'][i], 0, 0.35], 0.1);
  carton(c, 0.44, 0.24, 0.32, [e.x + 0.48, 2.0, z], -0.05, ['#d5dadb', 0, 0.8]); carton(c, 0.24, 0.2, 0.26, [e.x + 0.95, 2.0, z], 0.12, ['#c4301f', 0, 0.7]);
}

// Garrafa con asa y tapa. Origen en la base.
export function galon(c, [x, y, z], color, giro = 0, etiqueta = A.blanco, t = 1) {
  const g = new Constructor();
  g.caja(0.17, 0.19, 0.105, color, [0, 0.095, 0], [0, 0, 0], 0.028).torno([[0.05, 0.0], [0.042, 0.02], [0.024, 0.035], [0.024, 0.052]], color, [0.045, 0.18, 0], 'y', 16);
  g.tubo([[0.02, 0.21, 0], [-0.03, 0.235, 0], [-0.07, 0.215, 0], [-0.078, 0.17, 0]], 0.011, color, 14).caja(0.12, 0.085, 0.108, etiqueta, [0, 0.085, 0], [0, 0, 0], 0.012);
  g.cil(0.0235, 0.0235, 0.003, ['#14181b', 0, 0.8], [0.045, 0.2295, 0], 'y', 16).cil(0.028, 0.028, 0.026, etiqueta, [0.045, 0.238, 0], 'y', 16); // hueco de la boca y, de última, su tapa
  for (const p of g.partes) { p.scale(t, t, t); p.rotateY(giro); p.translate(x, y, z); c.partes.push(p); }
  return c;
}

// Mesa rodante para piezas desmontadas
function mesa(c) {
  const m = P.mesa;
  c.caja(m.ancho, 0.03, m.fondo, LAMINA, [m.x, m.alto - 0.0175, m.z], [0, 0, 0], 0.012);
  const X = m.ancho / 2 - 0.05; const Z = m.fondo / 2 - 0.05;
  c.caja(m.ancho - 0.06, 0.05, m.fondo - 0.06, ['#2b66b0', 0.3, 0.4], [m.x, m.alto - 0.055, m.z], [0, 0, 0], 0.02);
  c.caja(m.ancho - 0.1, 0.025, m.fondo - 0.1, LAMINA, [m.x, 0.3, m.z], [0, 0, 0], 0.01);
  for (const s of [-1, 1]) for (const k of [-1, 1]) { c.capsula([m.x + s * X, 0.14, m.z + k * Z], [m.x + s * X, m.alto - 0.06, m.z + k * Z], 0.023, ['#2b66b0', 0.3, 0.4], 12); rodachina(c, [m.x + s * X, 0.14, m.z + k * Z], 0.05); }
  c.tubo([[m.x - X, 0.78, m.z - Z], [m.x - X - 0.09, 0.84, m.z - Z], [m.x - X - 0.09, 0.84, m.z + Z], [m.x - X, 0.78, m.z + Z]], 0.012, A.acero, 24); // manija
  // Bandeja de abajo: caja plástica y rollo de papel
  c.caja(0.42, 0.14, 0.3, ['#d23a28', 0, 0.5], [m.x - 0.4, 0.385, m.z], [0, 0.08, 0], 0.03).caja(0.37, 0.02, 0.25, ['#7f1f14', 0, 0.8], [m.x - 0.4, 0.447, m.z], [0, 0.08, 0]);
  c.cil(0.075, 0.075, 0.24, ['#5b9fd6', 0, 0.95], [m.x + 0.35, 0.39, m.z + 0.02], 'x', 22).cil(0.022, 0.022, 0.243, CARTON, [m.x + 0.35, 0.39, m.z + 0.02], 'x', 12);
}

// Caneca de aceite usado, bidón de refrigerante y extintor
function liquidos(c) {
  const k = P.caneca; const V = ['#2f7049', 0.35, 0.45]; const p = [[0, 0], [0.285, 0], [0.297, 0.02]];
  for (const y of [0.3, 0.59]) p.push([0.292, y - 0.03], [0.309, y - 0.012], [0.309, y + 0.012], [0.292, y + 0.03]);
  p.push([0.292, 0.84], [0.304, 0.86], [0.304, 0.88], [0.288, 0.88], [0.284, 0.865], [0, 0.865]);
  c.torno(p, V, [k.x, 0, k.z], 'y', 32).cil(0.032, 0.032, 0.02, A.acero, [k.x - 0.15, 0.875, k.z], 'y', 14);
  c.torno([[0.2, 0.17], [0.205, 0.175], [0.195, 0.155], [0.06, 0.05], [0.035, 0], [0.03, 0], [0.055, 0.055], [0.19, 0.16]], A.acero, [k.x, 0.87, k.z], 'y', 26);
  const b = P.bidon; const G = ['#2fa36b', 0, 0.4];
  c.caja(0.44, 0.5, 0.32, G, [b.x, 0.25, b.z], [0, 0, 0], 0.07).torno([[0.08, 0], [0.055, 0.03], [0.05, 0.07]], G, [b.x - 0.11, 0.49, b.z], 'y', 18).cil(0.056, 0.056, 0.035, A.blanco, [b.x - 0.11, 0.565, b.z], 'y', 18);
  c.tubo([[b.x - 0.02, 0.49, b.z], [b.x, 0.57, b.z], [b.x + 0.13, 0.57, b.z], [b.x + 0.16, 0.48, b.z]], 0.018, G, 18); for (const y of [0.12, 0.38]) c.caja(0.45, 0.02, 0.33, ['#27895a', 0, 0.45], [b.x, y, b.z], [0, 0, 0], 0.009);
  const [x, y, z] = [6.35, 1.02, -L.z + 0.14];
  c.torno([[0, 0], [0.07, 0.005], [0.075, 0.03], [0.075, 0.36], [0.06, 0.42], [0.025, 0.45], [0.022, 0.48]], ['#c8281a', 0.25, 0.28], [x, y - 0.2, z], 'y', 24).cil(0.0755, 0.0755, 0.12, A.blanco, [x, y + 0.02, z], 'y', 24);
  c.caja(0.03, 0.05, 0.09, A.negro, [x, y + 0.3, z + 0.02], [0, 0, 0], 0.01).capsula([x, y + 0.34, z - 0.01], [x, y + 0.35, z + 0.1], 0.009, A.acero).tubo([[x, y + 0.29, z + 0.04], [x + 0.1, y + 0.22, z + 0.05], [x + 0.1, y - 0.02, z + 0.03], [x + 0.095, y - 0.12, z + 0.02]], 0.011, A.negro, 20);
}

// Compresor de aire con tanque, motor y manómetro
function compresor(c) {
  const [x, z] = [7.0, -0.62]; const R = ['#c8281a', 0.3, 0.3];
  c.capsula([x, 0.42, z - 0.42], [x, 0.42, z + 0.42], 0.2, R, 24); for (const s of [-1, 1]) c.aro(0.202, 0.007, ['#a52014', 0.3, 0.4], [x, 0.42, z + s * 0.36], 'z', 30);
  for (const [dx, dz] of [[-0.13, 0.4], [0.13, 0.4]]) c.torno([[0, -0.022], [0.085, -0.025], [0.105, -0.014], [0.105, 0.014], [0.085, 0.025], [0, 0.022]], caucho, [x + dx * 1.35, 0.105, z + dz], 'x', 22);
  for (const s of [-1, 1]) c.capsula([x + s * 0.11, 0.26, z - 0.36], [x + s * 0.13, 0.02, z - 0.36], 0.017, VIGA);
  c.caja(0.26, 0.02, 0.62, VIGA, [x, 0.625, z], [0, 0, 0], 0.008).cil(0.085, 0.085, 0.24, ['#39434c', 0.4, 0.45], [x, 0.73, z + 0.16], 'z', 22); for (let i = 0; i < 6; i++) c.aro(0.087, 0.004, VIGA, [x, 0.73, z + 0.08 + i * 0.03], 'z', 22);
  c.caja(0.15, 0.13, 0.14, ['#39434c', 0.4, 0.45], [x, 0.7, z - 0.18], [0, 0, 0], 0.03); for (let i = 0; i < 5; i++) c.torno([[0.045, -0.004], [0.075, -0.004], [0.075, 0.004], [0.045, 0.004]], A.aluminio, [x, 0.785 + i * 0.022, z - 0.18], 'y', 18); c.torno([[0, 0.03], [0.06, 0.025], [0.066, 0], [0.066, -0.01]], A.aluminio, [x, 0.905, z - 0.18], 'y', 18);
  c.lamina((u, v) => { const a = u * Math.PI * 2; const s = Math.sin(a); const k = Math.cos(a); return [x - 0.12, 0.745 + 0.115 * s, z - 0.01 + (0.2 + 0.05 * Math.abs(k)) * k + 0 * v].map((n, i) => n - (i === 0 ? v * 0.045 : 0)); }, 30, 1, ['#f2ae1c', 0.1, 0.45]); // guarda de la correa
  c.tubo([[x, 0.88, z - 0.12], [x + 0.08, 0.92, z - 0.02], [x + 0.1, 0.75, z + 0.02], [x + 0.06, 0.6, z + 0.02]], 0.011, ['#c98a4a', 0.9, 0.3], 24);
  c.torno([[0, 0.016], [0.034, 0.016], [0.038, 0], [0.034, -0.01]], A.acero, [x - 0.17, 0.62, z - 0.32], 'x', 20).cil(0.031, 0.031, 0.003, A.blanco, [x - 0.182, 0.62, z - 0.32], 'x', 20).barra([x - 0.185, 0.62, z - 0.32], [x - 0.185, 0.64, z - 0.308], 0.003, 0.002, A.rojo);
  c.tubo([[x, 0.5, z + 0.3], [x + 0.25, 0.75, z + 0.2], [x + 0.36, 1.0, z + 0.03]], 0.013, ['#3f79c4', 0, 0.5], 20).capsula([x, 0.62, z + 0.42], [x, 0.78, z + 0.6], 0.014, VIGA).capsula([x - 0.13, 0.78, z + 0.6], [x + 0.13, 0.78, z + 0.6], 0.017, A.negro);
}

// Sala de espera: sofá, mesita con termo de tinto, matera y revistas
function sala(c) {
  const [x, z] = [-5.75, 4.98]; const T = ['#d9762b', 0, 0.95]; const T2 = ['#c4631a', 0, 0.95];
  c.caja(1.72, 0.2, 0.62, T2, [x, 0.24, z], [0, 0, 0], 0.07); c.caja(1.72, 0.56, 0.2, T2, [x, 0.52, z + 0.3], [-0.12, 0, 0], 0.09);
  for (const s of [-1, 1]) { c.caja(0.8, 0.15, 0.56, T, [x + s * 0.41, 0.4, z - 0.02], [0, 0, 0], 0.065); c.caja(0.78, 0.4, 0.17, T, [x + s * 0.41, 0.66, z + 0.21], [-0.16, 0, 0], 0.075); c.caja(0.17, 0.4, 0.66, T2, [x + s * 0.92, 0.38, z], [0, 0, 0], 0.075); for (const k of [-1, 1]) c.cil(0.024, 0.018, 0.14, A.madera, [x + s * 0.8, 0.07, z + k * 0.22], 'y', 12); }
  c.caja(0.36, 0.3, 0.12, ['#1f4e8c', 0, 0.95], [x - 0.58, 0.6, z + 0.08], [-0.3, 0.25, 0.12], 0.055);
  // Mesita redonda
  const mx = -7.02; const mz = 5.0;
  c.torno([[0, 0.5], [0.24, 0.5], [0.25, 0.485], [0.24, 0.47], [0.04, 0.46], [0.03, 0.04], [0.17, 0.02], [0.18, 0]], A.madera, [mx, 0, mz], 'y', 28);
  c.torno([[0, 0], [0.058, 0], [0.062, 0.02], [0.062, 0.2], [0.05, 0.225], [0.038, 0.24], [0.042, 0.28], [0, 0.29]], ['#c4301f', 0.35, 0.3], [mx - 0.07, 0.5, mz + 0.06], 'y', 22).tubo([[mx - 0.128, 0.68, mz + 0.06], [mx - 0.17, 0.66, mz + 0.06], [mx - 0.17, 0.56, mz + 0.06], [mx - 0.13, 0.54, mz + 0.06]], 0.008, A.negro);
  taza(c, [mx + 0.1, 0.5, mz - 0.08], ['#f2f4f3', 0, 0.3]); taza(c, [mx + 0.13, 0.5, mz + 0.08], ['#3f79c4', 0, 0.3]);
  // Matera de hojas anchas
  const h = [-4.3, 5.02];
  c.torno([[0, 0.02], [0.13, 0.02], [0.18, 0.28], [0.2, 0.3], [0.2, 0.34], [0.175, 0.34], [0.17, 0.3], [0, 0.29]], ['#b5613a', 0, 0.8], [h[0], 0, h[1]], 'y', 24);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4; const alto = 0.42 + (i % 4) * 0.13; const abre = 0.42 - (i % 4) * 0.07; const ancho = 0.055;
    c.lamina((u, v) => { const r = 0.02 + abre * u; const y = 0.3 + alto * Math.sin(u * 2.1) * (1.15 - 0.35 * u); const w = (v - 0.5) * 2 * ancho * Math.sin(Math.PI * Math.min(1, u * 0.96 + 0.04)) ** 0.7; return [h[0] + Math.sin(a) * r + Math.cos(a) * w, y - Math.abs(v - 0.5) * 0.03, h[1] + Math.cos(a) * r - Math.sin(a) * w]; }, 9, 2, [i % 2 ? '#3f8a4b' : '#5aa35c', 0, 0.7]);
  }
}

function llantas(c) {
  const perfil = [[0.19, -0.088], [0.25, -0.1], [0.31, -0.096], [0.336, -0.075], [0.343, -0.03], [0.335, -0.026], [0.335, -0.018], [0.343, -0.014], [0.343, 0.014], [0.335, 0.018], [0.335, 0.026], [0.343, 0.03], [0.336, 0.075], [0.31, 0.096], [0.25, 0.1], [0.19, 0.088], [0.186, 0], [0.19, -0.088]];
  const una = (p, eje) => c.torno(perfil, caucho, p, eje, 40).matiz((x, y, z) => { const r = eje === 'y' ? Math.hypot(x - p[0], z - p[2]) : Math.hypot(x - p[0], y - p[1]); const a = eje === 'y' ? Math.atan2(z - p[2], x - p[0]) : Math.atan2(y - p[1], x - p[0]); return r > 0.33 && Math.sin(a * 40) > 0 ? 0.55 : 1; });
  for (let i = 0; i < 4; i++) una([6.75 + (i % 2) * 0.03, 0.1 + i * 0.2, -4.75 + (i % 3) * 0.025], 'y');
  una([6.02, 0.34, -5.32], 'z');
  // Cilindros de soldadura encadenados
  for (const [x, color, h] of [[-7.05, ['#2f7a4a', 0.3, 0.4], 1.35], [-6.72, ['#8a3a2a', 0.3, 0.4], 1.12]]) c.torno([[0, 0], [0.105, 0], [0.11, 0.02], [0.11, h - 0.18], [0.09, h - 0.07], [0.04, h], [0.035, h + 0.05]], color, [x, 0, -5.2], 'y', 24).cil(0.018, 0.018, 0.09, A.laton, [x, h + 0.08, -5.2], 'y', 12).cil(0.03, 0.03, 0.014, A.negro, [x, h + 0.13, -5.2], 'y', 14).cil(0.026, 0.026, 0.02, A.acero, [x + 0.05, h + 0.08, -5.17], 'z', 16);
  c.tubo([[-7.18, 0.8, -5.18], [-7.05, 0.8, -5.08], [-6.88, 0.79, -5.09], [-6.72, 0.8, -5.08], [-6.59, 0.8, -5.18]], 0.008, A.acero, 30);
}
