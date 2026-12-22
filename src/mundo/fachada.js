// Fachada del taller vista desde la vía. Mira hacia la carretera (-Z).
import { A } from '../nucleo/constructor.js';

const PARED = ['#e6e9e6', 0, 0.9]; const ZOCALO = ['#2a5f9e', 0, 0.75]; const VIGA = ['#3b4650', 0.3, 0.6]; const FONDO = ['#7b868d', 0, 0.9];

export function fachada(c) {
  const z = 5.3; const alto = 5.5;
  // Entrada de concreto y piso del local
  c.lamina((u, v) => { const x = (v - 0.5) * (13 - 5 * (1 - u)); return [x, 0.012, -1.66 + u * (z + 1.66)]; }, 6, 6, ['#a3a7a6', 0, 0.95]).matiz((x, y, q) => 0.95 + 0.06 * Math.sin(x * 2.2 + q));
  c.lamina((u, v) => [(v - 0.5) * 14.6, 0.014, z + u * 8.6], 3, 5, ['#8d9599', 0, 0.8]);
  // Frente con la entrada abierta
  for (const s of [-1, 1]) {
    c.caja(4.7, alto, 0.25, PARED, [s * 5.15, alto / 2, z], [0, 0, 0], 0.02);
    c.caja(4.72, 1.2, 0.29, ZOCALO, [s * 5.15, 0.6, z], [0, 0, 0], 0.02); c.caja(4.72, 0.07, 0.31, A.amarillo, [s * 5.15, 1.22, z], [0, 0, 0], 0.015);
    c.caja(0.2, 3.5, 0.34, A.amarillo, [s * 2.8, 1.75, z], [0, 0, 0], 0.03);
    c.caja(0.25, alto, 8.8, PARED, [s * 7.4, alto / 2, z + 4.4]);
    // Ventana con reja
    c.caja(1.9, 1.15, 0.31, VIGA, [s * 5.3 * 0.98, 2.35, z], [0, 0, 0], 0.03); c.caja(1.7, 0.95, 0.33, ['#22343f', 0.5, 0.1], [s * 5.3 * 0.98, 2.35, z]);
    for (let i = 0; i < 7; i++) c.capsula([s * 5.194 - 0.75 + i * 0.25, 1.88, z - 0.19], [s * 5.194 - 0.75 + i * 0.25, 2.82, z - 0.19], 0.014, VIGA, 6);
    // Reflector de pared
    c.capsula([s * 6.6, 3.3, z - 0.1], [s * 6.6, 3.5, z - 0.5], 0.03, VIGA, 6); c.torno([[0.02, 0], [0.16, -0.14], [0.15, -0.15]], A.amarillo, [s * 6.6, 3.52, z - 0.55], 'y', 14);
  }
  // Costado que se ve al llegar: zócalo, franja y ventanas altas
  for (const s of [-1, 1]) {
    c.caja(0.06, 1.2, 8.7, ZOCALO, [s * 7.54, 0.6, z + 4.4]); c.caja(0.08, 0.07, 8.7, A.amarillo, [s * 7.55, 1.22, z + 4.4]);
    for (let i = 0; i < 3; i++) { c.caja(0.1, 0.75, 1.5, VIGA, [s * 7.55, 2.35, z + 2 + i * 2.5], [0, 0, 0], 0.03); c.caja(0.12, 0.6, 1.34, ['#22343f', 0.5, 0.1], [s * 7.55, 2.35, z + 2 + i * 2.5]); }
  }
  // Poste con aviso perpendicular a la vía: se lee desde lejos
  c.cil(0.09, 0.11, 4.9, VIGA, [-6.5, 2.45, 3.6], 'y', 14); c.caja(0.1, 0.72, 3.1, VIGA, [-6.5, 4.3, 1.95], [0, 0, 0], 0.03); c.capsula([-6.5, 4.85, 3.6], [-6.5, 4.75, 0.5], 0.035, VIGA, 8);
  c.caja(5.7, alto - 3.5, 0.25, PARED, [0, (alto + 3.5) / 2, z], [0, 0, 0], 0.02);
  // Cortina enrollada
  c.cil(0.26, 0.26, 5.4, ['#8c979e', 0.5, 0.5], [0, 3.42, z + 0.3], 'x', 18); c.caja(5.5, 0.18, 0.2, VIGA, [0, 3.16, z + 0.05], [0, 0, 0], 0.02);
  // Adentro: pared del fondo, elevador, tablero de herramientas y lámparas
  c.caja(14.6, alto, 0.1, FONDO, [0, alto / 2, z + 8.6]); c.caja(14.6, 1.25, 0.14, ['#234f83', 0, 0.8], [0, 0.62, z + 8.58]);
  for (const s of [-1, 1]) c.caja(0.3, 3.4, 0.25, A.azul, [s * 1.75, 1.7, z + 4.6], [0, 0, 0], 0.03);
  c.caja(3.6, 0.16, 0.2, A.azul, [0, 3.36, z + 4.6], [0, 0, 0], 0.03);
  c.caja(3, 1.3, 0.1, ['#c98f4e', 0, 0.8], [-3.6, 1.9, z + 8.45], [0, 0, 0], 0.02); c.caja(3.2, 0.9, 0.6, A.rojo, [-3.6, 0.45, z + 8.2], [0, 0, 0], 0.03);
  for (const x of [-3.2, 0, 3.2]) c.caja(1.6, 0.06, 0.2, ['#ffffff', 0, 1], [x, 3.9, z + 3.5]).matiz(() => 2.4);
  // Techo de zinc con caída y alero
  c.lamina((u, v) => { const x = (v - 0.5) * 16; const q = z - 0.9 + u * 10; return [x, alto + 0.12 + 0.07 * (q - z) + 0.05 * Math.sin(x * 14), q]; }, 3, 150, ['#9aa5ab', 0.4, 0.5]);
  c.caja(15.4, 0.3, 0.3, VIGA, [0, alto + 0.02, z - 0.1], [0, 0, 0], 0.03);
  c.caja(9.6, 2.05, 0.12, VIGA, [0, 4.35, z - 0.08], [0, 0, 0], 0.03); // marco del aviso
  // Llantas, matas y canecas en la entrada
  for (let i = 0; i < 4; i++) c.aro(0.27, 0.105, A.caucho, [-4.1, 0.12 + i * 0.2, z - 0.75], 'y', 22);
  for (let i = 0; i < 3; i++) c.aro(0.27, 0.105, A.caucho, [-4.8, 0.12 + i * 0.2, z - 0.6], 'y', 22);
  c.torno([[0.24, 0], [0.29, 0.3], [0.29, 0.6], [0.27, 0.86], [0, 0.88]], ['#2f6b46', 0.3, 0.5], [6.3, 0, z - 0.6], 'y', 22);
  for (const x of [3.7, 4.5]) { c.torno([[0.16, 0], [0.24, 0.34], [0.26, 0.38]], ['#a4552f', 0, 0.8], [x, 0, z - 0.6], 'y', 16); for (let i = 0; i < 10; i++) c.capsula([x, 0.36, z - 0.6], [x + Math.sin(i * 2.4) * 0.34, 0.85 + (i % 3) * 0.1, z - 0.6 + Math.cos(i * 2.4) * 0.34], 0.03, [i % 2 ? '#3f7d4a' : '#54935a', 0, 0.9], 6); }
}
