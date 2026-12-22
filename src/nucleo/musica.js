// Música: una canción de jazz suena en el menú y las demás ambientan el taller.
// Los .mp3 se dejan en la carpeta raíz del proyecto; si agregas uno, aparece solo.
// Se transmiten una por una: no ocupan memoria ni retrasan la carga del juego.
import { datos } from './guardado.js';

const MENU = 'studiokolomna-jazz-upbeat'; // comienzo del nombre del archivo que suena en el menú
const archivos = import.meta.glob(['/*.mp3', '!/Opening.mp3'], { query: '?url', import: 'default', eager: true }); // Opening.mp3 no se usa

const titulo = (ruta) => ruta.replace(/^\//, '').replace(/\.mp3$/i, '').replace(/^\d+-/, '').replace(/-\d+$/, '').replace(/^welc0mei0-\d+-/, '').replace(/-/g, ' ').replace(/^./, (l) => l.toUpperCase());
const todas = Object.entries(archivos).map(([ruta, url]) => ({ nombre: titulo(ruta.replace(/^\/welc0mei0-\d+-/, '/')), url, menu: ruta.startsWith(`/${MENU}`) }));
const delMenu = todas.find((c) => c.menu);
let lista = todas.filter((c) => !c.menu).sort(() => Math.random() - 0.5);

const audio = new Audio();
audio.preload = 'none';
let modo = null; let bajo = 1; let lista0 = false; let fundido = 0;
export const musica = { actual: null };

const meta = () => (datos.ajustes.silencio ? 0 : datos.ajustes.musica * bajo);

function sonar(c, repetir) {
  if (!c) return;
  musica.actual = c;
  audio.src = c.url; audio.loop = repetir; audio.volume = 0;
  if (lista0) audio.play().catch(() => {});
  clearInterval(fundido);
  fundido = setInterval(() => {
    const d = meta() - audio.volume;
    if (Math.abs(d) < 0.01) { audio.volume = meta(); clearInterval(fundido); } else audio.volume = Math.min(1, Math.max(0, audio.volume + Math.sign(d) * 0.015));
  }, 50);
}

musica.desbloquear = () => { // el navegador exige un clic antes de sonar
  if (lista0) return;
  lista0 = true;
  if (meta() > 0) audio.play().catch(() => {});
};
musica.poner = (m) => {
  if (m === modo) return;
  modo = m;
  if (m === 'menu') sonar(delMenu || lista[0], true); else musica.siguiente();
};
musica.siguiente = () => { lista.push(lista.shift()); sonar(lista[0], false); };
musica.volumen = () => { clearInterval(fundido); audio.volume = meta(); if (meta() > 0 && audio.paused && lista0) audio.play().catch(() => {}); if (meta() === 0) audio.pause(); };
musica.agachar = (si) => { bajo = si ? 0.35 : 1; musica.volumen(); };
musica.pausar = (si) => { if (si) audio.pause(); else if (lista0 && meta() > 0) audio.play().catch(() => {}); };
audio.addEventListener('ended', () => musica.siguiente());
