// Equipos grandes: elevador, bandeja recolectora, gato de transmisión y grúa.
import * as THREE from 'three';
import { Constructor, A } from '../nucleo/constructor.js';
import { mat } from '../nucleo/materiales.js';
import { ALTURA_ELEVADOR, LUGARES as P } from './medidas.js';
import { animar } from '../nucleo/animacion.js';
import { rodachina } from './muebles.js';

const AZUL = ['#1f55a0', 0.35, 0.36]; const AZUL2 = ['#173f78', 0.35, 0.45]; const AMARILLO = ['#f0ab18', 0.25, 0.36]; const ROJO = ['#c62d1c', 0.3, 0.32]; const NEGRO = ['#20262c', 0.2, 0.5];

// Tubo cuadrado de esquinas redondas entre dos puntos
function viga(c, p1, p2, w, h, a, bisel = 0.016) {
  const v1 = new THREE.Vector3(...p1); const d = new THREE.Vector3(...p2).sub(v1); const largo = d.length();
  const r = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().normalize()));
  return c.caja(largo, h, w, a, v1.addScaledVector(d, 0.5).toArray(), [r.x, r.y, r.z], bisel);
}

// Columna del elevador: perfil en C con esquinas redondas, base anclada y franjas de seguridad.
function columna(c, z) {
  const s = Math.sign(z); const f = new THREE.Shape(); const R = 0.04;
  f.moveTo(-0.15, -0.1); f.lineTo(-0.15, 0.1 - R); f.absarc(-0.15 + R, 0.1 - R, R, Math.PI, Math.PI / 2, true); f.lineTo(0.15 - R, 0.1); f.absarc(0.15 - R, 0.1 - R, R, Math.PI / 2, 0, true);
  for (const [x, y] of [[0.15, -0.1], [0.085, -0.1], [0.085, -0.084], [0.134, -0.084], [0.134, 0.084], [-0.134, 0.084], [-0.134, -0.084], [-0.085, -0.084], [-0.085, -0.1]]) f.lineTo(x, y);
  c.agregar(new THREE.ExtrudeGeometry(f, { depth: 3.5, bevelEnabled: false, curveSegments: 8 }).rotateX(-Math.PI / 2), AZUL, [0.1, 0, z], [0, 0, 0], [1, 1, -s]);
  c.caja(0.26, 3.4, 0.02, ['#101820', 0.2, 0.7], [0.1, 1.72, z + s * 0.076]); // fondo oscuro del riel
  c.caja(0.31, 0.05, 0.21, AZUL2, [0.1, 3.5, z], [0, 0, 0], 0.02);
  // Franjas inclinadas que abrazan la columna
  const lado = (t, e = 0.007) => { // recorrido por fuera, de un labio al otro. e: cuánto se separa
    let d = t * 0.666;
    if (d < 0.16) return [-0.15 - e, -0.1 + d]; d -= 0.16;
    if (d < 0.0628) { const w = Math.PI - d / R; return [-0.11 + Math.cos(w) * (R + e), 0.06 + Math.sin(w) * (R + e)]; } d -= 0.0628;
    if (d < 0.22) return [-0.11 + d, 0.1 + e]; d -= 0.22;
    if (d < 0.0628) { const w = Math.PI / 2 - d / R; return [0.11 + Math.cos(w) * (R + e), 0.06 + Math.sin(w) * (R + e)]; } d -= 0.0628;
    return [0.15 + e, 0.06 - d];
  };
  const franja = (t0, t1, sesgo, y0, y1, a) => c.lamina((u, v) => { const [x, q] = lado(Math.min(1, Math.max(0, t0 + (t1 - t0) * u + sesgo * v))); return [0.1 + x, y0 + (y1 - y0) * v, z + s * q]; }, 10, 4, a);
  c.lamina((u, v) => { const [x, q] = lado(u, 0.003); return [0.1 + x, 0.32 + 0.36 * v, z + s * q]; }, 40, 1, AMARILLO);
  for (let i = -3; i < 9; i++) franja(i / 9, (i + 0.5) / 9, 0.36, 0.32, 0.68, A.negro);
  // Base con pernos y refuerzos
  c.caja(0.62, 0.03, 0.52, AZUL2, [0.1, 0.017, z], [0, 0, 0], 0.012);
  for (const x of [-0.16, 0.36]) for (const k of [-0.2, 0.2]) c.cil(0.024, 0.024, 0.008, A.acero, [x, 0.036, z + k], 'y', 16).cil(0.015, 0.015, 0.03, A.acero, [x, 0.05, z + k], 'y', 6);
  for (const x of [-0.06, 0.26]) c.agregar(new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [0.12, 0], [0, 0.26]].map((v) => new THREE.Vector2(...v))), { depth: 0.012, bevelEnabled: false }), AZUL2, [x < 0.1 ? -0.05 : 0.25, 0.03, z - 0.006], [0, 0, 0], [x < 0.1 ? -1 : 1, 1, 1]);
  c.cil(0.034, 0.034, 1.5, ['#cfd5d9', 0.9, 0.25], [0.1, 2.55, z + s * 0.035], 'y', 18).cil(0.05, 0.05, 1.7, AZUL2, [0.1, 1.0, z + s * 0.03], 'y', 18); // cilindro hidráulico
}

export function crearEquipos(escena, registrar, camioneta, sombraCarro) {
  // ---------- Elevador ----------
  const col = new Constructor();
  for (const z of [-1.78, 1.78]) columna(col, z);
  col.caja(0.18, 0.09, 3.62, AZUL, [0.1, 3.565, 0], [0, 0, 0], 0.025); // puente
  for (const x of [0.03, 0.17]) col.capsula([x, 3.625, -1.7], [x, 3.625, 1.7], 0.011, NEGRO, 8);
  for (const z of [-1.62, 1.62]) col.torno([[0, -0.014], [0.05, -0.014], [0.044, 0], [0.05, 0.014], [0, 0.014]], A.acero, [0.1, 3.46, z], 'x', 20);
  escena.add(col.malla([0, 0, 0], mat.columna));

  // Carros y brazos telescópicos: suben con la camioneta
  const brazos = new Constructor();
  for (const z of [-1, 1]) {
    brazos.caja(0.25, 0.62, 0.1, AMARILLO, [0.1, 0.48, 1.7 * z], [0, 0, 0], 0.025).caja(0.36, 0.2, 0.13, AMARILLO, [0.1, 0.27, 1.6 * z], [0, 0, 0], 0.035);
    for (const x of [-0.95, 1.0]) {
      const k = Math.sign(x); const p0 = [0.1 + 0.11 * k, 0.25, 1.55 * z]; const p1 = [x, 0.25, 0.47 * z]; const en = (t, y) => [p0[0] + (p1[0] - p0[0]) * t, y, p0[2] + (p1[2] - p0[2]) * t];
      brazos.cil(0.058, 0.058, 0.17, AMARILLO, [p0[0], 0.25, p0[2]], 'y', 22).cil(0.03, 0.03, 0.2, A.acero, [p0[0], 0.25, p0[2]], 'y', 16);
      viga(brazos, p0, en(0.62, 0.25), 0.1, 0.085, AMARILLO); viga(brazos, en(0.5, 0.25), en(0.98, 0.25), 0.075, 0.062, ['#c9cfd3', 0.8, 0.35], 0.012); viga(brazos, en(0.6, 0.25), en(0.64, 0.25), 0.112, 0.097, AMARILLO, 0.01);
      brazos.cil(0.055, 0.055, 0.07, AMARILLO, [x, 0.25, p1[2]], 'y', 20).cil(0.024, 0.024, 0.1, A.acero, [x, 0.3, p1[2]], 'y', 14);
      brazos.torno([[0, 0.028], [0.05, 0.028], [0.066, 0.02], [0.066, -0.004], [0.05, -0.012], [0, -0.012]], A.caucho, [x, 0.352, p1[2]], 'y', 24).aro(0.045, 0.004, ['#2d3338', 0, 0.8], [x, 0.38, p1[2]], 'y', 22);
    }
  }
  const mBrazos = brazos.malla([0, 0, 0], mat.chasis);
  escena.add(mBrazos);

  // Unidad de mando: motor, tanque de aceite hidráulico, botones y palanca
  const ctl = new Constructor(); const p = P.controlElevador; const GRIS = ['#d9dee0', 0.2, 0.4];
  ctl.caja(0.17, 0.3, 0.15, GRIS, [p.x, 1.36, p.z], [0, 0, 0], 0.03).caja(0.012, 0.24, 0.115, ['#2a3138', 0.1, 0.5], [p.x + 0.085, 1.37, p.z], [0, 0, 0], 0.005);
  ctl.torno([[0, 0.26], [0.05, 0.255], [0.066, 0.225], [0.068, 0.02], [0.075, 0.015], [0.075, 0], [0, 0]], ['#39434c', 0.45, 0.4], [p.x, 1.51, p.z], 'y', 26); for (let i = 0; i < 10; i++) { const w = (i / 10) * Math.PI * 2; ctl.capsula([p.x + Math.cos(w) * 0.069, 1.55, p.z + Math.sin(w) * 0.069], [p.x + Math.cos(w) * 0.069, 1.72, p.z + Math.sin(w) * 0.069], 0.004, ['#2e373f', 0.45, 0.4], 6); }
  ctl.caja(0.17, 0.34, 0.17, ['#232a30', 0.1, 0.35], [p.x, 1.03, p.z], [0, 0, 0], 0.04).cil(0.022, 0.022, 0.03, A.amarillo, [p.x + 0.04, 1.21, p.z + 0.04], 'y', 14);
  for (const [y, c1] of [[1.44, ['#2e9e58', 0, 0.35]], [1.36, ROJO]]) ctl.torno([[0, 0.016], [0.018, 0.015], [0.022, 0.006], [0.027, 0.004], [0.027, 0]], c1, [p.x + 0.09, y, p.z], 'x', 20);
  ctl.capsula([p.x + 0.09, 1.28, p.z], [p.x + 0.17, 1.24, p.z], 0.008, A.acero).esfera(0.017, A.negro, [p.x + 0.175, 1.237, p.z], undefined, 12);
  ctl.tubo([[p.x - 0.05, 1.2, p.z + 0.05], [p.x - 0.13, 1.05, p.z + 0.09], [p.x - 0.2, 0.6, p.z + 0.085], [p.x - 0.22, 0.2, p.z + 0.06]], 0.011, A.negro, 20);
  registrar('elevador', ctl.malla([p.x, 1.35, p.z]), { equipo: true, soloEn: 'taller', lugar: [p.x + 0.55, p.z + 0.35] }, escena);

  const elevador = {
    arriba: false,
    ocupado: false,
    boton: new THREE.Vector3(p.x + 0.1, 1.42, p.z), // a dónde va el dedo
    // k: 0 en el piso … 1 arriba
    poner(k) {
      const y = ALTURA_ELEVADOR * k; const s = 1 + y * 0.12;
      camioneta.position.y = y; mBrazos.position.y = y; sombraCarro.scale.set(s, s, 1);
    },
    // como: función que mueve el elevador de 0 a 1 (a mano). Sin ella, sube o baja solo.
    async mover(subir, segundos = 2.6, como = (cada) => animar(segundos, cada)) {
      if (this.arriba === subir || this.ocupado) return;
      this.ocupado = true;
      if (segundos > 0) await como((t) => this.poner(subir ? t : 1 - t)); else this.poner(subir ? 1 : 0);
      this.arriba = subir;
      this.ocupado = false;
    },
  };

  // ---------- Bandeja recolectora ----------
  const b = new Constructor();
  b.torno([[0, 0.02], [0.215, 0.02], [0.24, 0.035], [0.288, 0.155], [0.312, 0.168], [0.313, 0.182], [0.298, 0.188], [0.276, 0.178], [0.232, 0.058], [0.215, 0.045], [0, 0.045]], ['#2a3036', 0.1, 0.42], [0, 0, 0], 'y', 36);
  b.aro(0.306, 0.0095, ROJO, [0, 0.183, 0], 'y', 36);
  for (const s of [-1, 1]) b.tubo([[0.09, 0.165, 0.29 * s], [0.07, 0.185, 0.355 * s], [-0.07, 0.185, 0.355 * s], [-0.09, 0.165, 0.29 * s]], 0.012, ROJO, 18);
  b.torno([[0.05, 0], [0.034, 0.03], [0.032, 0.062], [0.026, 0.062], [0.028, 0.03]], ['#2a3036', 0.1, 0.42], [0.272, 0.145, 0], 'x', 18); // pico para vaciar
  for (let i = 0; i < 4; i++) { const w = Math.PI / 4 + (i * Math.PI) / 2; b.cil(0.026, 0.022, 0.024, A.caucho, [Math.cos(w) * 0.19, 0.012, Math.sin(w) * 0.19], 'y', 14); }
  const bandeja = b.malla();
  bandeja.position.set(P.bandeja.x, 0, P.bandeja.z);
  const liquidos = {};
  for (const [id, color] of [['aceite', '#14100c'], ['refrigerante', '#3fae74']]) {
    liquidos[id] = new Constructor().cil(0.262, 0.262, 0.004, [color, 0.2, 0.08], [0, 0.146, 0], 'y', 36).malla();
    liquidos[id].visible = false;
    bandeja.add(liquidos[id]);
  }
  registrar('bandeja', bandeja, { equipo: true, movil: true, soloEn: 'taller', vista: [0.5, 0.7, 1], radio: 1.6 }, escena);
  bandeja.userData.liquidos = liquidos;

  // ---------- Gato de transmisión ----------
  const g = new Constructor();
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    viga(g, [0, 0.135, 0], [x * 0.32, 0.105, z * 0.27], 0.055, 0.05, ROJO, 0.018);
    g.cil(0.034, 0.034, 0.03, ROJO, [x * 0.32, 0.105, z * 0.27], 'y', 16); rodachina(g, [x * 0.32, 0.095, z * 0.27], 0.042, A.acero);
  }
  g.torno([[0, 0.08], [0.1, 0.08], [0.105, 0.1], [0.095, 0.16], [0.068, 0.2], [0.062, 0.24], [0.062, 0.84], [0.07, 0.85], [0.07, 0.885], [0.05, 0.895], [0, 0.895]], ROJO, [0, 0, 0], 'y', 26);
  g.tubo([[0.07, 0.19, 0], [0.2, 0.17, 0], [0.33, 0.2, 0]], 0.014, NEGRO, 12).caja(0.07, 0.016, 0.1, A.caucho, [0.36, 0.208, 0], [0, 0, 0.12], 0.007); // pedal
  g.tubo([[-0.06, 0.55, 0], [-0.17, 0.6, 0], [-0.24, 0.8, 0], [-0.24, 0.98, 0]], 0.012, NEGRO, 16).capsula([-0.24, 0.98, -0.12], [-0.24, 0.98, 0.12], 0.015, A.caucho, 12); // manija
  g.cil(0.018, 0.018, 0.05, A.acero, [0, 0.3, 0.075], 'z', 12).esfera(0.02, A.amarillo, [0, 0.3, 0.105], undefined, 12);
  const gato = g.malla();
  gato.position.set(P.gato.x, 0, P.gato.z);
  const v = new Constructor();
  v.cil(0.034, 0.034, 1.25, ['#dfe4e7', 1, 0.14], [0, -0.62, 0], 'y', 20).torno([[0, 0.012], [0.05, 0.012], [0.07, 0], [0.05, -0.05], [0.036, -0.06]], NEGRO, [0, 0, 0], 'y', 20);
  v.caja(0.42, 0.03, 0.26, NEGRO, [0, 0.03, 0], [0, 0, 0], 0.012);
  for (const x of [-0.17, 0.17]) for (const z of [-0.13, 0.13]) { v.caja(0.05, 0.085, 0.022, ROJO, [x, 0.065, z], [0, 0, 0], 0.01); v.cil(0.012, 0.012, 0.03, A.acero, [x, 0.08, z], 'z', 12); }
  const vastago = v.malla();
  vastago.position.y = 0.92;
  gato.add(vastago);
  gato.userData.vastago = vastago;
  registrar('gato', gato, { equipo: true, movil: true, soloEn: 'taller', vista: [0.5, 0.4, 1], radio: 2 }, escena);

  // ---------- Grúa (pluma) para sacar el motor ----------
  const h = new Constructor();
  for (const z of [-0.42, 0.42]) {
    viga(h, [0.35, 0.13, z * 0.75], [-1.35, 0.11, z], 0.085, 0.075, AMARILLO, 0.02);
    rodachina(h, [-1.3, 0.09, z], 0.045); rodachina(h, [0.32, 0.1, z * 0.75], 0.055);
    viga(h, [0.27, 0.95, 0], [0.3, 0.16, z * 0.72], 0.045, 0.045, AMARILLO, 0.014); // tirantes del mástil
  }
  h.caja(0.12, 0.085, 0.74, AMARILLO, [0.3, 0.135, 0], [0, 0, 0], 0.022);
  viga(h, [0.3, 0.14, 0], [0.225, 1.78, 0], 0.11, 0.11, AMARILLO, 0.024); h.caja(0.16, 0.2, 0.15, AMARILLO, [0.228, 1.7, 0], [0, 0, 0.045], 0.03);
  // Botella hidráulica con su palanca
  h.capsula([0.2, 0.66, 0], [-0.12, 1.3, 0], 0.045, ROJO, 18).capsula([-0.1, 1.26, 0], [-0.39, 1.84, 0], 0.021, ['#dfe4e7', 1, 0.14], 14).cil(0.03, 0.03, 0.12, A.acero, [0.21, 0.64, 0], 'z', 16);
  h.capsula([0.16, 0.8, 0.05], [0.0, 0.7, 0.2], 0.012, A.acero).capsula([0.0, 0.7, 0.2], [-0.16, 0.6, 0.35], 0.016, A.caucho, 12);
  h.tubo([[0.36, 1.05, -0.17], [0.46, 1.07, -0.17], [0.46, 1.07, 0.17], [0.36, 1.05, 0.17]], 0.014, NEGRO, 20).capsula([0.26, 1.03, -0.17], [0.37, 1.05, -0.17], 0.012, NEGRO).capsula([0.26, 1.03, 0.17], [0.37, 1.05, 0.17], 0.012, NEGRO);
  const grua = h.malla();
  grua.position.set(P.grua.x + 0.6, 0, P.grua.z);
  // La pluma es aparte para poder subirla (la usa la guía del motor)
  const pl = new Constructor(); const en = (t, dy = 0) => [-1.54 * t, 0.48 * t + dy, 0];
  viga(pl, en(-0.03), en(0.66), 0.09, 0.09, AMARILLO, 0.02); viga(pl, en(0.6), en(1), 0.066, 0.066, ['#d99a12', 0.3, 0.4], 0.014); viga(pl, en(0.63), en(0.675), 0.102, 0.102, NEGRO, 0.014);
  for (const t of [0.72, 0.8, 0.88]) pl.cil(0.011, 0.011, 0.07, NEGRO, en(t), 'z', 12); // agujeros de alcance
  pl.cil(0.034, 0.034, 0.14, A.acero, [0, 0, 0], 'z', 18).caja(0.05, 0.075, 0.075, ['#d99a12', 0.3, 0.4], [-1.535, 0.47, 0], [0, 0, 0], 0.018).cil(0.013, 0.013, 0.06, A.acero, [-1.535, 0.42, 0], 'y', 12);
  // Gancho
  pl.lamina((u, k) => { const w = -0.6 + u * 4.3; const gr = 0.0105 * (1 - 0.35 * u); const q = k * Math.PI * 2; const r = 0.03 + Math.cos(q) * gr; return [-1.535 + Math.sin(w) * r, 0.36 + Math.cos(w) * r, Math.sin(q) * gr]; }, 22, 10, ROJO);
  const pluma = pl.malla();
  pluma.position.set(0.24, 1.72, 0);
  grua.add(pluma);
  grua.userData.pluma = pluma;
  escena.add(grua);

  return { elevador, bandeja, gato, grua };
}
