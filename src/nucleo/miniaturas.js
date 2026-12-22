// Dibuja una foto pequeña de cada herramienta y repuesto para el cinturón.
// Salen todas en una sola hoja y después se recortan: pedirle a la tarjeta gráfica foto por foto demoraba la carga segundo y medio.
import * as THREE from 'three';

const LADO = 112; // pixeles de cada foto

export function crearMiniaturas(renderer, escena, objetos) {
  const lista = Object.entries(objetos); const col = Math.ceil(Math.sqrt(lista.length)); const fil = Math.ceil(lista.length / col);
  renderer.setDrawingBufferSize(col * LADO, fil * LADO, 1); renderer.setScissorTest(true);
  const mini = new THREE.Scene();
  mini.background = new THREE.Color(0xe9eef2);
  mini.environment = escena.environment;
  mini.environmentIntensity = 0.7;
  mini.add(new THREE.HemisphereLight(0xffffff, 0x9aa3aa, 1.6));
  const luz = new THREE.DirectionalLight(0xffffff, 2);
  luz.position.set(2, 3, 4);
  mini.add(luz);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 10);
  const sitio = (i) => [(i % col) * LADO, Math.floor(i / col) * LADO];
  lista.forEach(([, o], i) => {
    const m = new THREE.Mesh(o.geometry, o.material);
    o.geometry.computeBoundingSphere();
    const { center, radius } = o.geometry.boundingSphere;
    m.position.copy(center).negate();
    const g = new THREE.Group();
    g.add(m);
    g.rotation.z = -0.6;
    mini.add(g);
    cam.position.set(radius * 1.2, radius * 1.7, radius * 3.3);
    cam.lookAt(0, 0, 0);
    const [x, y] = sitio(i); const abajo = (fil - 1) * LADO - y; // la tarjeta gráfica cuenta desde abajo
    renderer.setViewport(x, abajo, LADO, LADO); renderer.setScissor(x, abajo, LADO, LADO);
    renderer.render(mini, cam);
    mini.remove(g);
  });
  renderer.setScissorTest(false);
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const [hoja, pinta] = lienzo(col * LADO, fil * LADO); pinta.drawImage(renderer.domElement, 0, 0);
  return Object.fromEntries(lista.map(([id], i) => { const [x, y] = sitio(i); const [una, corta] = lienzo(LADO, LADO); corta.drawImage(hoja, -x, -y); return [id, una.toDataURL('image/png')]; }));
}
