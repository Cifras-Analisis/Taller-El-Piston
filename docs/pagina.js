// El reto de la página: clientes y causas del juego. No guarda ni envía nada.
(() => {
  const CLIENTES = [
    { quien: 'Don Nelson', dice: 'No humea, no suena, no gotea. Pero anda como si fuera sin turbo. Ya me cotizaron un turbo nuevo y casi lloro.', causas: ['Turbo dañado', 'Manguera del compensador dañada', 'Filtro de aire tapado'], es: 1, por: 'El turbo sopla, pero no hay fuerza ni humo: es la manguerita que le avisa a la bomba cuánto aire hay.', gracias: '¿Una manguerita? ¡Le debo un almuerzo!' },
    { quien: 'Don Teófilo', dice: 'Le doy llave y hace «clic». Las luces alumbran duro y el pito suena. La he prendido empujada toda la semana.', causas: ['Batería vencida', 'Alternador que no carga', 'Motor de arranque dañado'], es: 2, por: 'Si las luces alumbran duro, la batería está buena. Solo suena un clic: es el arranque.', gracias: '¡Se acabaron las empujadas! Mi espalda le agradece.' },
    { quien: 'Don Libardo', dice: 'Le echo un cuarto de aceite cada semana y no gotea ni una gota. Eso sí, cuando acelero sale un humo azul que da pena.', causas: ['Turbo que bota aceite', 'Empaque de la tapa de válvulas', 'Colador de la bomba tapado'], es: 0, por: 'Humo azul y el nivel baja sin gotear al piso: el aceite se está quemando por el turbo.', gracias: '¡Sin humo! Y yo ya estaba vendiendo la vaca para reparar el motor.' },
    { quien: 'Don Gustavo', dice: 'Cada dos días le falta agua y no le veo fuga por ningún lado. Eso sí, alrededor de la tapa del radiador queda como una costra verde.', causas: ['Bomba de agua', 'Termostato pegado', 'Tapa del radiador'], es: 2, por: 'Bota líquido por arriba y no aguanta presión: es la tapa, la pieza más barata.', gracias: '¡Una tapa! Y ya me habían cotizado la culata.' },
    { quien: 'Don Misael', dice: 'Se me quedó prendida la baterita del tablero. De noche las luces se van poniendo amarillas. Ya le puse batería nueva y sigue igual.', causas: ['Bornes sulfatados', 'Alternador que no carga', 'Calentadores quemados'], es: 1, por: 'El bombillo de la batería queda prendido andando: el alternador no está cargando.', gracias: '¡Se apagó la baterita! Hasta las luces alumbran más.' },
  ];
  const o = document.querySelector('.orden'), quien = o.querySelector('.quien'), dice = o.querySelector('blockquote'), cuenta = o.querySelector('.cuenta'), causas = o.querySelector('.causas');
  let n = 0, bien = 0;
  const crear = (tag, clase, texto) => { const e = document.createElement(tag); if (clase) e.className = clase; if (texto) e.textContent = texto; return e; };
  function sigue(texto) {
    const b = crear('button', 'sigue', texto); b.type = 'button';
    b.onclick = () => { n++; if (n >= CLIENTES.length) { n = 0; bien = 0; } mostrar(); causas.querySelector('button').focus({ preventScroll: true }); };
    return b;
  }
  function mostrar() {
    const c = CLIENTES[n]; quien.textContent = c.quien; dice.textContent = `«${c.dice}»`; cuenta.textContent = `Cliente ${n + 1} de ${CLIENTES.length}. Aciertos: ${bien}`;
    const nota = crear('div', 'dice'); nota.setAttribute('role', 'status');
    const botones = c.causas.map((t, i) => { const b = crear('button', '', t); b.type = 'button'; b.onclick = () => {
      const si = i === c.es; if (si) bien++;
      botones.forEach((x, k) => { x.disabled = true; if (k === c.es) x.dataset.r = 'bien'; else if (k === i) x.dataset.r = 'mal'; });
      cuenta.textContent = `Cliente ${n + 1} de ${CLIENTES.length}. Aciertos: ${bien}`;
      nota.append(crear('b', '', si ? '¡Eso es!' : `Era otra cosa: ${c.causas[c.es].toLowerCase()}.`), c.por, crear('b', '', `${c.quien}: «${c.gracias}»`));
      const s = sigue(n + 1 < CLIENTES.length ? 'Siguiente cliente' : `Acertaste ${bien} de ${CLIENTES.length}. Empezar otra vez`); causas.append(s); s.focus({ preventScroll: true });
    }; return b; });
    causas.replaceChildren(...botones, nota);
  }
  mostrar();
})();
