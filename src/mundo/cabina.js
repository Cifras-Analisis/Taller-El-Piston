// Interior de la cabina: tablero de instrumentos, timón, asientos y consola.
import * as THREE from 'three';
import { Constructor, A } from '../nucleo/constructor.js';
import { mat } from '../nucleo/materiales.js';

const TAB = ['#3a4046', 0, 0.85]; const TAB2 = ['#262b30', 0, 0.8]; const TELA = ['#5c646c', 0, 0.98]; const TELA2 = ['#454c53', 0, 0.98]; const NEGRO = ['#15181b', 0, 0.6];
export const OJOS = [0.0, 1.385, -0.36]; // cabeza del conductor

export function crearCabina(grupo) {
  const c = new Constructor();
  // Piso, túnel y cortafuegos
  c.caja(1.7, 0.02, 1.5, ['#2c3034', 0, 0.95], [-0.14, 0.6, 0]);
  c.capsula([0.6, 0.62, 0], [-0.9, 0.6, 0], 0.13, ['#2c3034', 0, 0.95], 12);
  c.caja(0.02, 0.5, 1.46, TAB2, [0.735, 0.86, 0]);
  // Tablero: panza curva de lado a lado con visera sobre los relojes
  c.lamina((u, v) => { const z = -0.74 + 1.48 * u; const p = [[0.74, 1.1], [0.6, 1.105], [0.47, 1.09], [0.42, 1.05], [0.425, 0.98], [0.46, 0.88], [0.55, 0.8]]; const i = Math.min(5, Math.floor(v * 6)); const t = v * 6 - i; return [p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t, z]; }, 10, 18, TAB);
  c.lamina((u, v) => { const a = Math.PI * u; return [0.4 + 0.2 * v, 1.075 + 0.065 * Math.sin(a) * (1 - v * 0.6), -0.36 + 0.19 * Math.cos(a)]; }, 16, 4, TAB2);
  // Relojes: velocidad, temperatura y ACPM (los de verdad se ven en pantalla al manejar)
  c.caja(0.01, 0.1, 0.33, NEGRO, [0.432, 1.075, -0.36], [0, 0, 0.12]);
  for (const [z, r] of [[-0.43, 0.043], [-0.32, 0.043], [-0.245, 0.024]]) { c.aro(r, 0.003, A.aluminio, [0.424, 1.08, z], 'x', 24); c.cil(r, r, 0.002, ['#0d1114', 0, 0.4], [0.425, 1.08, z], 'x', 24); c.barra([0.421, 1.08, z], [0.421, 1.08 + r * 0.55, z + r * 0.5], 0.0025, 0.003, A.rojo); }
  // Radio, rejillas de aire, guantera y manijas
  c.caja(0.02, 0.13, 0.22, TAB2, [0.42, 0.985, 0.02], [0, 0, 0], 0.008);
  c.caja(0.012, 0.045, 0.17, ['#101316', 0.1, 0.4], [0.41, 1.02, 0.02], [0, 0, 0], 0.004);
  for (const z of [-0.055, 0.095]) c.cil(0.011, 0.012, 0.014, A.aluminio, [0.403, 1.02, z], 'x', 14);
  for (let i = 0; i < 3; i++) c.cil(0.014, 0.016, 0.014, NEGRO, [0.41, 0.955, -0.035 + i * 0.055], 'x', 14);
  for (const z of [-0.66, 0.2, 0.62]) { c.caja(0.014, 0.05, 0.11, NEGRO, [0.42, 1.04, z], [0, 0, 0], 0.005); for (let i = 0; i < 4; i++) c.capsula([0.41, 1.024 + i * 0.011, z - 0.045], [0.41, 1.024 + i * 0.011, z + 0.045], 0.0025, TAB); }
  c.caja(0.014, 0.12, 0.32, TAB2, [0.432, 0.95, 0.42], [0, 0, 0.12], 0.006);
  c.capsula([0.42, 0.99, 0.38], [0.42, 0.99, 0.46], 0.007, NEGRO);
  // Columna del timón, pedales y espejo
  c.capsula([0.55, 0.98, -0.36], [0.37, 1.02, -0.36], 0.034, TAB2);
  for (const [z, h] of [[-0.5, 0.09], [-0.36, 0.09], [-0.24, 0.13]]) { c.caja(0.02, h, 0.065, NEGRO, [0.58, 0.72, z], [0, 0, -0.4], 0.006); c.capsula([0.6, 0.78, z], [0.66, 0.92, z], 0.007, A.hierro); }
  c.capsula([0.29, 1.56, -0.12], [0.29, 1.56, 0.12], 0.026, NEGRO); c.capsula([0.29, 1.56, 0], [0.3, 1.62, 0], 0.007, NEGRO);
  for (const z of [-0.36, 0.36]) c.caja(0.2, 0.012, 0.38, ['#c9ccc9', 0, 0.95], [0.12, 1.6, z], [0, 0, -0.12], 0.006);
  // Asientos: dos sillas adelante y banca atrás
  const silla = (x, z, w) => {
    c.caja(0.48, 0.15, w, TELA, [x, 0.8, z], [0, 0, 0.06], 0.05);
    c.caja(0.15, 0.56, w, TELA, [x - 0.27, 1.08, z], [0, 0, 0.16], 0.055);
    c.caja(0.4, 0.02, w * 0.5, TELA2, [x + 0.01, 0.877, z], [0, 0, 0.06], 0.009);
    c.caja(0.02, 0.4, w * 0.5, TELA2, [x - 0.2, 1.09, z], [0, 0, 0.16], 0.009);
  };
  for (const z of [-0.36, 0.36]) { silla(0.02, z, 0.46); c.caja(0.09, 0.17, 0.26, TELA2, [-0.34, 1.44, z], [0, 0, 0.12], 0.04); }
  silla(-0.62, 0, 1.3);
  c.caja(0.02, 0.45, 1.44, TAB2, [-0.97, 0.86, 0]);
  const interior = c.malla([0, 0, 0], mat.carro);
  grupo.add(interior);

  // Timón: malla aparte porque gira
  const t = new Constructor();
  t.aro(0.178, 0.0155, NEGRO, [0, 0, 0], 'x', 40);
  t.torno([[0, 0.02], [0.05, 0.015], [0.062, -0.005], [0.05, -0.03]], TAB2, [0, 0, 0], 'x', 24);
  for (const a of [0.25, Math.PI - 0.25, Math.PI * 1.5]) t.capsula([-0.008, Math.sin(a) * 0.05, Math.cos(a) * 0.05], [0, Math.sin(a) * 0.17, Math.cos(a) * 0.17], 0.013, TAB2);
  t.capsula([-0.026, 0, -0.012], [-0.026, 0, 0.012], 0.007, ['#d9b64a', 0.9, 0.3]);
  const timon = new THREE.Group();
  timon.position.set(0.335, 1.035, -0.36); timon.rotation.z = -0.42;
  const giro = t.malla([0, 0, 0], mat.carro);
  timon.add(giro);
  grupo.add(timon);
  return { girar: (a) => { giro.rotation.x = a; }, interior };
}
