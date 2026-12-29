// Menú principal: casos, prueba sin guía, repaso, insignias y guías.
import { h, vaciar, iconos } from './dom.js';
import { verInsignias } from './ajustes.js';
import { datos } from '../nucleo/guardado.js';
import { nivel, rachaVigente, preguntasRepaso, anotarPregunta, sumarXp, xpDe, marcarDia, darInsignia, reglas } from '../juego/progreso.js';
import { avance, resueltos } from '../juego/sinGuia.js';
import { son } from '../nucleo/sonido.js';
import { abrirGuiaMotor } from '../juego/guiaMotor.js';
import { verFotos } from './fotos.js';
import { verMedidas } from './lectura.js';
import { verGrados } from './grados.js';
import progresion from '../datos/progresion.json';
import sistemas from '../datos/sistemas.json';

export function crearMenu(ui, raiz) {
  const n = nivel();
  const racha = rachaVigente();
  const estrellas = (k) => h('span.puntaje', { role: 'img', 'aria-label': `${k} de 3 estrellas` }, [1, 2, 3].map((i) => h(i <= k ? 'i.si' : 'i', { html: iconos.estrella })));
  const pulsa = (fn) => () => { son.clic(); fn(); };

  const repaso = async () => {
    const lista = preguntasRepaso(ui.casos);
    if (!lista.length) { ui.dialogos.mensaje('Repaso', 'Termina tu primer trabajo y aquí aparecerán sus preguntas.'); return; }
    const bien = await ui.dialogos.quiz('Repaso', lista, (q, ok) => anotarPregunta(q.clave, ok));
    marcarDia();
    sumarXp(bien * reglas.repasoAcierto);
    if (rachaVigente() >= 3) darInsignia('racha3');
    crearMenu(ui, raiz);
    ui.dialogos.mensaje(`${bien} de ${lista.length}`, `Ganaste ${bien * reglas.repasoAcierto} XP. Las que fallaste vuelven a salir primero.`);
  };

  const verCircuito = async (id) => { vaciar(raiz); await ui.juego.verFlujo(id); ui.juego.menu(); };
  const hechos = (c) => c.trabajos.filter((t) => datos.trabajos[`${c.id}/${t.id}`]).length;
  const abierto = ui.casoAbierto || (ui.casos.find((c) => hechos(c) < c.trabajos.length) || ui.casos[0]).id;
  const guia = (texto, fn) => h('button.secundario', { type: 'button', onclick: pulsa(fn) }, texto);

  // Se abre al terminar todos los trabajos. Mientras tanto va al final y dice cuánto falta; después, de primera.
  const { van, total, abierta } = avance(ui.casos); const listos = resueltos(ui.casos);
  const prueba = h(abierta ? 'div.sinGuia.abierta' : 'div.sinGuia', {}, h('h3', {}, 'Prueba sin guía'),
    h('p', {}, 'Sale un trabajo al azar y nadie te señala los pasos: tú decides qué revisar, con qué herramienta y en qué orden. Si te atascas puedes pedir una pista, pero ese trabajo no cuenta.'),
    h('div.progreso', {}, h('i', { style: `width:${((abierta ? listos : van) / total) * 100}%` })),
    h('p.tenue', {}, !abierta ? `Se abre cuando termines los ${total} trabajos. Llevas ${van}.` : listos < total ? `Resueltos sin pistas: ${listos} de ${total}.` : `¡Resolviste los ${total} sin pistas! Si sigues, empieza otra vuelta.`),
    abierta && h('button.principal', { type: 'button', onclick: pulsa(() => ui.juego.empezarAlAzar()) }, 'Empezar uno al azar'));

  vaciar(raiz, h('main.menu', {},
    h('header', {}, h('h1', {}, 'Taller El Pistón'), h('p', {}, 'Aprende mecánica con una Luv 2002 y su motor 4JB1T')),
    h('div.perfil', {},
      h('div', {}, h('strong', {}, `Nivel ${n.n}: ${n.nombre}`), h('span', {}, n.falta ? `${datos.xp} XP · faltan ${n.falta}` : `${datos.xp} XP`)),
      h('div.progreso', {}, h('i', { style: `width:${n.avance * 100}%` })),
      racha > 0 && h('p.tenue', {}, `Racha: ${racha} ${racha === 1 ? 'día' : 'días'}`)),
    abierta && prueba,
    h('div.casos', {}, ui.casos.map((c) => h('details.caso', { name: 'caso', open: c.id === abierto, ontoggle: (e) => { if (e.currentTarget.open) ui.casoAbierto = c.id; } },
      h('summary', {}, h('strong', {}, `${c.orden}. ${c.titulo}`), h('span', {}, `${hechos(c)} de ${c.trabajos.length}`), h('small', {}, c.subtitulo)),
      h('ul.trabajos', {}, c.trabajos.map((t) => h('li', {}, h('button', { type: 'button', onclick: pulsa(() => ui.juego.empezar(c, t)) },
        h('strong', {}, t.titulo), h('span', {}, `${['Fácil', 'Intermedio', 'Difícil'][t.dificultad - 1]} · ${xpDe(t, true)} XP`), estrellas(datos.trabajos[`${c.id}/${t.id}`]?.estrellas || 0)))))))),
    !abierta && prueba,
    h('div', {}, h('h3', {}, 'Circuitos animados'), h('div.circuitos', {}, Object.entries(sistemas).map(([id, s]) => guia(s.corto, () => verCircuito(id))))),
    h('div', {}, h('h3', {}, 'Para consultar'), h('nav', {}, guia('Fotos de piezas reales', () => verFotos(ui.dialogos)), guia('Medidas del carro', () => verMedidas(ui.dialogos)), guia('Los números del aceite', () => verGrados(ui.dialogos)), guia('¿Cómo se saca el motor?', () => abrirGuiaMotor(ui)))),
    h('nav', {}, guia('Repaso', repaso), guia(`Insignias ${datos.insignias.length}/${progresion.insignias.length}`, () => verInsignias(ui.dialogos)))));
}
