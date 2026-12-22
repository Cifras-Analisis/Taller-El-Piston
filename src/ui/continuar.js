// Botón de seguir: todo texto se pasa con un clic en él o con la barra Espacio, nunca solo.
import { h } from './dom.js';
import { son } from '../nucleo/sonido.js';

const RESPIRO = 350; // ms: un toque que venía de antes no se salta el texto

export function seguir(texto, fn, clase = 'principal') {
  const b = h(`button.${clase}`, { type: 'button', 'data-seguir': true, onclick: () => { son.clic(); fn(); } }, texto, h('kbd', {}, 'Espacio'));
  b.nacio = performance.now();
  return b;
}

// El que está a la vista. Si hay una ventana abierta, solo cuenta lo que está dentro de ella.
const aLaVista = () => {
  const ventana = document.querySelector('.capa:not([hidden])');
  return [...(ventana || document).querySelectorAll('[data-seguir]')].filter((b) => b.offsetParent).pop();
};

addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.ctrlKey || e.altKey || e.metaKey) return;
  const b = aLaVista(); const foco = document.activeElement;
  if (!b || (foco !== b && foco?.matches?.('button, input, select, summary') && foco.closest('.dialogo'))) return; // la tecla es de ese control
  e.preventDefault(); e.stopPropagation();
  if (!e.repeat && performance.now() - b.nacio > RESPIRO) b.click();
}, true);

// Lo que tocas con el ratón no se queda con el teclado: así Espacio sigue siendo para continuar.
let raton = false;
addEventListener('pointerdown', () => { raton = true; }, true);
addEventListener('keydown', () => { raton = false; }, true);
for (const cuando of ['click', 'change']) {
  addEventListener(cuando, () => {
    const c = document.activeElement;
    if (!raton || !c?.matches?.('button, input, select, summary') || (cuando === 'click' && c.matches('select'))) return;
    const ventana = c.closest('.dialogo');
    if (ventana) ventana.focus({ preventScroll: true }); else c.blur();
  });
}
