// Cierre de un trabajo: quiz, estrellas, XP e insignias. En la prueba sin guía, también cuántos llevas resueltos.
import { mezclar } from '../ui/dom.js';
import { son } from '../nucleo/sonido.js';
import { datos } from '../nucleo/guardado.js';
import { avance, resueltos, anotar } from './sinGuia.js';
import { xpDe, reglas, estrellasDe, guardarTrabajo, sumarXp, marcarDia, rachaVigente, darInsignia, anotarPregunta } from './progreso.js';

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
  const base = xpDe(t, p.guiada);
  let xp = base + bien * reglas.quizAcierto;
  const filas = [
    [p.guiada ? 'Trabajo' : 'Trabajo sin guía', `+${base}`],
    [`Quiz: ${bien} de ${preguntas.length}`, `+${bien * reglas.quizAcierto}`],
  ];
  if (!total) { xp += reglas.sinErrores; filas.push(['Sin errores', `+${reglas.sinErrores}`]); }
  if (e.diagnostico) filas.push(['Diagnósticos errados', e.diagnostico]);
  if (e.precision) filas.push(['Errores de herramienta o llenado', e.precision]);
  if (e.orden) filas.push(['Errores de orden', e.orden]);
  if (p.pistas) { xp -= p.pistas * reglas.pista; filas.push([`Pistas: ${p.pistas}`, `−${p.pistas * reglas.pista}`]); }
  xp = Math.max(0, xp);

  const { casos } = juego.ui; const antes = avance(casos);
  guardarTrabajo(p.clave, 1 + (estrellas.precision ? 1 : 0) + (estrellas.orden ? 1 : 0));
  if (!p.guiada && !p.pistas) anotar(p.clave); // con pistas no cuenta: puede volver a salir
  marcarDia();
  const subio = sumarXp(xp);
  const van = resueltos(casos); const seAbre = !antes.abierta && avance(casos).abierta; // seAbre: acabas de terminar el último que faltaba
  if (!p.guiada) filas.push([`Resueltos sin pistas${p.pistas ? ' (este no cuenta)' : ''}`, `${van} de ${antes.total}`]);
  const aviso = seAbre ? ['Terminaste todos los trabajos.', 'Se abrió la prueba sin guía: trabajos al azar para ver cuánto aprendiste.']
    : !p.guiada && van === antes.total && [`¡Resolviste los ${van} sin pistas!`, 'Si sigues, empieza otra vuelta.'];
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
  juego.ui.dialogos.resultado({
    trabajo: t, estrellas, filas, xp, subio, nuevas, aviso, seAbre, prueba: !p.guiada,
    salir: () => juego.menu(), repetir: () => juego.empezar(c, t), otro: () => juego.empezarAlAzar(),
  });
}
