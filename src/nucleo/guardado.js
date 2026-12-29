// Progreso y ajustes en localStorage.
const CLAVE = 'taller-luv-v1';

const inicial = () => ({
  xp: 0,
  trabajos: {},   // "caso/trabajo": { estrellas, veces }
  insignias: [],
  racha: { dias: 0, ultima: '' },
  preguntas: {},  // "caso/trabajo/n": { bien, mal }
  prueba: { resueltos: [], ultimo: '' }, // trabajos al azar sin guía: ver juego/sinGuia.js
  ajustes: { calidad: 'media', fps: false, musica: 0.35, efectos: 0.7, silencio: false, manos: true, color: true },
});

export const datos = cargar();

function cargar() {
  const base = inicial();
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE));
    if (g) return { ...base, ...g, ajustes: { ...base.ajustes, ...g.ajustes } };
  } catch { /* guardado dañado: se empieza de nuevo */ }
  return base;
}

export function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch { /* sin espacio o modo privado */ }
}

export function borrarProgreso() {
  const { ajustes } = datos;
  Object.assign(datos, inicial(), { ajustes });
  guardar();
}
