// Cada movimiento de la mano: cómo se lee del ratón, del dedo o de las teclas. gestos.js los llama.
// "g" es el gesto en curso: g.op (lo que pidieron), g.k (avance de 0 a 1), g.x y g.y (puntero, en pixeles), g.teclas.
//   empezar: al abrir · oprimir, arrastrar, tecla: lo que hace el jugador · cuadro: cada instante
//   solo: el mismo movimiento cuando lo hace el mecánico · guia: qué dibujar y qué decir
import * as THREE from 'three';
import { son } from '../nucleo/sonido.js';

const VUELTA = Math.PI * 2;
// Qué tan rápido puede ir la mano, por más que corra el ratón: así cada trabajo se alcanza a ver y a entender.
const MANO = {
  girar: 4.6,    // radianes por segundo
  jalar: 0.75,   // recorridos por segundo
  bombear: 2.1,  // bajadas por segundo
  mover: 3.4,    // de un lado al centro, por segundo
  frotar: 620,   // pixeles por segundo que alcanzan a limpiar
};
const tope = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const corto = (a) => Math.atan2(Math.sin(a), Math.cos(a)); // el mismo ángulo, entre -π y π
const suave = (t) => t * t * (3 - 2 * t);
const lado = (g, mas, menos) => (g.teclas.has(mas) ? 1 : 0) - (g.teclas.has(menos) ? 1 : 0);
const v = new THREE.Vector3();

export const TIPOS = {
  // Dar vueltas alrededor de un tornillo. Hacia el otro lado la llave se devuelve sin mover nada, como un trinquete.
  // op: marco { n, u, w }, sentido (1 afloja, -1 aprieta), vueltas, mango(ángulo)
  girar: {
    seg: 1.5,
    empezar(g) { Object.assign(g, { ref: null, desfase: 0, contra: 0, pide: 0, mango: g.op.angulo ?? -0.7 }); g.op.mango?.(g.mango); },
    // Ángulo del puntero alrededor del tornillo, medido en el plano donde gira la llave
    angulo(g) {
      const { u, w } = g.op.marco; const sx = g.x - g.cx; const sy = g.y - g.cy; if (Math.hypot(sx, sy) < 14) return null; // encima del tornillo no hay ángulo
      const a = g.pantalla(v.copy(g.punto()).addScaledVector(u, 0.05)); const b = g.pantalla(v.copy(g.punto()).addScaledVector(w, 0.05));
      const ax = a.x - g.cx; const ay = a.y - g.cy; const bx = b.x - g.cx; const by = b.y - g.cy; const det = ax * by - ay * bx;
      if (Math.abs(det) < 0.12 * Math.hypot(ax, ay) * Math.hypot(bx, by)) return Math.atan2(-sy, sx) * g.visto; // se ve de canto
      return Math.atan2((ax * sy - ay * sx) / det, (sx * by - sy * bx) / det);
    },
    oprimir(g) { g.ref = this.angulo(g); g.pide = 0; if (g.ref !== null) g.desfase = corto(g.mango - g.ref); },
    arrastrar(g) {
      const a = this.angulo(g); if (a === null || g.ref === null) { this.oprimir(g); return; }
      const d = corto(a - g.ref); g.ref = a; if (Math.abs(d) < 1.8) g.pide = tope(g.pide + d, -1.7, 1.7); // la llave va detrás del ratón, con su propio peso
    },
    dar(g, d) {
      const { op } = g; const n = Math.abs(d); const sirve = d * op.sentido > 0;
      g.sonar(n, 0.42, sirve ? op.sonido || son.rosca : son.tic);
      if (sirve) { g.contra = 0; g.avanzar(g.k + n / (VUELTA * op.vueltas)); } else if ((g.contra += n) > 2.4) { g.contra = 0; g.avisar(`Al otro lado: ${op.verbo || (op.sentido > 0 ? 'para aflojar' : 'para apretar')} se gira a la ${op.sentido * g.visto > 0 ? 'izquierda' : 'derecha'}`); }
    },
    cuadro(g, dt) {
      const d = lado(g, 'a', 'd') * g.visto * dt * 3.2;
      if (d) { g.mango += d; g.ref = null; g.pide = 0; this.dar(g, d); } else if (g.abajo && g.ref !== null) {
        const n = tope(g.pide, -dt * MANO.girar, dt * MANO.girar); g.pide -= n; g.desfase *= Math.exp(-dt * 9); g.mango = g.ref - g.pide + g.desfase; if (n) this.dar(g, n);
      }
      g.op?.mango?.(g.mango);
    },
    solo(op, k, g) { op.mango?.((op.angulo ?? -0.7) + op.sentido * k * VUELTA * op.vueltas); if (k < g.eco || k > g.eco + 0.14) { g.eco = k; (op.sonido || son.rosca)(); } op.cada?.(k); },
    guia(g) { const izq = g.op.sentido * g.visto > 0; return { clase: `girar ${izq ? 'izq' : 'der'}`, tecla: [izq ? 'A' : 'D'], como: `Con el clic oprimido, gira hacia la ${izq ? 'izquierda' : 'derecha'}` }; },
  },

  // Sacar algo jalando, o meterlo empujando. Se puede devolver a mitad de camino.
  // op: recorrido (vector del mundo), origen, entra (true si es para meterlo), duro (hasta qué avance está pegado)
  jalar: {
    seg: 1.3,
    empezar(g) { g.zafo = !g.op.duro; g.quiere = 0; this.rumbo(g); },
    // El recorrido visto en pantalla: dirección y cuántos pixeles hay que arrastrar
    rumbo(g) {
      const p = g.lugarDe({ en: g.op.origen || g.op.punto }).clone(); const a = g.pantalla(p); const b = g.pantalla(p.add(g.op.recorrido)); let x = b.x - a.x; let y = b.y - a.y; let l = Math.hypot(x, y);
      if (l < 16 || !b.frente) { x = 0; y = g.op.entra ? -1 : 1; l = 1; } // viene derecho hacia ti
      g.rumbo = { x: x / l, y: y / l, largo: tope(l, 130, 280) };
    },
    arrastrar(g, dx, dy) { const r = g.rumbo; g.quiere = tope(g.quiere + (dx * r.x + dy * r.y) / r.largo); },
    correr(g, d) {
      if (!g.zafo && d > 0) { d *= 0.4; if (g.k + d > g.op.duro) { g.zafo = true; son.zafar(); } }
      g.sonar(Math.abs(d), 0.2, son.roza); g.avanzar(tope(g.k + d), 0.97);
    },
    cuadro(g, dt) {
      this.rumbo(g); const d = lado(g, 's', 'w') * (g.op.entra ? -1 : 1) * (g.op.sube ? -1 : 1);
      if (d) g.quiere = tope(g.k + d * 0.2); else if (!g.abajo) g.quiere = g.k; // si sueltas, ahí se queda
      const n = tope(g.quiere - g.k, -dt * MANO.jalar, dt * MANO.jalar); if (n) this.correr(g, n);
    },
    solo(op, k) { op.cada?.(suave(k)); },
    guia: (g) => ({ clase: 'jalar', rumbo: g.rumbo, tecla: [Boolean(g.op.entra) !== Boolean(g.op.sube) ? 'W' : 'S'], como: g.op.como || (g.op.entra ? 'Con el clic oprimido, empuja hacia donde va la flecha' : 'Con el clic oprimido, jala hacia donde va la flecha') }),
  },

  // Subir y bajar una palanca. Solo la bajada hace fuerza; si la sueltas, sube sola.
  // op: veces, palanca(0 arriba … 1 abajo), golpe()
  bombear: {
    seg: 3.2,
    empezar(g) { g.baja = 0; g.quiere = 0; g.arriba = true; },
    mover(g, d) {
      const { op } = g; const antes = g.baja; g.baja = tope(g.baja + d); op.palanca?.(g.baja);
      if (g.baja > 0.9 && g.arriba) { g.arriba = false; (op.golpe || son.bomba)(); } else if (g.baja < 0.25) g.arriba = true;
      if (g.baja > antes) g.avanzar(g.k + (g.baja - antes) / op.veces, 0.985);
    },
    arrastrar(g, dx, dy) { g.quiere = tope(g.quiere + dy / 75); },
    cuadro(g, dt) {
      if (g.teclas.has('s') || g.teclas.has('espacio')) g.quiere = 1; else if (!g.abajo || g.teclas.has('w')) g.quiere = 0;
      const n = tope(g.quiere - g.baja, -dt * MANO.bombear, dt * MANO.bombear); if (n) this.mover(g, n);
    },
    solo(op, k, g) { const t = (k * op.veces) % 1; op.palanca?.(k >= 1 ? 0 : Math.sin(t * Math.PI)); if (t < g.eco) (op.golpe || son.bomba)(); g.eco = t; op.cada?.(k); },
    guia: () => ({ clase: 'bombear', tecla: ['S'], como: 'Con el clic oprimido, baja y sube varias veces' }),
  },

  // Mover algo de lado a lado para sentir si tiene juego. op: veces, mover(s) con s de -1 a 1
  mover: {
    seg: 2.4,
    empezar(g) { g.s = 0; g.quiere = 0; },
    ir(g, s) { const d = Math.abs(s - g.s); g.s = s; g.op.mover?.(s); g.sonar(d, 0.9, g.op.sonido || son.roza); g.avanzar(g.k + d / (g.op.veces * 2), 0.98); },
    arrastrar(g, dx) { g.quiere = tope(g.quiere + dx / 60, -1, 1); },
    cuadro(g, dt) {
      const d = lado(g, 'd', 'a'); if (d) g.quiere = d; else if (!g.abajo) { g.quiere = 0; if (Math.abs(g.s) < 0.01) return; g.s *= Math.exp(-dt * 6); g.op.mover?.(g.s); return; }
      const n = tope(g.quiere - g.s, -dt * MANO.mover, dt * MANO.mover); if (n) this.ir(g, g.s + n);
    },
    solo(op, k) { op.mover?.(Math.sin(k * op.veces * VUELTA) * (1 - k)); op.cada?.(k); },
    guia: () => ({ clase: 'frotar', tecla: ['A', 'D'], como: 'Con el clic oprimido, muévelo de lado a lado' }),
  },

  // Pasar una herramienta de lado a lado sobre una superficie.
  // op: pasar(x, y, pixeles) da cuánto avanzó, foco() dónde queda mugre en pantalla, mirar(x, y) lleva la herramienta, borrar(k) limpia sin frotar
  frotar: {
    seg: 4.2,
    empezar(g) { const f = g.op.foco(); Object.assign(g, { barrido: null, signo: -1, tx: f.x, ty: f.y, rinde: 0 }); g.op.mirar(f.x, f.y); },
    // rinde: cuánto recorrido alcanza a limpiar la mano. Se recarga con el tiempo: frotar a las carreras no limpia más rápido.
    ir(g, x, y) { // por tramos cortos: así no se salta nada aunque muevas rápido
      const n = Math.hypot(x - g.tx, y - g.ty); const pasos = Math.max(1, Math.ceil(n / 26)); const x0 = g.tx; const y0 = g.ty; let limpio = 0;
      const sirve = Math.min(n, g.rinde); g.rinde -= sirve;
      if (sirve > 0) for (let i = 1; i <= pasos; i++) limpio += g.op.pasar(x0 + ((x - x0) * i) / pasos, y0 + ((y - y0) * i) / pasos, sirve / pasos);
      g.sonar(n, 110, g.op.sonido || son.frota); g.tx = x; g.ty = y; g.op.mirar(x, y); g.avanzar(g.k + limpio, 0.9); // lo poquito que queda se va solo
    },
    oprimir(g) { g.barrido = null; g.tx = g.x; g.ty = g.y; g.op.mirar(g.x, g.y); },
    arrastrar(g) { this.ir(g, g.x, g.y); },
    cuadro(g, dt) {
      g.rinde = Math.min(MANO.frotar * 0.12, g.rinde + MANO.frotar * dt);
      if (!g.barrido && (g.teclas.has('a') || g.teclas.has('d'))) { const f = g.op.foco(); g.signo *= -1; g.barrido = { t: 0, x0: g.tx, y0: g.ty, x1: f.x + 80 * g.signo, y1: f.y }; }
      const b = g.barrido; if (!b) return;
      b.t = Math.min(1, b.t + dt / 0.3); if (b.t >= 1) g.barrido = null;
      this.ir(g, b.x0 + (b.x1 - b.x0) * b.t, b.y0 + (b.y1 - b.y0) * b.t);
    },
    solo(op, k, g) { const f = op.foco(); op.mirar(f.x + Math.sin(k * 46) * 70, f.y); op.borrar(k); if (k < g.eco || k > g.eco + 0.075) { g.eco = k; (op.sonido || son.frota)(); } op.cada?.(k); },
    guia: (g) => ({ clase: 'frotar', tecla: ['A', 'D'], como: g.op.como || 'Con el clic oprimido, frota de lado a lado' }),
  },

  // Dejar oprimido hasta terminar. op: seg, oprime(si)
  sostener: {
    seg: 2,
    empezar(g) { g.dando = false; },
    cuadro(g, dt) {
      const si = g.abajo || g.teclas.has('espacio');
      if (si !== g.dando) { g.dando = si; g.op.oprime?.(si); }
      if (si) g.avanzar(g.k + dt / g.op.seg);
    },
    solo(op, k) { op.cada?.(k); },
    guia: (g) => ({ clase: g.dando ? 'sostener dando' : 'sostener', tecla: ['Espacio'], como: g.op.como || 'Deja el clic oprimido hasta que se llene' }),
  },

  // Inclinar un galón: mientras más lo bajas, más sale. No tiene meta: se acaba cuando escoges otra cosa (gestos.parar).
  // op: inclinar(k) 0 derecho … 1 volteado, estado() qué está pasando, automatico(animar) cuando lo hace el mecánico
  verter: {
    empezar(g) { g.baja = 0; g.quiere = 0; },
    oprimir(g) { g.quiere = 0.72; }, // con solo dejar oprimido ya sale un buen chorro
    arrastrar(g, dx, dy) { g.quiere = tope(g.quiere + dy / 190, 0.3, 1); },
    cuadro(g, dt) {
      if (g.teclas.has('s')) g.quiere = 1; else if (g.teclas.has('espacio')) g.quiere = 0.72; else if (!g.abajo) g.quiere = 0;
      g.quieto = 0; // aquí no hay afán: esperar a que baje también es parte del trabajo
      const n = tope(g.quiere - g.baja, -dt * 2.2, dt * 0.95); if (n) { g.baja += n; g.op.inclinar(g.baja); }
    },
    automatico: (op, animar) => op.automatico(animar),
    guia: (g) => ({ clase: g.baja > 0.3 ? 'verter dando' : 'verter', tecla: ['Espacio'], como: g.op.estado() }),
  },

  // Tocar unos puntos, uno por uno y en orden. op: puntos [{ en, nombre, toca() }]
  tocar: {
    empezar(g) { g.i = 0; g.espera = false; },
    oprimir(g) { const a = g.lugares[g.i]; if (a && Math.hypot(a.x - g.x, a.y - g.y) < 74) this.dar(g); else g.latir(); },
    async dar(g) {
      if (g.espera) return;
      const { op } = g; g.espera = true; g.quieto = 0;
      await op.puntos[g.i].toca?.(g.i); if (g.op !== op) return; // salió del trabajo
      g.espera = false; g.i++; g.avanzar(g.i / op.puntos.length);
    },
    tecla(g, t) { if (t === 'espacio') this.dar(g); },
    cuadro() {},
    async automatico(op, animar, i = 0) { for (let n = i; n < op.puntos.length; n++) { await animar(0.5, () => {}); await op.puntos[n].toca?.(n); op.cada?.((n + 1) / op.puntos.length); } },
    guia: (g) => ({ clase: 'tocar', tecla: ['Espacio'], como: g.op.como || 'Haz clic en el círculo amarillo' }),
  },

  // Pasar la luz o la mano por unos puntos, en cualquier orden y sin oprimir nada.
  // op: puntos [{ en }], apuntar(x, y)
  buscar: {
    seg: 2.6,
    empezar(g) {
      g.vistos = g.op.puntos.map(() => 0); g.mira = null; const c = g.lugares[0];
      if (!g.seMovio) { g.x = c.x + 130; g.y = c.y + 110; } // sin ratón: la luz arranca al lado
      g.op.apuntar?.(g.x, g.y);
    },
    tecla(g, t) { if (t === 'espacio') g.mira = g.vistos.findIndex((n) => n < 1); },
    cuadro(g, dt) {
      const dx = lado(g, 'd', 'a'); const dy = lado(g, 's', 'w');
      if (dx || dy) { g.mira = null; g.x = tope(g.x + dx * dt * 560, 20, innerWidth - 20); g.y = tope(g.y + dy * dt * 560, 20, innerHeight - 20); }
      const m = g.mira !== null && g.lugares[g.mira];
      if (m) { const k = 1 - Math.exp(-dt * 6); g.x += (m.x - g.x) * k; g.y += (m.y - g.y) * k; }
      g.op.apuntar?.(g.x, g.y);
      g.lugares.forEach((p, i) => {
        if (g.vistos[i] >= 1) return;
        g.vistos[i] = Math.hypot(p.x - g.x, p.y - g.y) < 58 ? g.vistos[i] + dt / 0.85 : Math.max(0, g.vistos[i] - dt * 1.2); // hay que quedarse mirando un momento
        if (g.vistos[i] >= 1) { (g.op.sonido || son.visto)(); g.quieto = 0; if (g.mira === i) g.mira = null; }
      });
      g.avanzar(g.vistos.filter((n) => n >= 1).length / g.vistos.length);
    },
    solo(op, k, g) { const n = op.puntos.length; const p = g.pantalla(g.lugarDe(op.puntos[Math.min(n - 1, Math.floor(k * n))])); op.apuntar?.(p.x, p.y); op.cada?.(k); },
    guia: (g) => ({ clase: 'buscar', tecla: ['Espacio'], como: g.op.como || 'Pasa la luz por cada círculo' }),
  },
};
