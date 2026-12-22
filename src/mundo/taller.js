// El local: piso pulido, paredes, ventanas, cortina, cerchas y lámparas. Los muebles están en muebles.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Constructor, A } from '../nucleo/constructor.js';
import { mat } from '../nucleo/materiales.js';
import { LIMITES as L, LUGARES as P } from './medidas.js';
import { amoblar } from './muebles.js';

const PARED = ['#e9ece9', 0, 0.92]; const ZOCALO = ['#24589a', 0, 0.6]; const VIGA = ['#3b4650', 0.4, 0.5]; const TUBO = ['#3f79c4', 0.2, 0.4];
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Ventanas: [centro x, centro z, hacia dónde mira la pared]
const VENTANAS = [[L.x, -2.9, -Math.PI / 2], [L.x, 2.9, -Math.PI / 2], [-5, L.z, Math.PI], [5, L.z, Math.PI], [-L.x, -3.9, Math.PI / 2], [-L.x, 3.9, Math.PI / 2]];

export function crearTaller(escena, letreros) {
  const c = new Constructor(); const luz = new Constructor();
  piso(c); paredes(c, luz); techo(c, luz); cortina(c);
  amoblar(c, luz);
  const fijo = c.malla();
  fijo.matrixAutoUpdate = false; fijo.updateMatrix(); fijo.renderOrder = 1; // de último: casi siempre lo tapa el carro
  // luz: material sin sombras, siempre brilla (bombillos, ventanas y claraboyas)
  escena.add(fijo, luz.malla([0, 0, 0], mat.luz));

  const t = P.tableroHerramientas; const e = P.estante;
  escena.add(letreros.varios([
    ['taller', 5.2, 1.02, [-0.4, 3.45, -L.z + 0.03]],
    ['taller', 5.2, 1.02, [0, 3.2, L.z - 0.03], [0, Math.PI, 0]],
    ['aviso', 1.3, 0.62, [L.x - 0.03, 2.1, 0.9], [0, -Math.PI / 2, 0]],
    ['metodo', 1.15, 1.45, [2.6, 1.85, L.z - 0.045], [0, Math.PI, 0]],
    ['calendario', 0.62, 0.78, [-3.6, 1.75, L.z - 0.045], [0, Math.PI, 0]],
    ['piezas', 1.25, 0.29, [t.x, 2.6, -L.z + 0.03]],
    ['repuestos', 1.25, 0.29, [e.x, 2.6, -L.z + 0.03]],
    ['caneca', 0.74, 0.22, [L.x - 0.03, 1.6, P.caneca.z], [0, -Math.PI / 2, 0]],
    ['bidon', 0.74, 0.15, [L.x - 0.03, 1.05, P.bidon.z], [0, -Math.PI / 2, 0]],
  ]));

  // Sombras falsas: planos con degradado. Las fijas van juntas en una sola llamada de dibujo.
  const plano = (w, d, x, z) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, 0.008, z);
  const fijas = new THREE.Mesh(mergeGeometries([
    plano(P.mesa.ancho * 1.35, P.mesa.fondo * 1.7, P.mesa.x, P.mesa.z), plano(4.4, 1.5, t.x, -L.z + 0.45), plano(3.1, 1.2, e.x, e.z),
    plano(2.7, 1.3, -5.75, 4.98), plano(0.8, 0.8, -7.02, 5), plano(0.8, 0.8, -4.3, 5.02), // sala
    plano(1.1, 1.1, P.caneca.x, P.caneca.z), plano(0.85, 0.75, P.bidon.x, P.bidon.z), plano(1.0, 1.7, 7.0, -0.62), plano(1.2, 1.2, 6.75, -4.75), plano(1.0, 0.6, 6.02, -5.25), plano(1.2, 0.7, -6.9, -5.2),
    plano(1.0, 0.95, 0.1, -1.78), plano(1.0, 0.95, 0.1, 1.78), // bases del elevador
  ]), mat.sombra);
  fijas.renderOrder = 1; escena.add(fijas);
  const sombraCarro = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 2.9), mat.sombra);
  sombraCarro.rotation.x = -Math.PI / 2; sombraCarro.position.y = 0.008; sombraCarro.renderOrder = 1; escena.add(sombraCarro);
  return { sombraCarro };
}

// Concreto pulido con manchas suaves, sol de las ventanas y puesto de trabajo pintado.
function piso(c) {
  const sol = VENTANAS.map(([x, z, g]) => [x + Math.sin(g) * 2.3, z + Math.cos(g) * 2.3, Math.abs(Math.sin(g)) > 0.5]);
  const tono = (x, y, z) => {
    let k = 0.97 + 0.03 * Math.sin(x * 1.7 + Math.sin(z * 1.3) * 2) + 0.025 * Math.sin(z * 2.9 + x * 0.7) + 0.02 * Math.sin(x * 7.3 + z * 5.1);
    k *= 0.7 + 0.3 * suave(0, 0.9, Math.min(L.x - Math.abs(x), L.z - Math.abs(z))); // más oscuro contra la pared
    for (const [a, b, deLado] of sol) k += 0.24 * suave(deLado ? 1.0 : 1.35, 0.3, Math.abs(x - a)) * suave(deLado ? 1.35 : 1.0, 0.3, Math.abs(z - b));
    return k;
  };
  c.lamina((u, v) => [(u * 2 - 1) * L.x, 0, (1 - v * 2) * L.z], 56, 42, ['#8b9498', 0.05, 0.5]).matiz(tono);
  c.lamina((u, v) => [(u * 2 - 1) * 2.8, 0.002, (1 - v * 2) * 2.15], 22, 16, ['#66737d', 0.08, 0.42]).matiz(tono);
  for (const x of [-5, 5]) c.caja(0.012, 0.002, L.z * 2, ['#6d767b', 0, 0.9], [x, 0.001, 0]); // juntas
  for (const z of [-3.4, 3.4]) c.caja(L.x * 2, 0.002, 0.012, ['#6d767b', 0, 0.9], [0, 0.001, z]);
  // Línea amarilla del puesto, con esquinas redondas
  const X = 2.8; const Z = 2.15; const R = 0.4;
  const borde = (s, k) => { const w = s * 4; const i = Math.floor(w) % 4; const f = w - Math.floor(w); const [sx, sz] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][i]; const a = (i + Math.min(1, f / 0.35)) * (Math.PI / 2); const p = [sx * (X - R) + Math.cos(a) * (R + k), sz * (Z - R) + Math.sin(a) * (R + k)]; if (f <= 0.35) return p; const t = (f - 0.35) / 0.65; const [nx, nz] = [[-1, 1], [-1, -1], [1, -1], [1, 1]][i]; const b = (i + 1) * (Math.PI / 2); const q = [nx * (X - R) + Math.cos(b) * (R + k), nz * (Z - R) + Math.sin(b) * (R + k)]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
  c.lamina((u, v) => { const [x, z] = borde(u, (v - 0.5) * 0.08); return [x, 0.004, z]; }, 80, 1, ['#f2ae1c', 0, 0.5]);
  // Desagüe redondo con rejilla
  c.aro(0.17, 0.012, A.acero, [4.9, 0.006, -1.2], 'y', 28).cil(0.165, 0.165, 0.004, ['#1b2024', 0.2, 0.7], [4.9, 0.003, -1.2], 'y', 24);
  for (let i = -3; i <= 3; i++) c.caja(Math.sqrt(0.027 - (i * 0.045) ** 2) * 2, 0.006, 0.014, A.hierro, [4.9, 0.007, -1.2 + i * 0.045]);
}

function paredes(c, luz) {
  const muro = (w, x, z, giro) => {
    const s = Math.sin(giro); const k = Math.cos(giro);
    const en = (d, y, lejos) => [x + s * lejos + k * d, y, z + k * lejos - s * d];
    c.lamina((u, v) => en((u - 0.5) * w, v * L.alto, 0), 24, 8, PARED).matiz((a, y) => 0.86 + 0.14 * suave(L.alto, L.alto - 1.3, y) * suave(1.2, 1.7, y));
    c.lamina((u, v) => en((u - 0.5) * w, v * 1.25, 0.012), 24, 3, ZOCALO).matiz((a, y) => 0.8 + 0.2 * suave(0, 0.5, y));
    c.caja(w, 0.055, 0.03, A.amarillo, en(0, 1.27, 0.015), [0, giro, 0], 0.012);
    c.caja(w, 0.12, 0.04, ['#2b333a', 0, 0.7], en(0, 0.06, 0.02), [0, giro, 0], 0.015); // guardaescoba
  };
  muro(L.x * 2, 0, -L.z, 0); muro(L.x * 2, 0, L.z, Math.PI);
  muro(L.z * 2, L.x, 0, -Math.PI / 2); muro(L.z * 2, -L.x, 0, Math.PI / 2);
  // Columnas redondeadas en las esquinas y bajo las cerchas
  for (const x of [-L.x + 0.05, -4.6, 4.6, L.x - 0.05]) for (const z of [-1, 1]) c.caja(0.24, L.alto, 0.2, ['#d5dad8', 0, 0.8], [x, L.alto / 2, z * (L.z - 0.02)], [0, 0, 0], 0.06);
  // Ventanas altas: marco, paño de cielo con montaña y repisa
  for (const [x, z, giro] of VENTANAS) {
    const s = Math.sin(giro); const k = Math.cos(giro); const en = (d, y, l) => [x + s * l + k * d, y, z + k * l - s * d];
    luz.lamina((u, v) => en((u - 0.5) * 2.1, 2.72 + v * 1.0, 0.02), 20, 14, ['#ffffff', 0, 1]).pintar((a, y, b) => { const d = (a - x) * k - (b - z) * s; const loma = 2.98 + 0.1 * Math.sin(d * 3 + x) + 0.05 * Math.sin(d * 7); return y < loma - 0.05 ? '#7fae86' : y < loma + 0.06 ? '#a5c9b8' : y < 3.35 ? '#dcecf4' : '#a9d2f0'; });
    for (const d of [-1.09, 0, 1.09]) c.caja(0.07, 1.12, 0.07, VIGA, en(d, 3.22, 0.04), [0, giro, 0], 0.02);
    for (const y of [2.69, 3.75]) c.caja(2.26, 0.07, 0.08, VIGA, en(0, y, 0.04), [0, giro, 0], 0.02);
    c.caja(2.36, 0.05, 0.18, ['#d5dad8', 0, 0.8], en(0, 2.63, 0.09), [0, giro, 0], 0.02);
  }
  // Puerta de la oficina, con ventanilla y chapa
  const q = -L.x; const z = 3.35;
  c.caja(0.1, 2.16, 1.02, ['#d5dad8', 0, 0.8], [q + 0.03, 1.08, z], [0, 0, 0], 0.02); c.caja(0.1, 2.06, 0.9, ['#47637d', 0.1, 0.55], [q + 0.05, 1.03, z], [0, 0, 0], 0.02);
  luz.caja(0.006, 0.62, 0.5, ['#f3e6bd', 0, 1], [q + 0.103, 1.58, z]); c.caja(0.03, 0.7, 0.58, VIGA, [q + 0.085, 1.58, z], [0, 0, 0], 0.012);
  c.capsula([q + 0.15, 1.02, z - 0.36], [q + 0.15, 1.02, z - 0.25], 0.013, A.acero).cil(0.024, 0.024, 0.05, A.acero, [q + 0.12, 1.02, z - 0.36], 'x', 14);
  // Tubería de aire comprimido con bajantes, y tablero eléctrico con su ducto
  c.tubo([[-7.1, 2.45, -L.z + 0.1], [-4.7, 2.45, -L.z + 0.14], [-4.2, 2.95, -L.z + 0.1], [4.0, 2.95, -L.z + 0.1], [6.9, 2.95, -L.z + 0.1]], 0.022, TUBO, 60);
  c.tubo([[L.x - 0.1, 2.45, -5.3], [L.x - 0.1, 2.45, -1.4], [L.x - 0.1, 2.3, -0.62], [L.x - 0.1, 1.0, -0.6]], 0.022, TUBO, 40);
  for (const x of [-0.75, 4.25]) { c.capsula([x, 2.95, -L.z + 0.1], [x, 1.55, -L.z + 0.1], 0.016, TUBO); c.cil(0.03, 0.03, 0.09, A.laton, [x, 1.53, -L.z + 0.1], 'y', 12).cil(0.018, 0.018, 0.06, A.acero, [x, 1.46, -L.z + 0.1], 'y', 10); }
  // Manguera de aire enrollada
  for (let i = 0; i < 4; i++) c.aro(0.17 + (i % 2) * 0.016, 0.013, ['#d8602a', 0, 0.5], [4.25, 1.2, -L.z + 0.09 + i * 0.022], 'z', 32);
  c.cil(0.05, 0.05, 0.14, VIGA, [4.25, 1.3, -L.z + 0.09], 'z', 16);
  c.caja(0.5, 0.7, 0.14, ['#aeb6ba', 0.3, 0.5], [-5.35, 1.75, -L.z + 0.08], [0, 0, 0], 0.025).caja(0.42, 0.6, 0.03, ['#bfc6c9', 0.3, 0.45], [-5.35, 1.75, -L.z + 0.155], [0, 0, 0], 0.012).cil(0.018, 0.018, 0.03, A.negro, [-5.19, 1.75, -L.z + 0.18], 'z', 12);
  c.capsula([-5.35, 2.1, -L.z + 0.07], [-5.35, 4.5, -L.z + 0.07], 0.02, ['#aeb6ba', 0.4, 0.5]);
  // Reloj de pared con la hora de verdad
  const [rx, ry, rz] = [5.45, 2.3, -L.z + 0.04]; const ahora = new Date(); const hora = ((ahora.getHours() % 12) + ahora.getMinutes() / 60) / 12; const min = ahora.getMinutes() / 60;
  c.torno([[0, 0.02], [0.2, 0.02], [0.225, 0.045], [0.24, 0.03], [0.24, -0.03]], ['#22313f', 0.2, 0.4], [rx, ry, rz], 'z', 36).cil(0.205, 0.205, 0.01, ['#fbfcfa', 0, 0.5], [rx, ry, rz + 0.022], 'z', 36);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const r0 = i % 3 ? 0.18 : 0.165; c.barra([rx + Math.sin(a) * r0, ry + Math.cos(a) * r0, rz + 0.03], [rx + Math.sin(a) * 0.195, ry + Math.cos(a) * 0.195, rz + 0.03], 0.009, 0.004, A.negro); }
  for (const [f, l, g] of [[hora, 0.105, 0.016], [min, 0.16, 0.01]]) { const a = f * Math.PI * 2; c.barra([rx - Math.sin(a) * 0.02, ry - Math.cos(a) * 0.02, rz + 0.036], [rx + Math.sin(a) * l, ry + Math.cos(a) * l, rz + 0.036], g, 0.004, A.negro); }
  c.esfera(0.013, A.rojo, [rx, ry, rz + 0.04], [1, 1, 0.6], 12);
}

function techo(c, luz) {
  const y = L.alto;
  // Teja ondulada con dos claraboyas
  c.lamina((u, v) => { const x = (u * 2 - 1) * L.x; return [x, y + 0.03 * Math.sin(x * 21), (v * 2 - 1) * L.z]; }, 200, 1, ['#c2c9ca', 0.1, 0.8]);
  for (const x of [-3.05, 3.05]) luz.lamina((u, v) => [x + (u - 0.5) * 1.1, y - 0.045, (v - 0.5) * 7], 4, 6, ['#eef6fb', 0, 1]).pintar((a, b, q) => (Math.abs(q) > 3.2 ? '#cfe0ea' : '#eef6fb'));
  // Cerchas de tubo en zigzag
  for (const x of [-4.6, -1.55, 1.55, 4.6]) {
    c.caja(0.09, 0.07, L.z * 2, VIGA, [x, y - 0.09, 0], [0, 0, 0], 0.02); c.capsula([x, y - 0.38, -L.z], [x, y - 0.38, L.z], 0.032, VIGA);
    for (let i = 0; i < 14; i++) { const z = -L.z + (i / 14) * L.z * 2; const d = (L.z * 2) / 14; c.capsula([x, i % 2 ? y - 0.38 : y - 0.12, z], [x, i % 2 ? y - 0.12 : y - 0.38, z + d], 0.017, VIGA, 6); }
  }
  // Lámparas de campana
  for (const x of [-3.1, 0, 3.1]) for (const z of [-2.7, 2.7]) {
    c.capsula([x, y, z], [x, y - 0.62, z], 0.008, A.negro, 6);
    c.torno([[0.0, 0.2], [0.05, 0.2], [0.06, 0.13], [0.11, 0.1], [0.2, 0.03], [0.245, -0.03], [0.25, -0.05], [0.235, -0.045], [0.19, 0.02], [0.1, 0.085], [0, 0.1]], ['#1f4e8c', 0.3, 0.35], [x, y - 0.8, z], 'y', 26);
    luz.esfera(0.085, ['#fff7df', 0, 1], [x, y - 0.8, z], [1, 0.8, 1], 14);
  }
}

// Cortina metálica de la entrada, con su tambor, guías y bolardos
function cortina(c) {
  const x = -L.x;
  c.lamina((u, v) => [x + 0.055 + 0.022 * Math.abs(Math.sin(v * Math.PI * 21)), 0.02 + v * 3.36, 1.95 - u * 3.9], 1, 126, ['#8e9aa2', 0.65, 0.42]).matiz((a, y) => 0.8 + 0.2 * suave(0, 0.8, y));
  c.caja(0.08, 0.1, 3.9, VIGA, [x + 0.07, 0.07, 0], [0, 0, 0], 0.02); c.capsula([x + 0.13, 0.75, -0.25], [x + 0.13, 0.75, 0.25], 0.015, A.acero);
  c.cil(0.2, 0.2, 4.1, ['#8e9aa2', 0.6, 0.45], [x + 0.2, 3.55, 0], 'z', 22);
  for (const s of [-1, 1]) {
    c.caja(0.16, 3.46, 0.14, A.amarillo, [x + 0.07, 1.73, s * 2.02], [0, 0, 0], 0.03); c.torno([[0, -0.03], [0.27, -0.03], [0.28, 0], [0.27, 0.03], [0, 0.03]], VIGA, [x + 0.2, 3.55, s * 2.08], 'z', 24);
    c.capsula([x + 0.36, 0, s * 2.32], [x + 0.36, 0.78, s * 2.32], 0.065, A.amarillo, 14).cil(0.068, 0.068, 0.1, A.negro, [x + 0.36, 0.45, s * 2.32], 'y', 16).cil(0.068, 0.068, 0.1, A.negro, [x + 0.36, 0.68, s * 2.32], 'y', 16);
  }
}
