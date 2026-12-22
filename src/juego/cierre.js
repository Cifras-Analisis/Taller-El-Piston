// Cierre de un trabajo: quiz, estrellas, XP e insignias.
import { mezclar } from '../ui/dom.js';
import { son } from '../nucleo/sonido.js';
import { datos } from '../nucleo/guardado.js';
import { reglas, estrellasDe, guardarTrabajo, sumarXp, marcarDia, rachaVigente, darInsignia, anotarPregunta } from './progreso.js';

export async function cerrarTrabajo(juego) {
  const p = juego.partida; const { trabajo: t, caso: c, errores: e } = p;
  juego.alejar();
  const preguntas = [
    ...t.quiz.map((q, i) => ({ ...q, clave: `${c.id}/${t.id}/${i}` })),
    ...mezclar(c.quizGeneral.map((q, i) => ({ ...q, clave: `${c.id}/general/${i}` }))).slice(0, 1),
  ];
  const bien = await juego.ui.dialogos.quiz('Quiz', preguntas, (q, ok) => anotarPregunta(q.clave, ok));
  if (juego.partida !== p) return;

  const estrellas = estrellasDe(e);
  const total = e.diagnostico + e.precision + e.orden;
  const base = Math.round(t.xp * (p.modo === 'aprendiz' ? reglas.factorAprendiz : 1));
  let xp = base + bien * reglas.quizAcierto;
  const filas = [
    [p.modo === 'aprendiz' ? 'Trabajo (modo aprendiz)' : 'Trabajo', `+${base}`],
    [`Quiz: ${bien} de ${preguntas.length}`, `+${bien * reglas.quizAcierto}`],
  ];
  if (!total) { xp += reglas.sinErrores; filas.push(['Sin errores', `+${reglas.sinErrores}`]); }
  if (e.diagnostico) filas.push(['Diagnósticos errados', e.diagnostico]);
  if (e.precision) filas.push(['Errores de herramienta o llenado', e.precision]);
  if (e.orden) filas.push(['Errores de orden', e.orden]);
  if (p.pistas) { xp -= p.pistas * reglas.pista; filas.push([`Pistas: ${p.pistas}`, `−${p.pistas * reglas.pista}`]); }
  xp = Math.max(0, xp);

  guardarTrabajo(p.clave, 1 + (estrellas.precision ? 1 : 0) + (estrellas.orden ? 1 : 0));
  marcarDia();
  const subio = sumarXp(xp);
  const nuevas = [
    darInsignia('primera'),
    e.diagnostico === 0 && darInsignia('ojo'),
    total === 0 && p.pistas === 0 && darInsignia('limpio'),
    p.nivelPerfecto && darInsignia('varilla'),
    t.id === 'llanta' && darInsignia('llanta'),
    t.id === 'reten' && darInsignia('caja'),
    bien === preguntas.length && darInsignia('quiz'),
    rachaVigente() >= 3 && darInsignia('racha3'),
    c.trabajos.every((x) => datos.trabajos[`${c.id}/${x.id}`]) && darInsignia(c.id),
  ].filter(Boolean);
  son.logro();
  juego.ui.dialogos.resultado({ trabajo: t, estrellas, filas, xp, subio, nuevas, repetir: () => juego.empezar(c, t, p.modo), salir: () => juego.menu() });
}
