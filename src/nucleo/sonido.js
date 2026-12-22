// Efectos de sonido generados por código (Web Audio). Sin archivos.
import { datos } from './guardado.js';

let ctx = null; let salida = null; let ruido = null; let motor = null; let via = null;

export function iniciarSonido() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  ctx = new AudioContext();
  salida = ctx.createGain();
  salida.connect(ctx.destination);
  ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = ruido.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  volumenEfectos();
}

export function volumenEfectos() {
  if (salida) salida.gain.value = datos.ajustes.silencio ? 0 : datos.ajustes.efectos;
}

function tono(f1, f2, dur, tipo = 'sine', vol = 0.2, cuando = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + cuando;
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(salida); o.start(t); o.stop(t + dur);
}

function soplo(dur, frec, vol = 0.2, cuando = 0, q = 1) {
  if (!ctx) return;
  const t = ctx.currentTime + cuando;
  const s = ctx.createBufferSource(); s.buffer = ruido; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = frec; f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(salida); s.start(t); s.stop(t + dur);
}

let zumba = null;
export const son = {
  clic: () => tono(620, 520, 0.05, 'triangle', 0.12),
  tomar: () => { soplo(0.09, 2600, 0.25, 0, 3); tono(1500, 900, 0.08, 'triangle', 0.08); },
  metal: () => { tono(2100, 1700, 0.18, 'triangle', 0.1); soplo(0.05, 4200, 0.2); },
  // Movimientos a mano: cada uno suena un instante, al ritmo del que mueve
  tic: () => soplo(0.025, 3600, 0.3, 0, 4),
  rosca: () => soplo(0.05, 1700, 0.2, 0, 2.5),
  torque: () => { soplo(0.03, 2600, 0.6, 0, 5); tono(1500, 700, 0.06, 'square', 0.1); },
  roza: () => soplo(0.07, 900, 0.13, 0, 1),
  zafar: () => { tono(170, 70, 0.13, 'triangle', 0.32); soplo(0.06, 1200, 0.32, 0, 1.5); },
  frota: () => soplo(0.15, 1300 + Math.random() * 600, 0.17, 0, 0.8),
  rocia: () => soplo(0.16, 4200, 0.12, 0, 0.7),
  bomba: () => { soplo(0.18, 480, 0.3, 0, 1.2); tono(230, 150, 0.12, 'triangle', 0.12); },
  visto: () => tono(880, 1180, 0.09, 'triangle', 0.1),
  lejos: () => { tono(430, 330, 0.12, 'triangle', 0.16); tono(430, 330, 0.12, 'triangle', 0.12, 0.16); }, // no lo alcanzas desde aquí
  toc: () => { tono(520, 260, 0.05, 'triangle', 0.25); soplo(0.03, 2300, 0.25, 0, 3); },
  cinta: () => soplo(0.13, 2900, 0.2, 0, 1.4),
  vierte: (f = 0.5) => { soplo(0.34, 620 + f * 380, 0.1 + f * 0.13, 0, 0.9); tono(190 + Math.random() * 70, 300 + f * 90, 0.12, 'sine', 0.05 + f * 0.05); }, // líquido que cae al embudo. f: cuánto sale
  glu: (cuando = 0) => { tono(170, 420, 0.13, 'sine', 0.24, cuando); soplo(0.09, 460, 0.14, cuando, 1.6); },
  // Motor del elevador: suena mientras lo dejas oprimido
  zumbido(si) {
    if (!si) { if (zumba) { zumba.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); zumba.o.forEach((o) => o.stop(ctx.currentTime + 0.4)); zumba = null; } return; }
    if (!ctx || zumba) return;
    const g = ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(0.13, ctx.currentTime, 0.06); g.connect(salida);
    zumba = { g, o: [['sawtooth', 96, 1], ['square', 191, 0.22]].map(([tipo, f, v]) => { const o = ctx.createOscillator(); const k = ctx.createGain(); o.type = tipo; o.frequency.value = f; k.gain.value = v; o.connect(k).connect(g); o.start(); return o; }) };
  },
  ratchet: (seg = 0.9) => { for (let t = 0; t < seg; t += 0.055) if (t % 0.44 < 0.28) soplo(0.025, 3600, 0.3, t, 4); },
  limpiar: (seg = 1) => { for (let t = 0; t < seg; t += 0.24) soplo(0.2, 1500 + (t * 700) % 500, 0.14, t, 0.8); },
  chorro: (seg = 2.4) => soplo(seg, 700, 0.35, 0, 0.7),
  elevador: (seg = 2.6) => { tono(92, 104, seg, 'sawtooth', 0.13); tono(184, 206, seg, 'square', 0.03); tono(300, 180, 0.15, 'square', 0.1, seg); },
  error: () => { tono(230, 170, 0.16, 'square', 0.08); tono(180, 130, 0.22, 'square', 0.08, 0.13); },
  bien: () => { tono(660, 660, 0.12, 'triangle', 0.14); tono(990, 990, 0.2, 'triangle', 0.14, 0.09); },
  logro: () => [523, 659, 784, 1047].forEach((f, i) => tono(f, f, 0.32, 'triangle', 0.15, i * 0.11)),
  // Un golpe del motor de arranque; se repite mientras sostienes la llave. seg: cuánto lleva girando
  arranque(tipo, seg = 0) {
    if (tipo === 'clic') { tono(900, 300, 0.05, 'square', 0.18); soplo(0.03, 2500, 0.3); } else if (tipo === 'lento') tono(Math.max(46, 80 - seg * 13), 42, 0.3, 'sawtooth', 0.22); else tono(120, 85, 0.13, 'sawtooth', 0.2);
  },
  // Ruidos de falla mientras el motor trabaja
  sintoma(id, seg = 4) {
    if (id === 'chillido') for (let t = 0.1; t < seg; t += 0.5) tono(2300 + Math.random() * 300, 1900, 0.46, 'sawtooth', 0.07, t);
    if (id === 'golpeteo') for (let t = 0; t < seg; t += 0.12) { tono(2600, 1500, 0.03, 'square', 0.1, t); soplo(0.02, 4200, 0.25, t, 5); }
    if (id === 'silbido') for (let t = 0.1; t < seg; t += 1.2) { soplo(1.1, 3200, 0.45, t, 9); soplo(1.1, 900, 0.2, t, 1); }
    if (id === 'roce') for (let t = 0; t < seg; t += 0.17) soplo(0.09, 500, 0.6, t, 3);
  },
  puerta(cierra) { if (cierra) { tono(130, 60, 0.12, 'sine', 0.5); soplo(0.07, 420, 0.7); } else { soplo(0.03, 2600, 0.3, 0, 4); soplo(0.12, 700, 0.18, 0.05); } },
  contacto: () => { soplo(0.02, 3200, 0.35, 0, 5); tono(1150, 1150, 0.5, 'sine', 0.05, 0.08); },
  pito: () => { for (const t of [0, 0.42]) { tono(392, 392, 0.34, 'sawtooth', 0.16, t); tono(494, 494, 0.34, 'sawtooth', 0.13, t); } },
  capo: () => { soplo(0.05, 1800, 0.3, 0, 3); tono(190, 90, 0.16, 'triangle', 0.25, 0.04); },
  // Ruido de las llantas y el viento: 0 quieto, 1 rápido
  rodar(v) {
    if (!ctx) return;
    if (!via) {
      const s = ctx.createBufferSource(); s.buffer = ruido; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.5; const g = ctx.createGain(); g.gain.value = 0;
      s.connect(f).connect(g).connect(salida); s.start(); via = { f, g };
    }
    via.g.gain.setTargetAtTime(v * 0.22, ctx.currentTime, 0.15); via.f.frequency.setTargetAtTime(220 + v * 520, ctx.currentTime, 0.15);
  },
  // Acelera el motor: 0 mínima, 1 a fondo. El turbo silba al subir.
  vueltas(r) {
    if (!motor) return;
    const t = ctx.currentTime;
    motor.s.playbackRate.setTargetAtTime(0.84 + r * 1.35, t, 0.06);
    motor.lp.frequency.setTargetAtTime(1100 + r * 2600, t, 0.08);
    motor.turbo.frequency.setTargetAtTime(1300 + r * 3400, t, 0.12); motor.gt.gain.setTargetAtTime(0.022 * r * r, t, 0.12);
  },
  // Diésel en mínima: golpeteo de 4 cilindros
  motor(si) {
    if (!ctx) return;
    if (!si) {
      if (motor) { motor.g.gain.setTargetAtTime(0, ctx.currentTime, 0.15); motor.s.stop(ctx.currentTime + 0.7); motor.turbo.stop(ctx.currentTime + 0.7); motor = null; }
      return;
    }
    if (motor) return;
    const R = ctx.sampleRate; const b = ctx.createBuffer(1, R, R); const d = b.getChannelData(0);
    const golpes = 26;
    for (let i = 0; i < R; i++) {
      const fase = ((i / R) * golpes) % 1; const n = Math.floor((i / R) * golpes);
      const f = 1 + 0.25 * Math.sin(n * 1.57);
      d[i] = f * (Math.exp(-fase * 9) * (Math.random() * 2 - 1) * 0.5 + Math.sin(fase * Math.PI * 2) * 0.42 * Math.exp(-fase * 2));
    }
    const s = ctx.createBufferSource(); s.buffer = b; s.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500;
    const g = ctx.createGain(); g.gain.value = 0;
    g.gain.setTargetAtTime(0.5, ctx.currentTime, 0.12);
    const turbo = ctx.createOscillator(); turbo.type = 'sine'; turbo.frequency.value = 1300;
    const gt = ctx.createGain(); gt.gain.value = 0;
    turbo.connect(gt).connect(g); turbo.start();
    s.connect(lp).connect(g).connect(salida); s.start();
    motor = { s, g, lp, turbo, gt };
  },
};
