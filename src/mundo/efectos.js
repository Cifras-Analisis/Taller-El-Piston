// Síntomas en 3D: mugre, manchas, goteo, chorro de drenaje, humo, vapor y flechas del circuito.
import * as THREE from 'three';
import { Constructor } from '../nucleo/constructor.js';
import { mat } from '../nucleo/materiales.js';

const ACEITE = ['#17100a', 0.25, 0.06];
const VERDE = ['#3fae74', 0.1, 0.12];   // refrigerante
const ACPM = ['#c98a2b', 0.1, 0.1];
const COLOR_GOTA = { aceite: ACEITE, refrigerante: VERDE, acpm: ACPM };

// Puntos de goteo por tipo de fuga (coordenadas del motor). sobre: la pieza que está manchada; si se quita, la mancha se va con ella
const FUGAS = {
  tapon: { sobre: 'carter', gotas: [[-0.15, 0.335, 0.143]], manchas: [[-0.15, 0.338, 0.135, 0.028, 0.012, 0.02], [-0.13, 0.336, 0.09, 0.05, 0.006, 0.04]] },
  sensor: { gotas: [[-0.2, 0.47, -0.158]], manchas: [[-0.2, 0.7, -0.152, 0.024, 0.03, 0.012], [-0.2, 0.62, -0.14, 0.013, 0.09, 0.008], [-0.205, 0.53, -0.157, 0.03, 0.03, 0.008], [-0.2, 0.488, -0.157, 0.05, 0.012, 0.01]] },
  carter: {
    sobre: 'carter',
    gotas: [[0.2, 0.47, 0.155], [0.02, 0.47, 0.155], [-0.2, 0.47, 0.155], [0.1, 0.47, -0.155], [-0.15, 0.47, -0.155]],
    manchas: [[0, 0.492, 0.157, 0.28, 0.012, 0.007], [0, 0.492, -0.157, 0.28, 0.012, 0.007], [0.2, 0.468, 0.1255, 0.045, 0.02, 0.003], [-0.2, 0.43, 0.1255, 0.014, 0.075, 0.003], [-0.225, 0.455, 0.1255, 0.02, 0.05, 0.003], [-0.17, 0.46, 0.1255, 0.03, 0.03, 0.003], [0.02, 0.455, 0.1255, 0.014, 0.045, 0.003], [0.05, 0.47, 0.1255, 0.04, 0.018, 0.003], [-0.1, 0.42, -0.1255, 0.016, 0.08, 0.003], [-0.06, 0.465, -0.1255, 0.04, 0.02, 0.003]],
  },
  reten: { gotas: [[-0.312, 0.365, 0], [-0.33, 0.37, 0.05]], manchas: [[-0.2985, 0.5, 0, 0.003, 0.03, 0.06], [-0.2985, 0.45, 0.015, 0.003, 0.05, 0.028], [-0.2985, 0.47, -0.03, 0.003, 0.045, 0.014]] },
  'tapa-valvulas': { sobre: 'tapa-valvulas', gotas: [[-0.1, 0.86, 0.133], [0.1, 0.86, 0.133]], manchas: [[0, 0.962, 0.106, 0.2, 0.008, 0.012], [-0.1, 0.91, 0.128, 0.02, 0.05, 0.004], [0.1, 0.915, 0.128, 0.03, 0.045, 0.004], [0.03, 0.93, 0.128, 0.014, 0.03, 0.004], [-0.1, 0.962, -0.106, 0.09, 0.007, 0.01]] },
  turbo: { sobre: 'turbo', gotas: [], manchas: [[0.118, 0.893, 0.302, 0.02, 0.008, 0.028], [0.06, 0.888, 0.33, 0.026, 0.016, 0.022], [-0.055, 0.885, 0.335, 0.024, 0.016, 0.02], [0.055, 0.972, 0.375, 0.03, 0.014, 0.008]] },
  colador: { sobre: 'colador', gotas: [], manchas: [[-0.12, 0.361, 0, 0.044, 0.006, 0.044], [-0.14, 0.366, 0.03, 0.02, 0.012, 0.02]] }, // lodo: se ve sin el cárter
  manguera: { liquido: 'refrigerante', gotas: [[0.6, 0.952, -0.085], [0.625, 0.948, -0.1]], manchas: [[0.6, 0.982, -0.085, 0.034, 0.031, 0.03], [0.64, 0.955, -0.112, 0.034, 0.012, 0.02]], unida: true },
  'tapa-radiador': { sobre: 'radiador', liquido: 'refrigerante', gotas: [], manchas: [[0.8, 1.024, 0.1, 0.035, 0.006, 0.045], [0.814, 0.99, 0.115, 0.005, 0.04, 0.02], [0.814, 0.975, 0.07, 0.005, 0.05, 0.012]] },
  'bomba-agua': { sobre: 'bomba-agua', liquido: 'refrigerante', gotas: [[0.381, 0.768, 0.002], [0.368, 0.722, 0.004]], manchas: [[0.38, 0.7725, 0, 0.0055, 0.0045, 0.011], [0.3655, 0.756, 0.002, 0.0035, 0.024, 0.012], [0.3645, 0.735, 0.012, 0.003, 0.018, 0.007], [0.351, 0.665, 0.02, 0.006, 0.058, 0.014], [0.351, 0.645, -0.012, 0.006, 0.045, 0.01]] },
  'manguera-acpm': { liquido: 'acpm', gotas: [[-0.112, 0.905, -0.511]], manchas: [[-0.105, 0.918, -0.516, 0.016, 0.018, 0.016], [-0.12, 0.83, -0.494, 0.0125, 0.05, 0.0125]], unida: true },
  sulfato: { liquido: 'sulfato', gotas: [], manchas: [[0.4, 0.966, 0.53, 0.032, 0.02, 0.028], [0.385, 0.955, 0.51, 0.03, 0.008, 0.024], [0.6, 0.957, 0.53, 0.034, 0.012, 0.036], [0.435, 0.954, 0.545, 0.022, 0.006, 0.02]] },
  'correa-cuarteada': { sobre: 'correa', liquido: 'grieta', gotas: [], manchas: Array.from({ length: 9 }, (_, i) => [0.4105, 0.8555 - i * 0.0021, 0.02 + i * 0.024, 0.0012, 0.006, 0.0016]).concat(Array.from({ length: 8 }, (_, i) => [0.4105, 0.6 + i * 0.024, -0.0755 + i * 0.0022, 0.0012, 0.0016, 0.006])) },
  separador: { liquido: 'acpm', gotas: [[-0.045, 0.822, -0.53], [-0.0445, 0.82, -0.5295]], manchas: [[-0.045, 0.8245, -0.53, 0.003, 0.002, 0.003]] },
  campana: { gotas: [], manchas: [[-0.36, 0.4, 0, 0.06, 0.01, 0.05], [-0.33, 0.402, 0.05, 0.03, 0.012, 0.05]] }, // aceite debajo de la campana: se va con la caja
};

export function crearEfectos(grupoMotor, camioneta, piezas) {
  const { caja } = piezas;
  // Mugre general: se ve hasta que lavas la zona
  const mu = new Constructor();
  let s = 7;
  const azar = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 26; i++) {
    const z = azar() > 0.5 ? 1 : -1;
    mu.esfera(1, ['#241a12', 0.1, 0.55], [-0.26 + azar() * 0.5, 0.36 + azar() * 0.18, z * (0.123 + (azar() * 0.012))], [0.02 + azar() * 0.04, 0.015 + azar() * 0.03, 0.007]);
  }
  for (let i = 0; i < 10; i++) mu.esfera(1, ['#241a12', 0.1, 0.55], [-0.32 - azar() * 0.4, 0.44 + azar() * 0.05, (azar() - 0.5) * 0.24], [0.05, 0.012, 0.03]);
  const mugre = mu.malla();
  mugre.visible = false;
  grupoMotor.add(mugre);

  const manchas = {};
  for (const [id, f] of Object.entries(FUGAS)) {
    const c = new Constructor();
    for (const [x, y, z, a, b, d] of f.manchas) c.esfera(1, f.liquido === 'sulfato' ? ['#c9e2d4', 0, 1] : f.liquido === 'grieta' ? ['#c9b48a', 0, 1] : COLOR_GOTA[f.liquido || 'aceite'], [x, y, z], [a, b, d]);
    manchas[id] = c.malla();
    manchas[id].visible = false;
    const { sobre } = f; (sobre ? piezas[sobre].malla : grupoMotor).add(manchas[id]); if (sobre) manchas[id].position.copy(piezas[sobre].pos).negate();
  }

  // Goteo: una sola malla repetida por cada líquido
  const N = 10;
  const goteos = {};
  for (const [id, acabado] of Object.entries(COLOR_GOTA)) {
    const g = new THREE.InstancedMesh(new Constructor().esfera(0.0075, acabado, [0, 0, 0], [1, 1.5, 1]).geometria(), mat.base, N);
    g.frustumCulled = false; g.visible = false;
    grupoMotor.add(g);
    goteos[id] = g;
  }
  const m4 = new THREE.Matrix4();
  const v3 = new THREE.Vector3(); const q0 = new THREE.Quaternion(); const e3 = new THREE.Vector3();

  // Chorro al drenar: aceite por el tapón, refrigerante por la llave del radiador
  const chorros = {};
  for (const [id, x, y, z, dz] of [['aceite', -0.15, 0.362, 0.13, 1], ['refrigerante', 0.75, 0.54, 0.1, 0.1]]) {
    chorros[id] = new Constructor().tubo([[0, 0, 0], [0, -0.04, 0.05 * dz], [0, -0.35, 0.1 * dz], [0, -1, 0.115 * dz]], 0.011, COLOR_GOTA[id], 14).malla();
    chorros[id].position.set(x, y, z);
    chorros[id].userData.alto = y;
    chorros[id].visible = false;
    grupoMotor.add(chorros[id]);
  }

  // Humo del escape y vapor del radiador: bolitas transparentes que suben y crecen
  const NH = 16;
  const HUMOS = {
    negro: ['#1b1b1d', 0.55, [-2.55, 0.37, 0.63], [-0.9, 0.35]], blanco: ['#eef2f4', 0.45, [-2.55, 0.37, 0.63], [-0.9, 0.35]], azul: ['#7f9cc4', 0.5, [-2.55, 0.37, 0.63], [-0.9, 0.35]],
    vapor: ['#f4f8fa', 0.4, [2.13, 1.05, 0.1], [0.12, 0.75]],
  };
  const nube = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), NH);
  nube.frustumCulled = false; nube.visible = false; nube.renderOrder = 4;
  camioneta.add(nube);
  let humo = null; let relojHumo = 0;

  // Cinta de emergencia sobre la manguera
  const parche = new Constructor().tubo([[0.545, 1.004, -0.042], [0.575, 0.996, -0.066], [0.6, 0.985, -0.085], [0.63, 0.977, -0.106], [0.655, 0.973, -0.122]], 0.0305, ['#aab2b8', 0.2, 0.4], 12).malla();
  parche.visible = false;
  grupoMotor.add(parche);

  let fuga = null;
  let reloj = 0;
  return {
    mugre, parche, fuerza: 1, // fuerza: qué tan espeso sale el humo (sube al acelerar)
    limpiar() { this.limpiando(0); mugre.visible = false; Object.values(manchas).forEach((m) => { m.visible = false; }); this.cortar(); fuga = null; },
    // Va borrando lo que esté a la vista mientras frotas. k: 0 todo … 1 limpio
    limpiando(k) { for (const m of [mugre, ...Object.values(manchas)]) if (m.visible) m.geometry.setDrawRange(0, k ? Math.floor((m.geometry.index.count * (1 - k)) / 3) * 3 : Infinity); },
    // Dónde se ve la mancha de la falla, para poder señalarla
    get mancha() { const m = fuga && manchas[fuga]; return m?.visible ? m : null; },
    // Deja de gotear, pero la mancha se queda hasta limpiarla.
    cortar() { Object.values(goteos).forEach((g) => { g.visible = false; }); },
    mostrarFuga(id) {
      this.limpiar();
      if (!FUGAS[id]) return;
      fuga = id; manchas[id].visible = true;
      if (FUGAS[id].gotas.length) goteos[FUGAS[id].liquido || 'aceite'].visible = true;
    },
    // La pieza dañada salió: no puede quedar líquido flotando donde estaba.
    retirada(id) { if (fuga && FUGAS[fuga].unida && (id === 'manguera-superior' || id === 'manguera-acpm')) this.limpiar(); },
    humo(tipo) {
      humo = HUMOS[tipo] || null; nube.visible = Boolean(humo); relojHumo = 0;
      if (humo) { nube.material.color.set(humo[0]); nube.material.opacity = humo[1]; }
    },
    // Con la caja abajo no puede quedar aceite flotando donde estaba.
    revisarCampana() { manchas.campana.visible = fuga === 'reten' && caja.malla.parent === grupoMotor && caja.malla.position.distanceTo(caja.pos) < 0.01; },
    chorro(id) {
      for (const [k, c] of Object.entries(chorros)) { c.visible = k === id; if (k === id) c.scale.y = c.userData.alto + camioneta.position.y - 0.18; }
    },
    humear(dt) {
      relojHumo += dt * (0.6 + this.fuerza * 0.7);
      const [, , o, v] = humo;
      for (let i = 0; i < NH; i++) {
        const t = relojHumo * 0.55 - i / NH; const u = t < 0 ? 0 : t % 1;
        const e = u === 0 ? 0 : (0.6 + this.fuerza * 0.6) * (0.03 + u * 0.17) * Math.min(1, (1 - u) * 4);
        m4.compose(v3.set(o[0] + v[0] * u + Math.sin(i * 5.1) * 0.12 * u, o[1] + v[1] * u + Math.cos(i * 3.3) * 0.05 * u, o[2] + Math.sin(i * 2.7) * 0.16 * u), q0, e3.set(e, e, e));
        nube.setMatrixAt(i, m4);
      }
      nube.instanceMatrix.needsUpdate = true;
    },
    actualizar(dt) {
      this.revisarCampana();
      if (humo) this.humear(dt);
      if (!fuga) return;
      const gotas = goteos[FUGAS[fuga].liquido || 'aceite'];
      if (!gotas?.visible) return;
      reloj += dt;
      const pts = FUGAS[fuga].gotas;
      const piso = -camioneta.position.y;
      for (let i = 0; i < N; i++) {
        const p = pts[i % pts.length];
        const ciclo = 1.9;
        const t = (reloj + i * (ciclo / N) * 3.7) % ciclo;
        const cuelga = 0.9;
        let y = p[1]; let e = Math.min(1, t / cuelga);
        if (t > cuelga) { y -= 4.9 * (t - cuelga) ** 2; e = y > piso ? 1 : 0; }
        if (i >= pts.length * 2) e = 0;
        m4.compose(v3.set(p[0], y, p[2]), q0, e3.set(e, e, e));
        gotas.setMatrixAt(i, m4);
      }
      gotas.instanceMatrix.needsUpdate = true;
    },
  };
}

// Flechas que recorren un circuito definido en sistemas.json
export class Flujo {
  constructor(sistema, grupo) {
    this.rutas = sistema.rutas.map((r) => ({
      n: r.flechas,
      color: new THREE.Color(r.color),
      curva: new THREE.CatmullRomCurve3(r.puntos.map((p) => new THREE.Vector3(...p))),
    }));
    const total = this.rutas.reduce((a, r) => a + r.n, 0);
    const cono = new THREE.ConeGeometry(0.013, 0.036, 7);
    cono.rotateX(Math.PI / 2);
    this.flechas = new THREE.InstancedMesh(cono, new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, toneMapped: false }), total); // se ven por encima de todo
    this.flechas.renderOrder = 6;
    this.flechas.frustumCulled = false;
    let i = 0;
    const c = new Constructor();
    for (const r of this.rutas) {
      for (let k = 0; k < r.n; k++) this.flechas.setColorAt(i++, r.color);
      c.agregar(new THREE.TubeGeometry(r.curva, 20, 0.0085, 6), [`#${r.color.getHexString()}`, 0, 1]);
    }
    this.tubos = c.malla([0, 0, 0], new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.35, depthWrite: false, depthTest: false, toneMapped: false }));
    this.tubos.renderOrder = 5;
    this.grupo = new THREE.Group();
    this.grupo.add(this.flechas, this.tubos);
    this.grupo.visible = false;
    grupo.add(this.grupo);
    this.t = 0;
    this.obj = new THREE.Object3D();
  }

  // cerca: qué tanto se acercó la cámara (1 = todo el circuito). De cerca las flechas se encogen para no tapar lo que se mira
  ver(si, cerca = 1) { this.grupo.visible = si; this.meta = cerca; if (!si) this.tam = 1; this.flechas.material.opacity = cerca < 1 ? 0.8 : 1; this.tubos.material.opacity = cerca < 1 ? 0.2 : 0.35; }

  actualizar(dt) {
    if (!this.grupo.visible) return;
    this.t += dt; this.tam = (this.tam || 1) + (this.meta - (this.tam || 1)) * (1 - Math.exp(-dt * 7));
    let i = 0;
    const p = new THREE.Vector3(); const d = new THREE.Vector3();
    for (const r of this.rutas) {
      const vel = 0.24 / r.curva.getLength();
      for (let k = 0; k < r.n; k++) {
        const u = (this.t * vel + k / r.n) % 1;
        r.curva.getPointAt(u, p); r.curva.getTangentAt(u, d);
        this.obj.position.copy(p);
        this.obj.lookAt(p.add(d));
        this.obj.scale.setScalar(this.tam * Math.min(1, u * 8, (1 - u) * 8));
        this.obj.updateMatrix();
        this.flechas.setMatrixAt(i++, this.obj.matrix);
      }
    }
    this.flechas.instanceMatrix.needsUpdate = true;
  }
}
