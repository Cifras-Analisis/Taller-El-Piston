// Ayudante mínimo para crear HTML sin framework.
export function h(etiqueta, atributos = {}, ...hijos) {
  const [t, ...clases] = etiqueta.split('.');
  const el = document.createElement(t || 'div');
  if (clases.length) el.className = clases.join(' ');
  for (const [k, v] of Object.entries(atributos || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...hijos.flat(3).filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}

export const vaciar = (el, ...hijos) => { el.replaceChildren(...hijos.flat(3).filter(Boolean)); return el; };

export function mezclar(lista) {
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; }
  return l;
}

const trazo = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const iconos = {
  estrella: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.600-.9z"/></svg>',
  aceite: '<svg viewBox="0 0 48 24" fill="currentColor" aria-hidden="true"><path d="M4 7h5l2 3h14l9-5 2 2-10 12H11L9 12 4 11z"/><path d="M42 11c2 3 3 4 3 5.500a3 3 0 0 1-6 0c0-1.500 1-2.500 3-5.500z"/><path d="M15 5h6v2h-6z"/></svg>',
  temperatura: trazo('<path d="M10 13V5a2 2 0 0 1 4 0v8a4 4 0 1 1-4 0z"/><path d="M12 9v7M17 6h3M17 10h3"/>'),
  bateria: trazo('<rect x="3" y="7" width="18" height="12" rx="1.500"/><path d="M6 7V4h3v3M15 7V4h3v3M6 13h4M14 13h4M16 11v4"/>'),
  calentador: trazo('<path d="M2 14h3c2 0 3-7 6-7 2 0 2.500 7 0 7s-2-7 1-7c3.500 0 4 7 6 7h4"/>'),
  silencio: trazo('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/>'),
  sonido: trazo('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 8a5 5 0 0 1 0 8M20 6a9 9 0 0 1 0 12"/>'),
  ajustes: trazo('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'),
  antes: trazo('<path d="M15 5l-7 7 7 7"/>'),
  despues: trazo('<path d="M9 5l7 7-7 7"/>'),
  volver: trazo('<path d="M20 12H5M11 5.500l-6.500 6.500 6.500 6.500"/>'),
  salir: trazo('<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>'),
  motor: trazo('<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>'),
  cerrar: trazo('<path d="M6 6l12 12M18 6L6 18"/>'),
};
