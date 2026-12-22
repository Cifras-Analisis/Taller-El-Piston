// El mecánico: cuerpo redondeado con brazos y piernas articulados. Camina por una ruta de puntos.
import * as THREE from 'three';
import { Constructor, A } from '../nucleo/constructor.js';
import { mat } from '../nucleo/materiales.js';
import { Tronco, cabeza, tramo, mano, zapato, PIEL } from './figura.js';

const VELOCIDAD = 2.6; const HOMBRO = 1.352;
const TELA = ['#d9701f', 0, 0.85]; const TELA2 = ['#1f4e8c', 0, 0.8]; const REFLEJO = ['#dfe6e2', 0.35, 0.35];
export const MECANICO = { gorra: ['#1f4e8c', 0, 0.8], visera: ['#173c6d', 0, 0.8], parche: ['#f5b01e', 0, 0.7], corte: 'corto' };

// Overol: hombros, pecho, cintura y cadera de un solo trazo
export function overol(c, tela = TELA) {
  const t = new Tronco(c, [[0.835, 0.02], [0.85, 0.1], [0.89, 0.158], [0.96, 0.168], [1.02, 0.159], [1.14, 0.17], [1.27, 0.19], [1.345, 0.19], [1.395, 0.15], [1.432, 0.076], [1.46, 0.056]]);
  t.tela(tela, 0.835, 1.46, 0, (g, y) => 0.0035 * Math.sin(y * 95 + Math.sin(g * 2) * 1.5) * Math.exp(-(((y - 1.04) / 0.05) ** 2)), 34);
  t.tela(A.negro, 0.985, 1.022, 0.0065, undefined, 2).parche(A.laton, -0.13, 0.13, 0.983, 1.024, 0.011, 3, 1); // cinturón y hebilla
  t.tela(REFLEJO, 1.145, 1.175, 0.0035, undefined, 2);
  t.parche(['#8f959b', 0.7, 0.4], -0.022, 0.022, 1.03, 1.42, 0.004, 2, 14); // cremallera
  t.parche([tela[0], 0, 0.9], 0.3, 0.92, 1.215, 1.3, 0.006).parche(TELA2, 0.28, 0.94, 1.292, 1.315, 0.009, 6, 1); // bolsillo
  t.parche(TELA2, -0.9, -0.36, 1.262, 1.302, 0.006).parche(REFLEJO, -0.84, -0.42, 1.274, 1.29, 0.008, 6, 1); // nombre bordado
  for (const s of [-1, 1]) t.parche(TELA2, Math.PI + s * 0.28, Math.PI + s * 0.95, 0.86, 0.95, 0.006); // bolsillos de atrás
  c.lamina((u, v) => { const g = Math.PI + (u - 0.5) * 5.5; const r = 0.064 + 0.02 * v; return [Math.sin(g) * r, 1.452 + 0.03 * (1 - v) - 0.016 * v, Math.cos(g) * r * 0.92 + 0.004]; }, 22, 3, TELA2); // cuello
  c.cil(0.045, 0.052, 0.09, PIEL, [0, 1.485, -0.004], 'y', 14);
  return t;
}

export class Personaje {
  constructor(escena, letreros) {
    this.g = new THREE.Group();
    escena.add(this.g);

    const t = new Constructor();
    const cuerpo = overol(t);
    // Trapo rojo colgado del bolsillo de atrás
    t.lamina((u, v) => { const p = cuerpo.p(Math.PI + 0.72 + u * 0.36, 0.95 - v * 0.2, 0.012 + 0.012 * v + 0.006 * Math.sin(u * 9 + v * 4)); return p; }, 8, 6, ['#b92d1c', 0, 0.95]);
    cabeza(t, 1.6, MECANICO);
    this.torso = t.malla();
    this.torso.add(letreros.sobre('espalda', (u, v) => cuerpo.p(Math.PI - 0.62 + u * 1.24, 1.21 + v * 0.13, 0.006), 10, 4));
    this.g.add(this.torso);

    // Gafas y guantes: aparecen al ponérselos
    const gf = new Constructor();
    const banda = (r, w0, w1, y0, y1, a) => gf.lamina((u, v) => { const w = w0 + (w1 - w0) * u; return [Math.sin(w) * 0.084 * r, y0 + (y1 - y0) * v, Math.cos(w) * 0.1 * r]; }, 22, 3, a);
    banda(1.16, -1.05, 1.05, 1.588, 1.636, ['#9adcf2', 0.3, 0.08]); banda(1.19, -1.12, 1.12, 1.632, 1.641, A.amarillo); banda(1.19, -1.12, 1.12, 1.583, 1.591, A.amarillo); banda(1.14, 1.05, 5.23, 1.606, 1.622, A.negro);
    this.gafas = gf.malla();
    this.gafas.visible = false;
    this.torso.add(this.gafas);

    // Cada brazo y pierna son dos tramos con su articulación
    const miembro = (largo, uno, dos) => {
      const c1 = new Constructor(); uno(c1); const c2 = new Constructor(); dos(c2);
      const s1 = c1.malla(); const s2 = c2.malla(); s2.position.y = -largo; s1.add(s2); this.g.add(s1);
      return [s1, s2];
    };
    const antebrazo = (lado, piel, talla) => (c) => {
      tramo(c, [0, 0, 0], [0, -0.215, 0], 0.046, 0.036, TELA, 0.05);
      c.cil(0.0395, 0.0385, 0.035, TELA2, [0, -0.222, 0], 'y', 16);
      mano(c, [0, -0.236, 0], piel, lado, talla);
    };
    const brazo = (lado) => miembro(0.27, (c) => { tramo(c, [0, 0, 0], [0, -0.27, 0], 0.055, 0.045, TELA, 0.04); c.cil(0.0525, 0.0515, 0.026, REFLEJO, [0, -0.13, 0], 'y', 16); }, antebrazo(lado, PIEL, 1));
    const pierna = (lado) => miembro(0.44, (c) => {
      tramo(c, [0, 0.02, 0], [0, -0.44, 0], 0.091, 0.06, TELA, 0.03);
      const bolsillo = (y0, y1, s, a) => c.lamina((u, v) => { const g = (lado > 0 ? 0.95 : -2.19) + u * 1.24; const y = y0 + (y1 - y0) * v; const r = 0.0915 + (y / 0.44) * 0.031 + s; return [Math.sin(g) * r, y, Math.cos(g) * r]; }, 6, 2, a);
      bolsillo(-0.29, -0.17, 0.007, ['#c4631a', 0, 0.9]); bolsillo(-0.185, -0.155, 0.01, TELA2);
    },
      (c) => { tramo(c, [0, 0, 0], [0, -0.33, 0], 0.061, 0.056, TELA, 0.05); c.cil(0.0605, 0.0605, 0.026, REFLEJO, [0, -0.19, 0], 'y', 16); c.cil(0.05, 0.054, 0.07, ['#3a2a20', 0, 0.7], [0, -0.365, 0], 'y', 14); zapato(c, [0, -0.44, 0], ['#3a2a20', 0, 0.6]); });
    [this.brI, this.anI] = brazo(1); [this.brD, this.anD] = brazo(-1);
    [this.piI, this.caI] = pierna(1); [this.piD, this.caD] = pierna(-1);
    this.brI.position.set(0.188, HOMBRO, 0); this.brD.position.set(-0.188, HOMBRO, 0);
    this.piI.position.set(0.088, 0.88, 0); this.piD.position.set(-0.088, 0.88, 0);
    // Mano desnuda y mano con guante: se cambia la forma, sin gastar otra malla
    this.manos = [this.anI, this.anD].map((m, i) => { const c = new Constructor(); antebrazo(i ? -1 : 1, ['#23282d', 0, 0.55], 1.17)(c); return { m, sin: m.geometry, con: c.geometria() }; });

    this.mano = new THREE.Group(); // aquí va la herramienta activa
    this.mano.position.set(0, -0.3, 0.04);
    this.mano.rotation.x = Math.PI / 2;
    this.anD.add(this.mano);
    this.brazos = new THREE.Group(); // aquí va una pieza cargada con las dos manos
    this.brazos.position.set(0, 1.08, 0.42);
    this.g.add(this.brazos);

    this.sombra = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), mat.sombra);
    this.sombra.rotation.x = -Math.PI / 2; this.sombra.position.y = 0.012; this.sombra.renderOrder = 2;
    this.g.add(this.sombra);

    this.ruta = [];
    this.fase = 0;
    this.andar = 0;    // 0 quieto … 1 caminando
    this.pose = 'quieto'; // quieto | arriba | frente | cargar
    this.mezcla = { arriba: 0, frente: 0, cargar: 0 };
    this.dir = 0;
    this.alLlegar = null;
  }

  get pos() { return this.g.position; }

  mostrar(si) { this.g.visible = si; }

  ponerEpp(si) { this.gafas.visible = si; for (const h of this.manos) h.m.geometry = si ? h.con : h.sin; }

  // Sigue una ruta de puntos {x,z}. La promesa da true si llegó, false si la interrumpieron.
  caminar(ruta) {
    this.detener();
    this.ruta = ruta;
    this.pose = this.pose === 'cargar' ? 'cargar' : 'quieto';
    if (!ruta.length) return Promise.resolve(true);
    return new Promise((r) => { this.alLlegar = r; });
  }

  detener() {
    this.ruta = [];
    const f = this.alLlegar;
    this.alLlegar = null;
    if (f) f(false);
  }

  // Detiene sin avisar a quien esperaba la llegada.
  cancelar() { this.ruta = []; this.alLlegar = null; }

  mirarA(x, z) { this.dir = Math.atan2(x - this.pos.x, z - this.pos.z); }

  // manual: vector {x,z} del teclado, o null. libre(x,z) dice si se puede pisar.
  actualizar(dt, manual, libre) {
    let moviendo = false;
    if (manual) {
      if (this.ruta.length) this.detener();
      const nx = this.pos.x + manual.x * VELOCIDAD * dt;
      const nz = this.pos.z + manual.z * VELOCIDAD * dt;
      if (libre(nx, this.pos.z)) this.pos.x = nx;
      if (libre(this.pos.x, nz)) this.pos.z = nz;
      this.dir = Math.atan2(manual.x, manual.z);
      moviendo = true;
    } else if (this.ruta.length) {
      const p = this.ruta[0];
      const dx = p.x - this.pos.x; const dz = p.z - this.pos.z;
      const d = Math.hypot(dx, dz);
      const paso = VELOCIDAD * dt;
      if (d <= paso) {
        this.pos.x = p.x; this.pos.z = p.z;
        this.ruta.shift();
        if (!this.ruta.length) { const f = this.alLlegar; this.alLlegar = null; if (f) f(true); }
      } else {
        this.pos.x += (dx / d) * paso; this.pos.z += (dz / d) * paso;
        this.dir = Math.atan2(dx, dz);
      }
      moviendo = true;
    }
    let giro = (this.dir - this.g.rotation.y) % (Math.PI * 2);
    if (giro > Math.PI) giro -= Math.PI * 2;
    if (giro < -Math.PI) giro += Math.PI * 2;
    this.g.rotation.y += giro * (1 - Math.exp(-dt * 12));
    this.#animar(dt, moviendo);
    return moviendo;
  }

  #animar(dt, moviendo) {
    const k = 1 - Math.exp(-dt * 10);
    this.andar += ((moviendo ? 1 : 0) - this.andar) * k;
    for (const p of ['arriba', 'frente', 'cargar']) this.mezcla[p] += ((this.pose === p ? 1 : 0) - this.mezcla[p]) * k;
    this.fase += dt * (moviendo ? 8.7 : 2);
    const s = Math.sin(this.fase); const a = this.andar;
    const { arriba, frente, cargar } = this.mezcla;
    const trabajo = Math.sin(this.fase * 3) * 0.12;
    this.piI.rotation.x = -s * 0.62 * a; this.piD.rotation.x = s * 0.62 * a;
    this.caI.rotation.x = Math.max(0, s) * 0.9 * a; this.caD.rotation.x = Math.max(0, -s) * 0.9 * a;
    const libre = 1 - Math.max(arriba, frente, cargar);
    const poner = (br, an, lado) => {
      br.rotation.x = libre * s * 0.5 * a * lado + arriba * (-2.75 + trabajo * lado) + frente * (-1.25 + trabajo * lado) + cargar * -0.75;
      br.rotation.z = -lado * (0.09 + arriba * 0.12 - cargar * 0.1) * -1;
      an.rotation.x = -(0.18 + libre * a * 0.35 + arriba * 0.35 + frente * 0.35 + cargar * 0.85);
    };
    poner(this.brI, this.anI, 1);
    poner(this.brD, this.anD, -1);
    const sube = Math.abs(s) * 0.025 * a + (1 - a) * Math.sin(this.fase) * 0.004;
    this.torso.position.y = sube; this.brI.position.y = this.brD.position.y = HOMBRO + sube;
    this.torso.rotation.x = frente * 0.12 + a * 0.04; this.torso.rotation.y = s * 0.07 * a; // los hombros acompañan el paso
  }
}
