// XP, niveles, estrellas, insignias, racha diaria y preguntas de repaso.
import { datos, guardar } from '../nucleo/guardado.js';
import prog from '../datos/progresion.json';

export const reglas = prog.xp;
export const insignias = prog.insignias;

const dia = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function nivel(xp = datos.xp) {
  let i = 0;
  while (i + 1 < prog.niveles.length && xp >= prog.niveles[i + 1].xp) i++;
  const a = prog.niveles[i]; const s = prog.niveles[i + 1];
  return { n: i + 1, nombre: a.nombre, avance: s ? (xp - a.xp) / (s.xp - a.xp) : 1, falta: s ? s.xp - xp : 0 };
}

export function sumarXp(n) {
  const antes = nivel().n;
  datos.xp = Math.max(0, datos.xp + n);
  guardar();
  return nivel().n > antes;
}

// Con guía se gana menos: lo completo se gana en la prueba sin guía.
export const xpDe = (trabajo, guiada) => Math.round(trabajo.xp * (guiada ? reglas.factorConGuia : 1));

// La racha cuenta días en los que terminas un trabajo o un repaso.
export function marcarDia() {
  const hoy = dia();
  if (datos.racha.ultima === hoy) return;
  const ayer = new Date(); ayer.setDate(ayer.getDate() - 1);
  datos.racha.dias = datos.racha.ultima === dia(ayer) ? datos.racha.dias + 1 : 1;
  datos.racha.ultima = hoy;
  guardar();
}

export function rachaVigente() {
  const ayer = new Date(); ayer.setDate(ayer.getDate() - 1);
  return [dia(), dia(ayer)].includes(datos.racha.ultima) ? datos.racha.dias : 0;
}

export function darInsignia(id) {
  if (datos.insignias.includes(id)) return null;
  datos.insignias.push(id);
  guardar();
  return insignias.find((i) => i.id === id);
}

// Estrellas: terminar, precisión (diagnóstico y herramienta) y orden.
export function estrellasDe({ diagnostico, precision, orden }) {
  return { terminado: true, precision: diagnostico === 0 && precision <= 1, orden: orden === 0 };
}

export function guardarTrabajo(clave, estrellas) {
  const t = datos.trabajos[clave] || { estrellas: 0, veces: 0 };
  datos.trabajos[clave] = { estrellas: Math.max(t.estrellas, estrellas), veces: t.veces + 1 };
  guardar();
}

export function anotarPregunta(clave, bien) {
  const p = datos.preguntas[clave] || { bien: 0, mal: 0 };
  p[bien ? 'bien' : 'mal']++;
  datos.preguntas[clave] = p;
  guardar();
}

// Repaso: preguntas de trabajos ya jugados; primero las que más fallas.
export function preguntasRepaso(casos, cuantas = 6) {
  const lista = [];
  for (const c of casos) {
    let jugado = false;
    for (const t of c.trabajos) {
      if (!datos.trabajos[`${c.id}/${t.id}`]) continue;
      jugado = true;
      t.quiz.forEach((q, i) => lista.push({ ...q, clave: `${c.id}/${t.id}/${i}` }));
    }
    if (jugado) c.quizGeneral.forEach((q, i) => lista.push({ ...q, clave: `${c.id}/general/${i}` }));
  }
  const peso = (q) => { const p = datos.preguntas[q.clave] || { bien: 0, mal: 0 }; return p.mal * 2 - p.bien + Math.random(); };
  return lista.map((q) => [peso(q), q]).sort((a, b) => b[0] - a[0]).slice(0, cuantas).map((x) => x[1]);
}
