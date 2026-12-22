// Forma de cada herramienta y de los repuestos sueltos. El eje largo va en Y y el origen queda en el centro.
import * as THREE from 'three';
import { A } from '../nucleo/constructor.js';
import { galon } from './muebles.js';

const CROMO = ['#dde2e5', 1, 0.16]; const MANGO = ['#c62d1c', 0.05, 0.38]; const GOMA = ['#1f252b', 0, 0.62]; const HUECO = ['#14181b', 0.4, 0.7]; const CARTON = ['#c4935a', 0, 0.9];

// Mango torneado con moleteado: anillos muy juntos que se ven como agarre
const agarre = (c, y0, y1, r, a = GOMA) => {
  const p = [[0, y0], [r * 0.75, y0 + 0.001], [r, y0 + 0.006]]; const n = Math.round((y1 - y0 - 0.016) / 0.006);
  for (let i = 0; i < n; i++) { const y = y0 + 0.009 + i * 0.006; p.push([r, y], [r * 0.93, y + 0.003]); }
  p.push([r, y1 - 0.006], [r * 0.7, y1 - 0.001], [0, y1]);
  return c.torno(p, a, [0, 0, 0], 'y', 20);
};
// Boca de copa: tubo corto con hueco hexagonal
const boca = (c, r, largo, p, eje, a = CROMO) => c.torno([[0, 0], [r * 0.8, 0], [r, largo * 0.2], [r, largo * 0.94], [r * 0.92, largo], [r * 0.7, largo], [r * 0.7, largo * 0.55], [0, largo * 0.55]], a, p, eje, 24).cil(r * 0.69, r * 0.69, 0.002, HUECO, [p[0] + (eje === 'x' ? largo * 0.56 : 0), p[1] + (eje === 'y' ? largo * 0.56 : 0), p[2] + (eje === 'z' ? largo * 0.56 : 0)], eje, 6);
const cabezaTrinquete = (c, y, r) => c.torno([[0, -0.013], [r * 0.82, -0.013], [r, -0.007], [r, 0.007], [r * 0.82, 0.013], [0, 0.013]], CROMO, [0, y, 0], 'z', 26).cil(r * 0.6, r * 0.6, 0.004, GOMA, [0, y, -0.014], 'z', 20).capsula([0, y, -0.017], [r * 0.55, y + r * 0.4, -0.017], 0.0035, CROMO, 8);
const placa = (c, puntos, grueso, a, p = [0, 0, 0], r = [0, 0, 0], hueco) => {
  const f = new THREE.Shape(puntos.map((v) => new THREE.Vector2(...v))); if (hueco) f.holes.push(new THREE.Path(hueco.map((v) => new THREE.Vector2(...v))));
  const b = Math.min(0.0015, grueso * 0.3);
  return c.agregar(new THREE.ExtrudeGeometry(f, { depth: grueso - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, b - grueso / 2), a, p, r);
};
const arco = (cx, cy, r, a0, a1, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const w = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(w) * r, cy + Math.sin(w) * r]; });

export const HERRAMIENTAS = {
  ratchet(c) {
    agarre(c, -0.118, -0.028, 0.0158).cil(0.0163, 0.0163, 0.005, MANGO, [0, -0.026, 0], 'y', 20).torno([[0, -0.024], [0.012, -0.024], [0.0078, -0.008], [0.0078, 0.09]], CROMO, [0, 0, 0], 'y', 16);
    return boca(cabezaTrinquete(c, 0.113, 0.0285), 0.0185, 0.042, [0, 0.113, 0.013], 'z');
  },
  'copa-larga': (c) => boca(c.cil(0.0078, 0.0078, 0.07, CROMO, [0, -0.048, 0], 'y', 16).capsula([-0.082, -0.08, 0], [0.082, -0.08, 0], 0.0072, CROMO, 14).esfera(0.0105, CROMO, [-0.086, -0.08, 0], undefined, 14).esfera(0.0105, CROMO, [0.086, -0.08, 0], undefined, 14).cil(0.0135, 0.0135, 0.026, CROMO, [0, -0.08, 0], 'y', 18), 0.0215, 0.112, [0, -0.022, 0], 'y'),
  'llave-mixta'(c) {
    c.caja(0.0155, 0.2, 0.0066, CROMO, [0, 0, 0], [0, 0, 0], 0.003).caja(0.0085, 0.14, 0.0074, ['#9ea7ad', 0.9, 0.45], [0, 0, 0], [0, 0, 0], 0.003);
    c.torno([[0.0125, -0.0055], [0.0205, -0.0055], [0.0235, -0.002], [0.0235, 0.002], [0.0205, 0.0055], [0.0125, 0.0055], [0.0125, -0.0055]], CROMO, [0, 0.114, 0], 'z', 28);
    const g = -Math.PI / 2 - 0.26; const w = 0.45; // boca abierta, un poco inclinada
    const borde = [...arco(0, -0.116, 0.0245, g + w, g + Math.PI * 2 - w, 22)]; const u = [Math.cos(g), Math.sin(g)];
    const h1 = borde[borde.length - 1]; const h2 = borde[0]; borde.push([h1[0] - u[0] * 0.024, h1[1] - u[1] * 0.024], [h2[0] - u[0] * 0.024, h2[1] - u[1] * 0.024]);
    return placa(c, borde, 0.0085, CROMO);
  },
  torquimetro(c) {
    agarre(c, -0.19, -0.075, 0.0175, ['#1f4e8c', 0.1, 0.45]).cil(0.018, 0.018, 0.006, A.amarillo, [0, -0.071, 0], 'y', 22).cil(0.0135, 0.0135, 0.07, CROMO, [0, -0.034, 0], 'y', 20).caja(0.012, 0.048, 0.004, ['#f3f5f3', 0, 0.4], [0, -0.034, 0.0125], [0, 0, 0], 0.0015);
    for (let i = 0; i < 6; i++) c.caja(i % 2 ? 0.004 : 0.007, 0.0012, 0.001, A.negro, [0.0015, -0.053 + i * 0.0076, 0.0148]);
    c.torno([[0.0135, 0], [0.0088, 0.01], [0.0088, 0.2]], CROMO, [0, 0, 0], 'y', 18);
    return cabezaTrinquete(c, 0.223, 0.026).cil(0.0065, 0.0065, 0.018, CROMO, [0, 0.223, 0.02], 'z', 4);
  },
  espatula(c) {
    placa(c, [[-0.009, 0.012], [0.009, 0.012], [0.011, 0.045], [0.029, 0.088], [0.03, 0.135], [-0.03, 0.135], [-0.029, 0.088], [-0.011, 0.045]], 0.0026, ['#a9b2b8', 0.9, 0.42]);
    c.lamina((u, v) => { const w = u * Math.PI * 2; const y = -0.105 + v * 0.125; const r = 0.0135 * (1 - 0.35 * Math.sin(v * Math.PI) * (v > 0.5 ? 1 : 0.3)) * Math.min(1, Math.sqrt(Math.max(0, Math.min(v, 1 - v) * 14))); return [Math.sin(w) * r * 1.25, y, Math.cos(w) * r * 0.85]; }, 20, 18, MANGO);
    return c.cil(0.0125, 0.0125, 0.012, CROMO, [0, 0.016, 0], 'y', 18).cil(0.004, 0.004, 0.026, HUECO, [0, -0.09, 0], 'z', 12);
  },
  extractor(c) { // gancho para sacar retenes
    c.capsula([-0.055, -0.092, 0], [0.055, -0.092, 0], 0.0125, GOMA, 16).cil(0.0145, 0.0145, 0.03, GOMA, [0, -0.086, 0], 'y', 18).cil(0.0068, 0.0068, 0.16, CROMO, [0, 0.0, 0], 'y', 16);
    c.ducto([[0, 0.075, 0], [0.002, 0.1, 0], [0.018, 0.122, 0], [0.042, 0.126, 0], [0.054, 0.11, 0]], (u) => 0.0078 * (1 - u * 0.62), CROMO, 24, 12);
    return c.ducto([[0, 0.078, 0], [-0.004, 0.098, 0], [-0.016, 0.112, 0], [-0.032, 0.11, 0], [-0.038, 0.1, 0]], (u) => 0.007 * (1 - u * 0.62), CROMO, 20, 12);
  },
  instalador: (c) => c.torno([[0, 0.052], [0.03, 0.052], [0.034, 0.06], [0.06, 0.063], [0.061, 0.08], [0.056, 0.084], [0.05, 0.084], [0.05, 0.09], [0.02, 0.092], [0, 0.092]], A.aluminio, [0, 0, 0], 'y', 32).torno([[0.0, 0.055], [0.0125, 0.055], [0.0125, -0.075], [0.018, -0.082], [0.022, -0.1], [0.022, -0.116], [0.017, -0.123], [0, -0.123]], CROMO, [0, 0, 0], 'y', 22),
  centrador: (c) => agarre(c, -0.11, -0.022, 0.0215, A.plastico).torno([[0.021, -0.022], [0.0145, -0.012], [0.0145, 0.028]], A.blanco, [0, 0, 0], 'y', 22).torno([[0.0145, 0.028], [0.0118, 0.033], [0.0118, 0.075], [0.0085, 0.08], [0.0085, 0.112], [0.005, 0.121], [0, 0.122]], ['#e4e8ea', 0, 0.4], [0, 0, 0], 'y', 20),
  linterna(c) {
    agarre(c, -0.086, 0.034, 0.0175, ['#23292f', 0.6, 0.4]);
    c.torno([[0.0165, 0.03], [0.019, 0.044], [0.0285, 0.058], [0.03, 0.064], [0.03, 0.078], [0.028, 0.082], [0.025, 0.082], [0.025, 0.074], [0.008, 0.062], [0, 0.062]], ['#23292f', 0.6, 0.38], [0, 0, 0], 'y', 28).torno([[0.0245, 0.075], [0.01, 0.0635]], CROMO, [0, 0, 0], 'y', 24).cil(0.025, 0.025, 0.002, ['#fff6cf', 0, 0.08], [0, 0.078, 0], 'y', 24);
    return c.cil(0.018, 0.018, 0.005, A.amarillo, [0, 0.037, 0], 'y', 22).torno([[0, 0.006], [0.006, 0.005], [0.0075, 0]], MANGO, [0, 0.018, 0.017], 'z', 14).tubo([[0.012, -0.085, 0], [0.026, -0.1, 0], [0.018, -0.128, 0.004], [-0.004, -0.124, 0], [-0.008, -0.088, 0]], 0.0022, A.negro, 20);
  },
  embudo: (c) => c.torno([[0.0095, -0.075], [0.0105, -0.075], [0.0155, 0.002], [0.074, 0.075], [0.0745, 0.095], [0.079, 0.097], [0.079, 0.1], [0.0725, 0.1], [0.072, 0.077], [0.0125, 0.004], [0.0095, -0.075]], A.amarillo, [0, 0, 0], 'y', 34).tubo([[0.075, 0.09, 0], [0.105, 0.092, 0], [0.105, 0.064, 0], [0.062, 0.058, 0]], 0.0045, A.amarillo, 16),
  trapo(c) { // dos trapos doblados
    const doblado = (w, d, a, x, y, giro, capas) => {
      const s = Math.sin(giro); const k = Math.cos(giro);
      c.lamina((u, v) => { // la tela va y vuelve en zigzag
        const t = v * capas; const i = Math.min(capas - 1, Math.floor(t)); const f = t - i; const ida = i % 2 ? 1 - f : f; const cerca = Math.min(ida, 1 - ida);
        const px = (ida - 0.5) * w; const pz = (u - 0.5) * d * (1 - i * 0.015); const alto = y + i * 0.0065 + 0.0025 * Math.sin(px * 60 + i * 2 + pz * 22) * Math.min(1, cerca * 6) + (cerca < 0.06 ? 0 : 0.0012);
        return [x + px * k + pz * s, alto + (f > 0.94 ? (f - 0.94) * 0.055 : 0), pz * k - px * s];
      }, 14, capas * 16, a);
    };
    doblado(0.165, 0.13, ['#dfe4e6', 0, 0.95], 0, -0.006, 0.2, 3); doblado(0.12, 0.1, ['#c4301f', 0, 0.95], 0.012, 0.0155, -0.28, 3);
    return c;
  },
  desengrasante(c) {
    c.torno([[0, -0.084], [0.03, -0.084], [0.034, -0.082], [0.0345, -0.078], [0.0335, -0.074], [0.0335, 0.07], [0.035, 0.074], [0.034, 0.079], [0.024, 0.093], [0.0135, 0.098], [0.0135, 0.104], [0, 0.104]], ['#c9ced1', 0.9, 0.25], [0, 0, 0], 'y', 30);
    c.cil(0.034, 0.034, 0.14, ['#2e9e58', 0.3, 0.3], [0, -0.002, 0], 'y', 30).cil(0.0343, 0.0343, 0.055, A.blanco, [0, 0.0, 0], 'y', 30).cil(0.0345, 0.0345, 0.01, A.amarillo, [0, -0.03, 0], 'y', 30);
    return c.torno([[0.0105, 0], [0.0105, 0.016], [0.008, 0.022], [0, 0.022]], A.blanco, [0, 0.103, 0], 'y', 18).cil(0.0024, 0.0024, 0.075, MANGO, [0, 0.118, 0.042], 'z', 10);
  },
  epp(c) { // gafas y guantes
    c.lamina((u, v) => { const w = (u - 0.5) * 2.2; const n = Math.exp(-((w / 0.16) ** 2)) * (1 - v); return [Math.sin(w) * 0.078, 0.006 + (v * 0.95 + n * 0.4) * 0.052, Math.cos(w) * 0.062 - 0.03]; }, 26, 5, ['#9fd6ec', 0.3, 0.08]);
    c.tubo([[-0.073, 0.058, -0.004], [-0.045, 0.06, 0.022], [0, 0.061, 0.034], [0.045, 0.06, 0.022], [0.073, 0.058, -0.004]], 0.0048, A.amarillo, 26);
    for (const s of [-1, 1]) c.capsula([s * 0.073, 0.05, -0.004], [s * 0.068, 0.036, -0.105], 0.0042, A.amarillo, 10);
    const guante = (x, y, z, g, a) => { const s = Math.sin(g); const k = Math.cos(g); const en = (px, pz) => [x + px * k + pz * s, y, z + pz * k - px * s]; c.capsula(en(0, -0.012), en(0, 0.022), 0.0265, a, 14); c.partes[c.partes.length - 1].translate(0, -y, 0).scale(1, 0.42, 1).translate(0, y, 0); [-0.0195, -0.0065, 0.0065, 0.0195].forEach((q, i) => c.capsula(en(q, 0.035), en(q * 1.25, 0.078 + (i === 1 || i === 2 ? 0.009 : 0)), 0.0068, a, 10)); c.capsula(en(-0.024, 0.0), en(-0.05, 0.03), 0.0075, a, 10); c.capsula(en(-0.02, -0.05), en(0.02, -0.05), 0.0115, ['#2b6fb0', 0, 0.8], 10); };
    guante(0.145, 0.008, 0.0, 0.3, ['#20262c', 0, 0.55]); guante(0.185, 0.026, -0.005, -0.12, ['#262d34', 0, 0.55]);
    return c;
  },
  multimetro(c) {
    c.caja(0.092, 0.158, 0.034, A.amarillo, [0, 0, 0], [0, 0, 0], 0.014).caja(0.074, 0.136, 0.006, ['#2c3339', 0.05, 0.5], [0, 0, 0.0165], [0, 0, 0], 0.0028).caja(0.06, 0.036, 0.004, ['#b9ccb2', 0, 0.25], [0, 0.042, 0.0195], [0, 0, 0], 0.0018);
    for (const [x, w] of [[-0.017, 0.008], [-0.003, 0.008], [0.011, 0.008]]) c.caja(w, 0.017, 0.001, ['#1d2620', 0, 0.6], [x, 0.042, 0.0218]);
    c.torno([[0, 0.011], [0.017, 0.011], [0.0205, 0.007], [0.022, 0]], GOMA, [0, -0.013, 0.0185], 'z', 26).capsula([0, -0.013, 0.03], [0.008, 0.0, 0.03], 0.0022, A.blanco, 8);
    for (let i = 0; i < 9; i++) { const w = -0.4 + i * 0.5; c.esfera(0.0018, i % 3 ? A.blanco : A.rojo, [Math.cos(w) * 0.028, -0.013 + Math.sin(w) * 0.028, 0.02], undefined, 6); }
    for (const [x, a] of [[-0.022, A.negro], [0, A.negro], [0.022, A.rojo]]) c.torno([[0.0065, 0], [0.0065, 0.004], [0.003, 0.004], [0.003, 0]], a, [x, -0.056, 0.019], 'z', 14);
    for (const [s, a] of [[-1, A.negro], [1, A.rojo]]) c.tubo([[s * 0.012, -0.056, 0.022], [s * 0.02, -0.088, 0.03], [s * 0.052, -0.118, 0.022], [s * 0.082, -0.07, 0.016], [s * 0.078, 0.0, 0.016]], 0.0034, a, 24).torno([[0.0035, 0], [0.0065, 0.006], [0.0065, 0.05], [0.008, 0.052], [0.004, 0.058], [0.001, 0.082], [0, 0.083]], a, [s * 0.078, 0, 0.016], 'y', 14);
    return c;
  },
  galga(c) { // abanico de láminas
    for (let i = 0; i < 7; i++) { const g = -(i - 3) * 0.24; placa(c, [[-0.0065, 0], [0.0065, 0], [0.0065, 0.112], ...arco(0, 0.112, 0.0065, 0, Math.PI, 8), [-0.0065, 0.112]], 0.0014, i % 2 ? CROMO : ['#b9c0c5', 0.95, 0.28], [0, -0.03, (i - 3) * 0.0022], [0, 0, g]); }
    const tapa = [...arco(0, -0.1, 0.0125, Math.PI, Math.PI * 2, 12), ...arco(0, -0.028, 0.0125, 0, Math.PI, 12)];
    for (const s of [-1, 1]) placa(c, tapa, 0.0028, ['#2b3238', 0.6, 0.4], [0, 0, s * 0.0102]);
    return c.torno([[0, 0.015], [0.005, 0.0148], [0.0075, 0.012], [0.0075, -0.012], [0.005, -0.0148], [0, -0.015]], A.laton, [0, -0.03, 0], 'z', 16);
  },
  alicate(c) {
    for (const s of [-1, 1]) {
      c.ducto([[s * 0.03, -0.125, 0], [s * 0.035, -0.085, 0], [s * 0.026, -0.035, 0], [s * 0.01, 0.005, 0]], (u) => 0.0088 - u * 0.002 - (u < 0.05 ? (0.05 - u) * 0.12 : 0), MANGO, 24, 14).esfera(0.0083, MANGO, [s * 0.03, -0.125, 0], undefined, 12);
      placa(c, [[s * 0.012, -0.002], [s * 0.0145, 0.03], [s * 0.012, 0.06], [s * 0.006, 0.1], [s * 0.0008, 0.104], [s * 0.0008, 0.04], [-s * 0.012, 0.026], [-s * 0.004, 0.0]], 0.0125, ['#8d979e', 0.9, 0.35]);
      for (let i = 0; i < 5; i++) c.caja(0.004, 0.0016, 0.0128, HUECO, [s * 0.0025, 0.066 + i * 0.007, 0]);
    }
    return c.torno([[0, 0.0105], [0.007, 0.0095], [0.0085, 0.006], [0.0085, -0.006], [0.007, -0.0095], [0, -0.0105]], CROMO, [0, 0.026, 0], 'z', 18);
  },
  destornillador(c) {
    c.lamina((u, v) => { // mango acanalado de seis gajos
      const w = u * Math.PI * 2; const y = -0.108 + v * 0.098; const punta = Math.min(1, Math.sqrt(Math.max(0, v * 12))) * Math.min(1, Math.sqrt(Math.max(0, (1 - v) * 9)) * 0.55 + 0.45); const r = (0.0165 + 0.0016 * Math.cos(w * 6) * Math.min(1, (1 - v) * 4)) * punta * (1 - 0.12 * Math.sin(v * Math.PI)); return [Math.sin(w) * r, y, Math.cos(w) * r];
    }, 48, 22, MANGO);
    c.torno([[0, -0.012], [0.0098, -0.012], [0.0098, -0.004], [0.006, 0.0]], GOMA, [0, 0, 0], 'y', 18).cil(0.0045, 0.0045, 0.125, CROMO, [0, 0.055, 0], 'y', 16);
    return placa(c, [[-0.0045, 0], [0.0045, 0], [0.0065, 0.012], [0.006, 0.02], [-0.006, 0.02], [-0.0065, 0.012]], 0.0022, CROMO, [0, 0.115, 0]);
  },
  'llave-filtro'(c) { // de fleje, para filtros de aceite
    c.lamina((u, v) => { const w = -Math.PI / 2 + 0.16 + u * (Math.PI * 2 - 0.32); return [Math.cos(w) * 0.052, 0.075 + Math.sin(w) * 0.052, (v - 0.5) * 0.024]; }, 40, 2, CROMO); c.lamina((u, v) => { const w = -Math.PI / 2 + 0.16 + u * (Math.PI * 2 - 0.32); return [Math.cos(w) * 0.0505, 0.075 + Math.sin(w) * 0.0505, (v - 0.5) * 0.024]; }, 40, 2, HUECO);
    c.caja(0.03, 0.022, 0.026, ['#8d979e', 0.9, 0.35], [0, 0.017, 0], [0, 0, 0], 0.005).cil(0.0045, 0.0045, 0.034, CROMO, [0, 0.02, 0], 'z', 14);
    agarre(c, -0.13, -0.035, 0.0125, MANGO); return c.cil(0.0068, 0.0068, 0.05, CROMO, [0, -0.013, 0], 'y', 14);
  },
  cepillo(c) { // de alambre
    c.lamina((u, v) => { const w = u * Math.PI * 2; const y = -0.115 + v * 0.215; const an = 0.0135 * Math.min(1, Math.sqrt(Math.max(0, Math.min(v, 1 - v) * 16))) * (1 - 0.3 * Math.exp(-(((v - 0.48) / 0.12) ** 2))); return [Math.sin(w) * an, y, Math.cos(w) * an * 0.62 + 0.012 * Math.sin(v * 3)]; }, 18, 22, ['#b98146', 0, 0.55]);
    for (let i = 0; i < 9; i++) for (let j = -1; j <= 1; j++) c.barra([j * 0.0068, 0.03 + i * 0.0078, 0.014], [j * 0.0082, 0.031 + i * 0.0082, 0.036], 0.0034, 0.0034, i % 2 ? A.laton : ['#a8853a', 0.8, 0.5]);
    return c;
  },
  cruceta(c) {
    c.capsula([-0.14, 0, 0], [0.14, 0, 0], 0.0082, CROMO, 16).capsula([0, -0.14, 0], [0, 0.14, 0], 0.0082, CROMO, 16).torno([[0, -0.0135], [0.0125, -0.0135], [0.0165, -0.008], [0.0165, 0.008], [0.0125, 0.0135], [0, 0.0135]], CROMO, [0, 0, 0], 'z', 22);
    const copa = (p, r) => c.agregar(new THREE.LatheGeometry([[0, -0.006], [0.009, -0.006], [0.0185, 0.006], [0.0185, 0.032], [0.0165, 0.034], [0.0125, 0.034], [0.0125, 0.016], [0, 0.016]].map((v) => new THREE.Vector2(...v)), 24), CROMO, p, r).agregar(new THREE.CylinderGeometry(0.0125, 0.0125, 0.002, 6).translate(0, 0.0165, 0), HUECO, p, r);
    copa([0.135, 0, 0], [0, 0, -Math.PI / 2]); copa([-0.135, 0, 0], [0, 0, Math.PI / 2]); copa([0, 0.135, 0], [0, 0, 0]); copa([0, -0.135, 0], [Math.PI, 0, 0]);
    return c;
  },
  cables(c) { // de iniciar, enrollados, con sus pinzas
    for (const [r, z, a] of [[0.075, 0, A.rojo], [0.066, 0.016, A.negro]]) {
      c.lamina((u, v) => { const w = u * Math.PI * 2 * 2.7; const g = v * Math.PI * 2; const R = r + Math.sin(w * 0.37) * 0.004; const k = R + Math.cos(g) * 0.0068; return [Math.cos(w) * k, Math.sin(w) * k, z + Math.sin(g) * 0.0068 + (u - 0.5) * 0.03]; }, 110, 10, a);
    }
    for (const [x, z, g, a] of [[-0.078, -0.012, 0.35, MANGO], [-0.05, 0.02, 0.1, MANGO], [0.05, 0.026, -0.1, GOMA], [0.078, 0.036, -0.35, GOMA]]) {
      const s = Math.sin(g); const k = Math.cos(g); const en = (px, py) => [x + px * k - py * s, -0.075 + px * s + py * k, z];
      for (const q of [-1, 1]) { c.capsula(en(q * 0.0115, 0.02), en(q * 0.003, -0.022), 0.0052, a, 10); c.capsula(en(q * 0.005, -0.022), en(q * 0.008, -0.045), 0.0038, A.laton, 8); }
      c.cil(0.0045, 0.0045, 0.014, CROMO, en(0, -0.015), 'z', 12);
    }
    return c;
  },
  cinta: (c) => c.torno([[0.024, -0.0105], [0.0525, -0.0105], [0.0535, -0.0095], [0.0535, 0.0095], [0.0525, 0.0105], [0.024, 0.0105]], ['#20252a', 0, 0.42], [0, 0, 0], 'z', 36).torno([[0.0215, -0.0108], [0.0245, -0.0108], [0.0245, 0.0108], [0.0215, 0.0108], [0.0215, -0.0108]], CARTON, [0, 0, 0], 'z', 30).lamina((u, v) => [0.0535 + u * 0.004, 0.004 - u * 0.045, (v - 0.5) * 0.02], 6, 1, ['#20252a', 0, 0.42]),
};

const liquido = (color, etiqueta, franja) => (c) => { galon(c, [0, -0.125, 0], color, 0, etiqueta, 1.04).marcar('tapa'); return c.caja(0.127, 0.022, 0.1145, franja, [0, -0.012, 0], [0, 0, 0], 0.004); };

export const REPUESTOS = {
  arandela: (c) => c.caja(0.13, 0.005, 0.16, ['#e9eef0', 0, 0.4], [0, 0, 0], [0, 0, 0], 0.002).caja(0.11, 0.003, 0.04, A.azul, [0, 0.003, -0.052], [0, 0, 0], 0.001).torno([[0.027, 0], [0.027, 0.0065], [0.043, 0.0065], [0.044, 0.005], [0.044, 0.001]], ['#c98a4a', 0.95, 0.25], [0, 0.003, 0.02], 'y', 30),
  sensor: (c) => c.torno([[0, -0.034], [0.0085, -0.032], [0.0095, -0.012], [0.015, -0.01], [0.015, 0.012]], A.laton, [0, 0, 0], 'y', 22).cil(0.0265, 0.0265, 0.017, A.laton, [0, 0.021, 0], 'y', 6).torno([[0.02, 0.029], [0.022, 0.032], [0.02, 0.05], [0.0165, 0.053], [0.0165, 0.078], [0.013, 0.079], [0.013, 0.06], [0, 0.06]], GOMA, [0, 0, 0], 'y', 22).caja(0.003, 0.016, 0.009, CROMO, [0, 0.068, 0]).caja(0.009, 0.02, 0.006, GOMA, [0, 0.062, 0.018], [0, 0, 0], 0.002),
  empaque(c) { // del cárter: marco delgado con los huecos de los pernos
    const marco = (w, d, r) => [...arco(w - r, d - r, r, 0, Math.PI / 2, 6), ...arco(-w + r, d - r, r, Math.PI / 2, Math.PI, 6), ...arco(-w + r, -d + r, r, Math.PI, Math.PI * 1.5, 6), ...arco(w - r, -d + r, r, Math.PI * 1.5, Math.PI * 2, 6)];
    placa(c, marco(0.255, 0.128, 0.035), 0.006, ['#2f86c9', 0, 0.55], [0, 0, 0], [-Math.PI / 2, 0, 0], marco(0.226, 0.099, 0.022));
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) c.cil(0.0055, 0.0055, 0.0065, HUECO, [-0.2 + i * 0.08, 0, s * 0.1135], 'y', 10);
    return c;
  },
  reten: (c) => c.torno([[0.062, 0], [0.086, 0], [0.088, 0.003], [0.088, 0.024], [0.085, 0.027], [0.08, 0.025], [0.078, 0.013], [0.066, 0.012], [0.06, 0.02], [0.056, 0.02], [0.058, 0.004], [0.062, 0]], ['#cf4a29', 0, 0.45], [0, 0, 0], 'y', 40).aro(0.0625, 0.0022, CROMO, [0, 0.019, 0], 'y', 40),
  aceite: liquido(['#f0ab18', 0, 0.35], A.azul, A.rojo), refrigerante: liquido(['#2fa36b', 0, 0.32], A.blanco, ['#1f7a45', 0, 0.5]),
  agua: liquido(['#bfe0ee', 0, 0.2], ['#3f8fd0', 0, 0.45], A.blanco), acpm: liquido(MANGO, A.blanco, A.negro),
};
