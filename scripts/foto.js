// Solo desarrollo: congela el juego y toma una vista fija para revisar los modelos.
// En la consola: const { foto } = await import('/scripts/foto.js'); foto({ pos: [4, 1.6, 3], mira: [0.5, 0.8, 0] })
import * as THREE from 'three';

export function foto({ pos, mira = [0, 0.8, 0], fov = 40, capo, puerta, ui = false, antes } = {}) {
  const { juego, renderer, escena } = window.__juego; const m = juego.mundo; const cam = juego.camara.cam;
  renderer.setAnimationLoop(null);
  document.getElementById('ui').style.visibility = ui ? '' : 'hidden';
  if (capo !== undefined) m.abrirCapo(capo);
  if (puerta !== undefined) m.abrirPuerta(puerta);
  juego.personaje.mostrar(false);
  antes?.(juego);
  cam.fov = fov; cam.clearViewOffset(); cam.updateProjectionMatrix();
  cam.position.set(...pos); cam.lookAt(new THREE.Vector3(...mira));
  renderer.render(escena, cam);
  return { dibujos: renderer.info.render.calls, triangulos: renderer.info.render.triangles };
}

// Varias vistas en una sola hoja, para comparar ángulos.
export function hoja(vistas, columnas = 2) {
  let l = document.getElementById('hoja');
  if (!l) { l = document.createElement('canvas'); l.id = 'hoja'; l.style.cssText = 'position:fixed;inset:0;z-index:99'; document.body.append(l); }
  l.width = innerWidth; l.height = innerHeight; const x = l.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, l.width, l.height);
  const filas = Math.ceil(vistas.length / columnas); const w = l.width / columnas; const h = l.height / filas;
  const { renderer, juego } = window.__juego; const cam = juego.camara.cam; const aspecto = cam.aspect;
  let r;
  vistas.forEach((v, i) => {
    cam.aspect = w / h; renderer.setSize(w, h, false);
    r = foto(v);
    x.drawImage(renderer.domElement, (i % columnas) * w, Math.floor(i / columnas) * h, w - 3, h - 3);
  });
  renderer.setSize(innerWidth, innerHeight, false); cam.aspect = aspecto; cam.updateProjectionMatrix();
  return r;
}
// Lo mismo, pero con la cámara que usa el juego al enfocar cada pieza.
export async function hojaPiezas(ids, columnas = 3) {
  const { correr } = await import('/scripts/autojuego.js');
  let l = document.getElementById('hoja');
  if (!l) { l = document.createElement('canvas'); l.id = 'hoja'; l.style.cssText = 'position:fixed;inset:0;z-index:99'; document.body.append(l); }
  l.width = innerWidth; l.height = innerHeight; const x = l.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, l.width, l.height);
  const filas = Math.ceil(ids.length / columnas); const w = l.width / columnas; const h = l.height / filas;
  const { renderer, juego, escena } = window.__juego; const cam = juego.camara.cam;
  for (const [i, id] of ids.entries()) {
    juego.enfocar(id); await correr(() => false, 45);
    cam.aspect = w / h; cam.updateProjectionMatrix(); renderer.setSize(w, h, false); renderer.render(escena, cam);
    x.drawImage(renderer.domElement, (i % columnas) * w, Math.floor(i / columnas) * h, w - 3, h - 3);
    x.fillStyle = '#f5b01e'; x.font = '16px sans-serif'; x.fillText(id, (i % columnas) * w + 8, Math.floor(i / columnas) * h + 20);
  }
  renderer.setSize(innerWidth, innerHeight, false); juego.camara.medida(innerWidth, innerHeight);
}
export function sinHoja() { document.getElementById('hoja')?.remove(); }

// Vuelve al juego normal.
export function seguir() {
  const { juego, renderer, cuadro } = window.__juego;
  document.getElementById('ui').style.visibility = '';
  juego.camara.cam.fov = 50; juego.camara.cam.updateProjectionMatrix(); juego.personaje.mostrar(true);
  renderer.setAnimationLoop(cuadro);
}
