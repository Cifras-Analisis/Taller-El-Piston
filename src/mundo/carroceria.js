// Carrocería de la Chevrolet Luv 2002 doble cabina (Isuzu TF): láminas curvas, farolas
// envolventes, persiana cromada con corbatín y bómper bicolor. Medidas aproximadas de fotos.
import * as THREE from 'three';
import { Constructor, A, lamina } from '../nucleo/constructor.js';

export const PINTURA = ['#a2a8ae', 0.68, 0.46];  // plateado satinado: color, metal, aspereza (más aspereza = menos brillo)
export const PINTURA2 = ['#7b8186', 0.5, 0.58]; // la misma pintura en partes escondidas
export const CROMO = ['#eef2f4', 1, 0.1];
const NEGRO = ['#1c2024', 0.05, 0.6];
const GRIS = ['#5a6167', 0.1, 0.6];
const NARANJA = ['#ec7f1a', 0.1, 0.2];
export const EJE_DEL = 1.55;
export const EJE_TRAS = -1.5;
const RUEDA_Y = 0.36; const ARCO = 0.44;
const PUERTAS = [0.62, -0.335, -1.0]; // cortes de las puertas

const mezcla = (a, b, t) => a + (b - a) * t;
const limite = (v, a, b) => Math.min(b, Math.max(a, v));
// Curva suave que pasa por puntos [x, y]
function por(puntos) {
  return (x) => {
    let i = 0;
    while (i < puntos.length - 2 && x > puntos[i + 1][0]) i++;
    const [x1, y1] = puntos[i]; const [x2, y2] = puntos[i + 1];
    const t = limite((x - x1) / (x2 - x1), 0, 1);
    const [xa, ya] = puntos[i - 1] || puntos[i]; const [xb, yb] = puntos[i + 2] || puntos[i + 1];
    const m1 = ((y2 - ya) / (x2 - xa)) * (x2 - x1); const m2 = ((yb - y1) / (xb - x1)) * (x2 - x1);
    return (2 * t ** 3 - 3 * t ** 2 + 1) * y1 + (t ** 3 - 2 * t ** 2 + t) * m1 + (3 * t ** 2 - 2 * t ** 3) * y2 + (t ** 3 - t ** 2) * m2;
  };
}
const centroCapo = por([[0.74, 1.155], [1.05, 1.158], [1.35, 1.152], [1.65, 1.137], [1.9, 1.112], [2.05, 1.09], [2.14, 1.068], [2.2, 1.04], [2.245, 1.002], [2.285, 0.95]]);
const suaviza = (t) => { const k = limite(t, 0, 1); return k * k * (3 - 2 * k); };
// Altura del capó: lomo al centro, dos nervios y caída hacia los lados (menos caída sobre las farolas)
const altoCapo = (x, z) => { const f = suaviza((x - 1.9) / 0.36); return centroCapo(x) - 0.012 * (1 - f) * Math.exp(-(((Math.abs(z) - 0.42) / 0.05) ** 2)) - (0.055 - 0.07 * f) * (Math.abs(z) / 0.7) ** 2.4; };
const anchoCapo = (x) => 0.7 - (x > 1.75 ? 0.04 * ((x - 1.75) / 0.53) ** 2 : 0);
const bordeAleta = (x) => altoCapo(x, anchoCapo(x)) - 0.004;

// Media anchura de la carrocería en cada punto: panzona al centro y más angosta arriba.
function ancho(x, y) {
  let b = 0.845;
  if (x > 1.6) b -= 0.1 * ((x - 1.6) / 0.68) ** 2;
  if (x < -2.1) b -= 0.05 * ((-2.1 - x) / 0.33) ** 2;
  return b - (y > 0.72 ? 0.3 : 0.45) * (y - 0.72) ** 2;
}
const arco = (x, xr, base) => (Math.abs(x - xr) < ARCO ? Math.max(base, RUEDA_Y + Math.sqrt(ARCO ** 2 - (x - xr) ** 2)) : base);

// Panel lateral con el hombro redondeado. yb/yt: bordes de abajo y arriba en función de x.
function panel(x1, x2, yb, yt, { nx = 14, nv = 12, hombro = 0.05, xr } = {}) {
  const xs = [];
  for (let i = 0; i <= nx; i++) xs.push(mezcla(x1, x2, i / nx));
  if (xr !== undefined) for (let i = 0; i <= 22; i++) { const x = xr + ARCO * Math.cos((i / 22) * Math.PI); if (x > x1 && x < x2) xs.push(x); }
  xs.sort((a, b) => a - b);
  const n = xs.length - 1; const normales = [];
  const g = lamina((u, v) => {
    const x = xs[Math.round(u * n)];
    const a = yb(x); const b = yt(x); const h = Math.min(hombro, (b - a) * 0.5);
    const f = v < 0.6 ? 0 : ((v - 0.6) / 0.4) * (Math.PI / 2); // ángulo del hombro
    const y = v < 0.6 ? mezcla(a, b - h, v / 0.6) : b - h + h * Math.sin(f);
    // Normal calculada con la forma ideal: así el reflejo corre parejo, sin rayas
    const dx = (ancho(x + 0.01, y) - ancho(x - 0.01, y)) / 0.02; const dy = (ancho(x, y + 0.01) - ancho(x, y - 0.01)) / 0.02;
    normales.push(...new THREE.Vector3(-dx, Math.sin(f) - dy * Math.cos(f), Math.cos(f)).normalize().toArray());
    return [x, y, ancho(x, y) - h * (1 - Math.cos(f))];
  }, n, nv);
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normales, 3));
  return g;
}

// Costado de los vidrios: se cierra hacia el techo
const lateralVidrio = (y) => { const t = limite((y - 1.09) / 0.52, 0, 1); return 0.79 - 0.15 * t + 0.014 * Math.sin(Math.PI * t); };

// Marco plano con huecos, doblado para que siga la inclinación del costado.
function marco(borde, huecos, grueso = 0.034) {
  const s = new THREE.Shape(borde.map((p) => new THREE.Vector2(...p)));
  s.holes = huecos.map((h) => new THREE.Path(h.map((p) => new THREE.Vector2(...p))));
  const g = new THREE.ExtrudeGeometry(s, { depth: grueso, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 1 });
  const q = g.attributes.position;
  for (let i = 0; i < q.count; i++) q.setZ(i, lateralVidrio(q.getY(i)) - grueso + q.getZ(i));
  g.computeVertexNormals();
  return g;
}
// Redondea las esquinas de un polígono.
function redondo(puntos, r = 0.05, n = 5) {
  const sal = [];
  puntos.forEach((p, i) => {
    const a = new THREE.Vector2(...puntos[(i + puntos.length - 1) % puntos.length]); const b = new THREE.Vector2(...p); const c = new THREE.Vector2(...puntos[(i + 1) % puntos.length]);
    const p1 = b.clone().add(a.sub(b).setLength(r)); const p2 = b.clone().add(c.sub(b).setLength(r));
    for (let k = 0; k <= n; k++) { const t = k / n; sal.push([(1 - t) ** 2 * p1.x + 2 * t * (1 - t) * b.x + t * t * p2.x, (1 - t) ** 2 * p1.y + 2 * t * (1 - t) * b.y + t * t * p2.y]); }
  });
  return sal;
}
const V_DEL = redondo([[0.60, 1.115], [0.245, 1.545], [-0.285, 1.56], [-0.285, 1.115]], 0.045);
const V_TRAS = redondo([[-0.385, 1.115], [-0.385, 1.56], [-0.86, 1.555], [-0.915, 1.115]], 0.045);
const M_DEL = [[0.665, 1.085], [0.26, 1.585], [-0.325, 1.595], [-0.325, 1.085]]; // marco de la puerta delantera

// Costado derecho (Z+). El izquierdo es el mismo en espejo, sin la puerta del conductor.
function costado(c, s) {
  const pon = (g, a) => c.agregar(g, a, [0, 0, 0], [0, 0, 0], [1, 1, s]);
  const estribo = () => 0.455;
  const cintura = por([[-1, 1.085], [0.62, 1.09]]);
  pon(panel(PUERTAS[0] + 0.004, 2.24, (x) => arco(x, EJE_DEL, x > 1.8 ? mezcla(0.46, 0.7, limite((x - 1.9) / 0.1, 0, 1)) : 0.455), bordeAleta, { xr: EJE_DEL, nx: 18 }), PINTURA);
  c.lamina((u, v) => { const x = mezcla(0.624, 2.24, u); const y = bordeAleta(x); return [x, v < 1 ? y + 0.002 * Math.sin(v * 3) : y - 0.05, s * mezcla(ancho(x, y) - 0.05, anchoCapo(x) + 0.004, Math.min(1, v / 0.75))]; }, 26, 4, PINTURA);
  if (s > 0) pon(panel(PUERTAS[1] + 0.004, PUERTAS[0] - 0.004, estribo, cintura), PINTURA);
  pon(panel(PUERTAS[2] + 0.004, PUERTAS[1] - 0.004, (x) => arco(x, EJE_TRAS, 0.455), cintura), PINTURA);
  // Platón
  pon(panel(-2.332, -1.02, (x) => arco(x, EJE_TRAS, x < -1.9 ? 0.5 : 0.455), () => 1.06, { xr: EJE_TRAS, nx: 16, hombro: 0.03 }), PINTURA);
  c.lamina((u, v) => { const x = mezcla(-1.03, -2.4, u); return [x, 1.062 + 0.016 * Math.sin(v * Math.PI), s * mezcla(ancho(x, 1.06) - 0.09, ancho(x, 1.06) + 0.004, s > 0 ? 1 - v : v)]; }, 6, 4, NEGRO);
  c.caja(1.37, 0.35, 0.02, PINTURA2, [-1.7, 0.89, 0.725 * s]);
  // Labio y cueva de cada rueda
  for (const xr of [EJE_DEL, EJE_TRAS]) {
    const p = [];
    for (let i = 0; i <= 16; i++) { const a = Math.PI * (0.05 + 0.9 * (i / 16)); const x = xr + Math.cos(a) * ARCO; const y = RUEDA_Y + Math.sin(a) * ARCO; p.push([x, y, s * (ancho(x, y) - 0.004)]); }
    c.tubo(p, 0.0145, PINTURA, 34);
    c.lamina((u, v) => { const a = Math.PI * u; const z = mezcla(0.82, 0.5, v); return [xr + Math.cos(a) * ARCO, RUEDA_Y + Math.sin(a) * ARCO, s * z]; }, 16, 2, NEGRO);
    c.lamina((u, v) => { const a = Math.PI * u; return [xr + Math.cos(a) * ARCO * v, RUEDA_Y + Math.sin(a) * ARCO * v, s * 0.5]; }, 16, 1, NEGRO);
  }
  // Cortes de puerta, moldura, manijas y direccional lateral
  for (const x of PUERTAS) c.tubo([0.47, 0.72, 1.0, 1.08].map((y) => [x, y, s * (ancho(x, y) - (y > 1.05 ? 0.02 : 0.004))]), 0.0045, NEGRO, 8);
  const tira = (x1, x2) => c.lamina((u, v) => { const x = mezcla(x1, x2, u); const y = mezcla(0.655, 0.725, v); return [x, y, s * (ancho(x, y) + 0.017 * Math.sin(Math.PI * v) ** 0.5 * Math.sin(Math.PI * limite(u, 0.004, 0.996)) ** 0.12)]; }, 14, 6, GRIS);
  tira(PUERTAS[1] + 0.012, PUERTAS[0] - 0.012); tira(PUERTAS[2] + 0.012, PUERTAS[1] - 0.012); tira(-2.38, -1.95);
  for (const x of s > 0 ? [-0.23, -0.86] : [-0.86]) manija(c, x, s);
  c.esfera(0.02, NARANJA, [0.72, 0.86, s * (ancho(0.72, 0.86))], [1.5, 0.8, 0.35]);
  // Marco de los vidrios: parales, travesaño del techo y puerta trasera
  const borde = redondo([[0.775, 1.075], [0.235, 1.625], [-0.9, 1.63], [-1.005, 1.075]], 0.04, 4);
  pon(marco(borde, [s > 0 ? V_DEL : M_DEL, V_TRAS]), PINTURA);
  for (const v of s > 0 ? [V_DEL, V_TRAS] : [V_TRAS]) c.tubo([...v, v[0]].map(([x, y]) => [x, y, s * (lateralVidrio(y) + 0.003)]), 0.007, NEGRO, 60);
  // Espejo cromado
  c.capsula([0.5, 1.12, 0.79 * s], [0.52, 1.14, 0.88 * s], 0.018, NEGRO);
  c.caja(0.085, 0.135, 0.205, CROMO, [0.535, 1.185, 0.95 * s], [0, 0.12 * s, 0], 0.041);
  c.caja(0.01, 0.112, 0.178, ['#8fa6b5', 1, 0.04], [0.494, 1.185, 0.945 * s], [0, 0.12 * s, 0], 0.004);
  farola(c, s);
  // Esquina trasera pintada y stop vertical: rojo, naranja y blanco
  const esquina = (y1, y2, d, col, nv) => c.lamina((u, v) => { const a = (Math.PI / 2) * u; const y = mezcla(y1, y2, v); const z0 = ancho(-2.33, y) - (d ? 0 : 0.03 * Math.max(0, (y - 1.03) / 0.03) ** 2); return [-2.33 - (0.088 + d) * Math.sin(a), y, s * (0.665 + (z0 - 0.665 + d) * Math.cos(a) ** 0.55)]; }, 12, nv, col);
  esquina(0.5, 1.06, 0, PINTURA, 12);
  esquina(0.725, 1.028, 0.004, NEGRO, 4);
  esquina(0.735, 0.805, 0.008, ['#f0ece2', 0.2, 0.2], 1); esquina(0.808, 0.9, 0.008, NARANJA, 1); esquina(0.903, 1.02, 0.008, ['#b3140f', 0.2, 0.2], 2);
}

function manija(c, x, s) {
  const z = s * (ancho(x, 0.93) + 0.004);
  c.caja(0.13, 0.055, 0.012, NEGRO, [x, 0.93, z], [0, 0, 0], 0.005);
  c.capsula([x - 0.045, 0.94, z + s * 0.012], [x + 0.045, 0.94, z + s * 0.012], 0.012, CROMO);
}

// Farola envolvente: recorrido visto desde arriba, del frente al costado.
function farola(c, s) {
  const planta = new THREE.CatmullRomCurve3([[2.315, 0, 0.405], [2.312, 0, 0.55], [2.288, 0, 0.67], [2.23, 0, 0.752], [2.12, 0, 0.8]].map((p) => new THREE.Vector3(...p)));
  const lente = (d, y1, y2, ya, yb, col, u0 = 0, u1 = 1) => {
    const f = (u, v) => { const t = mezcla(u0, u1, u); const p = planta.getPoint(t); return [p.x + d + 0.012 * Math.sin(Math.PI * v), mezcla(mezcla(y1, ya, t), mezcla(y2, yb, t), v), s * p.z]; };
    c.lamina(f, 16, 6, col);
  };
  lente(-0.002, 0.757, 0.933, 0.777, 0.963, NEGRO); // empaque
  lente(0.004, 0.768, 0.922, 0.79, 0.95, ['#8f9ba3', 0.95, 0.12], 0.02, 0.985);
  lente(0.008, 0.776, 0.914, 0.79, 0.925, ['#cfd9de', 1, 0.06], 0.06, 0.56);
  lente(0.008, 0.79, 0.93, 0.8, 0.94, ['#e9a052', 0.45, 0.14], 0.68, 0.94); // direccional
  for (const t of [0.6, 0.64]) { const p = planta.getPoint(t); c.capsula([p.x + 0.014, 0.785, s * p.z], [p.x + 0.014, 0.925, s * p.z], 0.004, CROMO, 6); }
  for (const [z, r] of [[0.475, 0.05], [0.585, 0.045]]) c.torno([[0, 0], [r * 0.4, 0.004], [r, 0.02]], CROMO, [2.318 - (z - 0.475) * 0.13, 0.847, z * s], 'x', 20).esfera(0.014, ['#fffbe9', 0, 0.1], [2.332 - (z - 0.475) * 0.13, 0.847, z * s]);
  // Moldura cromada debajo
  c.tubo([0, 0.25, 0.5, 0.75, 1].map((t) => { const p = planta.getPoint(t); return [p.x + 0.004, mezcla(0.758, 0.78, t), s * p.z]; }), 0.008, CROMO, 20);
}

// Banda que sigue un recorrido visto desde arriba. perfil: [cuánto sobresale, altura]
function bandaCurva(c, planta, perfil, col, lado = -1) {
  c.lamina((u, v) => {
    const p = planta.getPointAt(u); const t = planta.getTangentAt(u);
    const [sal, y] = perfil[Math.round(v * (perfil.length - 1))];
    return [p.x + lado * t.z * sal, y, p.z - lado * t.x * sal];
  }, 44, perfil.length - 1, col);
}

function frente(c) {
  // Frente bajo el capó y persiana con marco cromado
  c.lamina((u, v) => { const z = mezcla(0.78, -0.78, u); return [2.25 - 0.09 * (Math.abs(z) / 0.78) ** 4, mezcla(0.6, 0.945, v), z]; }, 20, 3, PINTURA2);
  const rejilla = (w1, w2, y1, y2, x, col, prof) => c.agregar(new THREE.ExtrudeGeometry(new THREE.Shape(redondo([[-w1, y1], [w1, y1], [w2, y2], [-w2, y2]], 0.05, 6).map((p) => new THREE.Vector2(...p))), { depth: prof, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 4 }), col, [x, 0, 0], [0, Math.PI / 2, 0]);
  rejilla(0.325, 0.375, 0.752, 0.932, 2.27, CROMO, 0.03);
  rejilla(0.295, 0.345, 0.775, 0.912, 2.302, NEGRO, 0.004);
  for (let i = 0; i < 4; i++) { const y = 0.795 + i * 0.033; c.capsula([2.322, y, -0.3 - i * 0.012], [2.322, y, 0.3 + i * 0.012], 0.0055, ['#9aa3aa', 0.8, 0.3]); }
  for (let i = -5; i <= 5; i++) c.capsula([2.316, 0.785, i * 0.056], [2.316, 0.902, i * 0.06], 0.0035, ['#7d868d', 0.7, 0.35]);
  // Corbatín dorado
  const co = new THREE.Shape([[-0.075, -0.012], [-0.03, -0.012], [-0.034, -0.026], [0.03, -0.026], [0.034, -0.012], [0.083, -0.012], [0.075, 0.012], [0.03, 0.012], [0.034, 0.026], [-0.03, 0.026], [-0.034, 0.012], [-0.083, 0.012]].map((p) => new THREE.Vector2(...p)));
  c.agregar(new THREE.ExtrudeGeometry(co, { depth: 0.008, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }), ['#d9b64a', 0.9, 0.25], [2.33, 0.843, 0], [0, Math.PI / 2, 0]);

  // Bómper: cromado arriba y plástico gris abajo, envuelve las esquinas
  const planta = new THREE.CatmullRomCurve3([[2.0, 0, 0.872], [2.2, 0, 0.868], [2.35, 0, 0.8], [2.41, 0, 0.62], [2.435, 0, 0.3], [2.44, 0, 0], [2.435, 0, -0.3], [2.41, 0, -0.62], [2.35, 0, -0.8], [2.2, 0, -0.868], [2.0, 0, -0.872]].map((p) => new THREE.Vector3(...p)));
  const banda = (perfil, col) => bandaCurva(c, planta, perfil, col);
  banda([[-0.11, 0.735], [-0.02, 0.742], [0.006, 0.73], [0.012, 0.7], [0.008, 0.655], [-0.006, 0.642]], CROMO);
  banda([[-0.012, 0.645], [0.004, 0.62], [0.008, 0.54], [-0.004, 0.45], [-0.04, 0.4], [-0.12, 0.385]], GRIS);
  c.caja(0.03, 0.075, 0.78, NEGRO, [2.437, 0.51, 0], [0, 0, 0], 0.012);
  for (let i = 0; i < 2; i++) c.capsula([2.452, 0.498 + i * 0.026, -0.37], [2.452, 0.498 + i * 0.026, 0.37], 0.005, GRIS);
  for (const s of [-1, 1]) c.caja(0.03, 0.045, 0.12, NARANJA, [2.418, 0.585, 0.6 * s], [0, s * -0.13, 0], 0.012);
}

function atras(c) {
  // Tapa del platón con relieve, bómper trasero y piso
  c.lamina((u, v) => { const z = mezcla(-0.67, 0.67, u); const y = mezcla(0.55, 1.05, v); return [-2.415 - 0.012 * Math.sin(Math.PI * v) + 0.01 * (Math.abs(y - 0.8) < 0.13 && Math.abs(z) < 0.5 ? 1 : 0), y, z]; }, 24, 14, PINTURA);
  c.caja(0.035, 0.5, 1.36, PINTURA2, [-2.385, 0.8, 0]);
  c.caja(0.03, 0.04, 0.2, NEGRO, [-2.43, 0.98, 0], [0, 0, 0], 0.01);
  const planta = new THREE.CatmullRomCurve3([[-2.17, 0, -0.8], [-2.33, 0, -0.805], [-2.435, 0, -0.735], [-2.475, 0, -0.5], [-2.485, 0, 0], [-2.475, 0, 0.5], [-2.435, 0, 0.735], [-2.33, 0, 0.805], [-2.17, 0, 0.8]].map((p) => new THREE.Vector3(...p)));
  bandaCurva(c, planta, [[-0.09, 0.553], [-0.01, 0.557], [0.012, 0.54], [0.014, 0.5], [0.01, 0.462], [-0.015, 0.445], [-0.07, 0.44]], CROMO);
  c.caja(0.075, 0.012, 0.6, NEGRO, [-2.45, 0.56, 0], [0, 0, 0], 0.005);
  c.caja(1.38, 0.03, 1.46, NEGRO, [-1.7, 0.72, 0]);
  for (let i = -6; i <= 6; i++) c.caja(1.36, 0.012, 0.045, GRIS, [-1.7, 0.738, i * 0.108], [0, 0, 0], 0.004);
  for (const z of [-0.6, 0.6]) c.caja(0.86, 0.3, 0.24, PINTURA2, [EJE_TRAS, 0.75, z], [0, 0, 0], 0.1);
  c.caja(0.03, 0.36, 1.46, PINTURA2, [-1.03, 0.89, 0]);
  c.lamina((u, v) => { const z = mezcla(-0.77, 0.77, u); const y = mezcla(0.5, 1.1, v); return [-1.005, y, -z]; }, 4, 4, PINTURA); // espalda de la cabina
}

function techo(c) {
  // Techo abombado con canaleta y marcos del panorámico y del vidrio trasero
  c.lamina((u, v) => {
    const x = mezcla(0.255, -0.925, v); const z = mezcla(-1, 1, u) * lateralVidrio(1.62);
    const bordeZ = (Math.abs(z) / 0.65) ** 6; const bordeX = Math.max(((x - 0.05) / 0.2) ** 3, 0) + Math.max(((-0.8 - x) / 0.13) ** 3, 0);
    return [x, 1.672 - 0.045 * bordeZ - 0.04 * Math.min(1, bordeX) - 0.012 * (z / 0.65) ** 2, -z];
  }, 22, 18, PINTURA);
  for (const s of [-1, 1]) c.tubo([[0.235, 1.622, 0.648 * s], [-0.3, 1.636, 0.65 * s], [-0.9, 1.628, 0.648 * s]], 0.009, NEGRO, 12);
  c.tubo([[0.245, 1.61, -0.62], [0.285, 1.622, -0.3], [0.295, 1.625, 0], [0.285, 1.622, 0.3], [0.245, 1.61, 0.62]], 0.017, PINTURA, 20);
  c.tubo([[-0.915, 1.61, -0.62], [-0.925, 1.62, 0], [-0.915, 1.61, 0.62]], 0.017, PINTURA, 14);
  c.tubo([[-0.99, 1.1, -0.74], [-1.0, 1.1, 0], [-0.99, 1.1, 0.74]], 0.02, PINTURA, 14);
  // Rejilla del panorámico y limpiabrisas
  c.lamina((u, v) => { const z = mezcla(-0.75, 0.75, u); return [mezcla(0.72, 0.86, v) - 0.09 * (z / 0.75) ** 2, 1.118 - 0.012 * v - 0.03 * (z / 0.75) ** 4, z]; }, 18, 3, NEGRO);
  for (const z of [-0.5, 0.08]) { c.capsula([0.82, 1.128, z], [0.735, 1.165, z + 0.38], 0.006, NEGRO); c.cil(0.013, 0.015, 0.02, NEGRO, [0.82, 1.125, z], 'y', 12); }
}

// Puerta del conductor: se abre para subirse. Queda aparte del resto.
export function puertaConductor() {
  const c = new Constructor();
  const pon = (g, a) => c.agregar(g, a, [0, 0, 0], [0, 0, 0], [1, 1, -1]);
  pon(panel(PUERTAS[1] + 0.004, PUERTAS[0] - 0.004, () => 0.455, () => 1.09), PINTURA);
  pon(marco(M_DEL.map(([x, y], i) => [x + [-0.006, -0.003, 0.004, 0.004][i], y + [0, -0.004, -0.004, 0][i]]), [V_DEL]), PINTURA);
  c.tubo([...V_DEL, V_DEL[0]].map(([x, y]) => [x, y, -lateralVidrio(y) - 0.003]), 0.007, NEGRO, 60);
  c.lamina((u, v) => { const x = mezcla(PUERTAS[1] + 0.012, PUERTAS[0] - 0.012, u); const y = mezcla(0.655, 0.725, v); return [x, y, -(ancho(x, y) + 0.017 * Math.sin(Math.PI * v) ** 0.5)]; }, 14, 6, GRIS);
  manija(c, -0.23, -1);
  // Tapizado por dentro
  c.caja(0.9, 0.58, 0.02, ['#4a4f54', 0, 0.9], [0.14, 0.78, -0.765], [0, 0, 0], 0.008);
  c.capsula([0.25, 0.92, -0.74], [-0.12, 0.92, -0.74], 0.022, NEGRO);
  return c;
}

// Vidrios: panorámico curvo, laterales y trasero. Van en una sola malla transparente.
export function vidrios(conductor) {
  const c = new Constructor(); const V = ['#5b7480', 0.3, 0.05];
  const plano = (v, s) => { const g = new THREE.ShapeGeometry(new THREE.Shape(v.map((p) => new THREE.Vector2(...p)))); const q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, lateralVidrio(q.getY(i)) - 0.014); g.computeVertexNormals(); c.agregar(g, V, [0, 0, 0], [0, 0, 0], [1, 1, s]); };
  if (conductor) { plano(V_DEL, -1); return c; }
  plano(V_DEL, 1); plano(V_TRAS, 1); plano(V_TRAS, -1);
  c.lamina((u, v) => { const k = mezcla(-1, 1, u); const z = -k * mezcla(0.745, 0.61, v); return [mezcla(0.8, 0.285, v) - mezcla(0.1, 0.055, v) * k * k, mezcla(1.105, 1.615, v), z]; }, 14, 6, V);
  c.lamina((u, v) => { const k = mezcla(-1, 1, u); const z = k * mezcla(0.7, 0.6, v); return [mezcla(-0.985, -0.915, v) + 0.01 * k * k, mezcla(1.115, 1.6, v), z]; }, 8, 3, V);
  return c;
}

export function carroceria() {
  const c = new Constructor();
  costado(c, 1); costado(c, -1);
  frente(c); atras(c); techo(c);
  return c;
}

// Capó curvo. El origen queda en la bisagra.
export const BISAGRA = [0.76, 1.13, 0];
export function capo() {
  const c = new Constructor(); const [bx, by] = BISAGRA;
  const f = (u, v) => { const x = mezcla(0.765, 2.285, v ** 0.9); const w = anchoCapo(x); const z = mezcla(-w, w, u); return [x - bx - 0.05 * Math.max(0, (v - 0.75) / 0.25) * (Math.abs(z) / 0.7) ** 4, altoCapo(x, z) - by, z]; };
  c.lamina(f, 28, 24, PINTURA);
  const bajo = (u, v) => { const p = f(1 - u, v); p[1] -= 0.016 + 0.012 * Math.sin(Math.PI * v); return p; };
  c.lamina(bajo, 12, 10, PINTURA2);
  // Refuerzos por debajo y borde del frente
  for (const z of [-0.4, 0, 0.4]) c.tubo([0.12, 0.4, 0.7, 0.93].map((v) => { const p = f(0.5 + z, v); return [p[0], p[1] - 0.035, p[2] * 0.9]; }), 0.016, PINTURA2, 14);
  c.tubo(Array.from({ length: 9 }, (_, i) => { const p = f(i / 8, 1); return [p[0], p[1] - 0.006, p[2]]; }), 0.012, PINTURA, 24);
  return c;
}
