// Punto de entrada: crea el render, carga los casos y corre el bucle.
import * as THREE from 'three';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import './ui/estilo.css';
import { crearMateriales, precalentar, abrirPrograma, mat } from './nucleo/materiales.js';
import { prenderRayosRapidos, prepararRayos } from './nucleo/rayos.js';
import { actualizarAnimaciones } from './nucleo/animacion.js';
import { crearMiniaturas } from './nucleo/miniaturas.js';
import { Nitidez } from './nucleo/nitidez.js';
import { datos } from './nucleo/guardado.js';
import { iniciarSonido } from './nucleo/sonido.js';
import { musica } from './nucleo/musica.js';
import { Ui } from './ui/ui.js';
import { Juego } from './juego/juego.js';
import { completarCaso } from './juego/pasos.js';
import comunes from './datos/pasos-comunes.json';

// Cada JSON dentro de datos/casos es un caso. Agregar uno no requiere tocar código.
const casos = Object.values(import.meta.glob('./datos/casos/*.json', { eager: true, import: 'default' }))
  .sort((a, b) => a.orden - b.orden).map((c) => completarCaso(c, comunes));

// Deja que se pinte el aviso de carga antes de armar todo
await Promise.race([new Promise((r) => { requestAnimationFrame(() => setTimeout(r)); }), new Promise((r) => { setTimeout(r, 200); })]);

prenderRayosRapidos();
const lienzo = document.getElementById('lienzo');
const media = datos.ajustes.calidad === 'media';
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: media, powerPreference: 'high-performance' });
const tope = Math.min(devicePixelRatio, media ? 1.5 : 1); // nunca más de 1.5
renderer.setPixelRatio(tope);
const nitidez = new Nitidez(renderer, tope);
renderer.toneMapping = media ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
renderer.toneMappingExposure = 1.05;
// Primero lo que está cerca: así no se gastan pixeles en lo que queda tapado. El fondo va de último (renderOrder).
renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id);
// Lo transparente: de atrás hacia adelante. La carrocería desvanecida va al final, encima de letreros y flechas.
const desvanecido = (x) => Number(x.material.userData.fantasma === true);
renderer.setTransparentSort((a, b) => a.groupOrder - b.groupOrder || desvanecido(a) - desvanecido(b) || a.renderOrder - b.renderOrder || b.z - a.z || a.id - b.id);

const escena = new THREE.Scene();
escena.background = new THREE.Color(0x3b4650);
crearMateriales(renderer, escena, datos.ajustes.calidad);
escena.add(new THREE.HemisphereLight(0xf6f8ff, 0x8a8f94, media ? 1.0 : 2.1));
const sol = new THREE.DirectionalLight(0xfff2dc, media ? 1.7 : 1.5);
sol.position.set(4, 9, 5);
escena.add(sol);

await document.fonts.load('700 40px "Barlow Condensed"').catch(() => {}); // para los letreros pintados
const ui = new Ui(document.getElementById('ui'), casos);
const juego = new Juego(escena, lienzo, ui);
ui.minis = crearMiniaturas(renderer, escena, juego.mundo.herramientas);

const contador = document.createElement('output');
contador.className = 'fps';
contador.hidden = !datos.ajustes.fps;
document.body.append(contador);
ui.alAjustar = (que) => {
  if (que === 'calidad') location.reload();
  if (que === 'fps') contador.hidden = !datos.ajustes.fps;
  if (que === 'progreso') juego.menu();
};

const medida = () => { renderer.setDrawingBufferSize(innerWidth, innerHeight, nitidez.valor); juego.camara.medida(innerWidth, innerHeight); };
addEventListener('resize', medida);
medida();

addEventListener('pointerdown', () => { iniciarSonido(); musica.desbloquear(); });
if (location.search === '?app') { iniciarSonido(); musica.desbloquear(); } // en el .exe la música arranca sola

// ---------- Bucle ----------
let antes = performance.now(); let cuadros = 0; let desde = antes; let tiempo = 0; let listo = false;
function cuadro(ahora) {
  const dt = Math.min(0.05, Math.max(0, (ahora - antes) / 1000));
  nitidez.cuadro(ahora - antes); antes = ahora; tiempo += dt;
  actualizarAnimaciones(dt);
  juego.actualizar(dt, tiempo);
  nitidez.empezar(); renderer.render(escena, juego.camara.cam); nitidez.terminar();
  if (porAbrir.length && listo) abrirPrograma(porAbrir);
  cuadros++;
  if (ahora - desde > 500) {
    if (!contador.hidden) contador.textContent = `${Math.round((cuadros * 1000) / (ahora - desde))} FPS · ${renderer.info.render.calls} dibujos · ${(renderer.info.render.triangles / 1000).toFixed(0)}k tri. · nitidez ${nitidez.valor}`;
    cuadros = 0; desde = ahora;
  }
}
const porAbrir = precalentar(renderer, escena, juego.camara.cam, juego.mundo.niebla);
prepararRayos([...Object.values(juego.mundo.piezas).map((p) => p.malla), ...juego.manos.laminas.map((x) => x[1]), ...juego.mundo.interactivos]);
cuadro(antes); // el primer cuadro es el más lento: se hace detrás del aviso de carga
const carga = document.getElementById('carga'); carga.style.opacity = 0; carga.style.pointerEvents = 'none'; setTimeout(() => carga.remove(), 400);
performance.mark('listo'); listo = true; // cuánto tardó en cargar
renderer.setAnimationLoop(cuadro);

// Con la pestaña oculta no se dibuja ni suena nada.
document.addEventListener('visibilitychange', () => {
  const oculta = document.hidden;
  renderer.setAnimationLoop(oculta ? null : cuadro);
  antes = performance.now();
  musica.pausar(oculta);
});

if (import.meta.env.DEV) window.__juego = { juego, renderer, escena, cuadro, datos, nitidez, mat }; // para pruebas
