// Avisos pintados del taller. Se dibujan una vez en un solo lienzo y comparten material.
import * as THREE from 'three';
import { mat } from '../nucleo/materiales.js';
import { lamina } from '../nucleo/constructor.js';
import { doblar } from './camino.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const F = '"Barlow Condensed", "Arial Narrow", sans-serif';
const ALTO = 1800;
// nombre: [x, y, ancho, alto] dentro del lienzo de 1024 × 1800
const ZONAS = {
  taller: [0, 0, 1024, 200],
  aviso: [0, 200, 420, 200],
  luv: [420, 200, 300, 82],
  placa: [420, 290, 300, 140],
  piezas: [720, 200, 304, 70],
  repuestos: [720, 280, 304, 70],
  caneca: [720, 360, 304, 90],
  via: [0, 402, 420, 110],
  bidon: [720, 452, 304, 60],
  chevrolet: [0, 520, 520, 68],
  isuzu: [530, 520, 240, 60],
  dieselturbo: [780, 520, 244, 110],
  warning: [0, 600, 520, 70],
  bateria: [530, 590, 240, 130],
  atencion: [780, 640, 244, 90],
  fachada: [0, 740, 1024, 200],
  anuncio: [0, 950, 512, 216],
  limite: [530, 950, 160, 160],
  curva: [710, 950, 160, 160],
  flota: [0, 1180, 700, 70],
  espalda: [710, 1130, 300, 140],
  metodo: [0, 1290, 400, 500],
  calendario: [410, 1290, 300, 380],
  nivel: [730, 1290, 220, 240],
};

export function crearLetreros() {
  const lienzo = document.createElement('canvas');
  lienzo.width = 1024; lienzo.height = ALTO;
  const x = lienzo.getContext('2d');
  const caja = (n, fondo) => { const [a, b, w, h] = ZONAS[n]; x.fillStyle = fondo; x.fillRect(a, b, w, h); return [a, b, w, h]; };
  const texto = (t, px, py, tam, col, peso = 700, max) => { x.font = `${peso} ${tam}px ${F}`; x.fillStyle = col; x.fillText(t, px, py, max); };
  x.textAlign = 'center'; x.textBaseline = 'middle';

  let [a, b, w, h] = caja('taller', '#f3f5f3');
  x.fillStyle = '#c4301f'; x.fillRect(a, b + h - 34, w, 34);
  texto('TALLER EL PISTÓN', a + w / 2 + 5, b + 82, 138, '#f2ae1c', 700, 980);
  texto('TALLER EL PISTÓN', a + w / 2, b + 77, 138, '#1f4e8c', 700, 980);
  texto('MECÁNICA DIÉSEL  ·  LUV  ·  INYECCIÓN  ·  SUSPENSIÓN', a + w / 2, b + h - 16, 28, '#ffffff', 600);

  [a, b, w, h] = caja('aviso', '#f2ae1c');
  x.strokeStyle = '#1c232a'; x.lineWidth = 8; x.strokeRect(a + 10, b + 10, w - 20, h - 20);
  texto('NADIE DEBAJO', a + w / 2, b + 66, 62, '#1c232a');
  texto('SI EL ELEVADOR SE MUEVE', a + w / 2, b + 122, 36, '#1c232a', 700);
  texto('Seguros puestos siempre', a + w / 2, b + 160, 27, '#1c232a', 600);

  // Emblemas sin fondo: la pintura se ve detrás
  const zona = (n) => ZONAS[n];
  [a, b, w, h] = zona('luv');
  x.save(); x.translate(a + w / 2, b + h / 2 + 2); x.transform(1.95, 0, -0.25, 1, 0, 0); texto('LUV', 0, 0, 88, '#1b2025'); x.restore();
  [a, b, w, h] = zona('chevrolet'); texto('C H E V R O L E T', a + w / 2, b + h / 2 + 2, 62, '#5b6268', 700, w - 10);
  [a, b, w, h] = zona('isuzu'); texto('ISUZU', a + w / 2, b + h / 2 + 2, 58, '#7f878d');
  [a, b, w, h] = caja('dieselturbo', '#14171a');
  x.strokeStyle = '#8f979d'; x.lineWidth = 3; x.strokeRect(a + 5, b + 5, w - 10, h - 10);
  texto('DIESEL', a + w / 2, b + 36, 46, '#dfe4e7'); texto('TURBO', a + w / 2, b + 78, 46, '#dfe4e7');
  [a, b, w, h] = zona('warning'); x.strokeStyle = '#565d63'; x.lineWidth = 4; x.strokeRect(a + 4, b + 6, w - 8, h - 12); texto('WARNING - FAN  ↑', a + w / 2, b + h / 2 + 3, 52, '#636a70');
  [a, b, w, h] = caja('bateria', '#2f8f45');
  x.fillStyle = '#153f20'; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(a + i * 34 - 20, b + h); x.lineTo(a + i * 34 + 10, b + h); x.lineTo(a + i * 34 + 60, b); x.lineTo(a + i * 34 + 46, b); x.fill(); }
  texto('BATERÍA', a + w / 2, b + 48, 60, '#f3f5f3'); texto('12 V', a + w / 2, b + 98, 48, '#f2ae1c');
  [a, b, w, h] = caja('atencion', '#f5d020'); texto('ATENCIÓN', a + w / 2, b + 30, 46, '#c4301f'); texto('No abra la tapa en caliente', a + w / 2, b + 68, 24, '#1c232a', 700, w - 14);
  [a, b, w, h] = caja('fachada', '#1f4e8c');
  x.fillStyle = '#c4301f'; x.fillRect(a, b + h - 30, w, 30);
  texto('TALLER EL PISTÓN', a + w / 2, b + 84, 142, '#f5b01e', 700, 980); texto('DIÉSEL  ·  LUV  ·  FRENOS  ·  SUSPENSIÓN', a + w / 2, b + h - 13, 26, '#ffffff', 600);
  [a, b, w, h] = caja('anuncio', '#f5b01e');
  x.strokeStyle = '#1c232a'; x.lineWidth = 7; x.strokeRect(a + 9, b + 9, w - 18, h - 18);
  texto('TALLER EL PISTÓN', a + w / 2, b + 74, 78, '#1f4e8c', 700, 470); texto('A 130 m, a la derecha', a + w / 2, b + 152, 52, '#b92d1c', 700, 460);
  // Señales de tránsito (sin fondo: solo se ve la figura)
  [a, b] = zona('limite'); x.fillStyle = '#f7f7f5'; x.beginPath(); x.arc(a + 80, b + 80, 72, 0, 7); x.fill(); x.lineWidth = 15; x.strokeStyle = '#c4301f'; x.beginPath(); x.arc(a + 80, b + 80, 66, 0, 7); x.stroke(); texto('60', a + 80, b + 86, 82, '#1c232a');
  [a, b] = zona('curva'); x.save(); x.translate(a + 80, b + 80); x.rotate(Math.PI / 4); x.fillStyle = '#f5c518'; x.fillRect(-52, -52, 104, 104); x.lineWidth = 6; x.strokeStyle = '#1c232a'; x.strokeRect(-45, -45, 90, 90); x.restore();
  x.lineWidth = 12; x.lineCap = 'round'; x.beginPath(); x.moveTo(a + 66, b + 112); x.lineTo(a + 66, b + 84); x.quadraticCurveTo(a + 66, b + 62, a + 90, b + 56); x.stroke(); x.fillStyle = '#1c232a'; x.beginPath(); x.moveTo(a + 112, b + 50); x.lineTo(a + 86, b + 38); x.lineTo(a + 92, b + 72); x.fill();
  [a, b, w, h] = zona('flota'); texto('FLOTA  EL  CÓNDOR', a + w / 2, b + h / 2 + 3, 66, '#1f4e8c', 700, w - 20);
  [a, b, w, h] = zona('espalda'); texto('TALLER', a + w / 2, b + 36, 50, '#173c6d'); texto('EL PISTÓN', a + w / 2, b + 94, 72, '#173c6d', 700, w - 8);
  [a, b, w, h] = caja('placa', '#f5c518');
  x.strokeStyle = '#1c232a'; x.lineWidth = 6; x.strokeRect(a + 5, b + 5, w - 10, h - 10);
  texto('LUV·002', a + w / 2, b + 62, 84, '#1c232a', 700, 270);
  texto('BOYACÁ', a + w / 2, b + 116, 26, '#1c232a', 700);
  [a, b, w, h] = caja('piezas', '#1f4e8c');
  texto('HERRAMIENTAS', a + w / 2, b + h / 2 + 3, 50, '#ffffff');
  [a, b, w, h] = caja('repuestos', '#1f4e8c');
  texto('REPUESTOS', a + w / 2, b + h / 2 + 3, 50, '#ffffff');
  [a, b, w, h] = caja('caneca', '#f3f5f3');
  texto('ACEITE USADO', a + w / 2, b + 32, 44, '#c4301f');
  texto('no va al sifón', a + w / 2, b + 68, 28, '#1c232a', 600);

  [a, b, w, h] = caja('via', '#1f7a45');
  x.strokeStyle = '#f3f5f3'; x.lineWidth = 5; x.strokeRect(a + 6, b + 6, w - 12, h - 12);
  texto('TUNJA  42', a + w / 2, b + 38, 44, '#f3f5f3');
  texto('BOGOTÁ  98', a + w / 2, b + 79, 44, '#f3f5f3');
  [a, b, w, h] = caja('bidon', '#f3f5f3');
  texto('REFRIGERANTE USADO', a + w / 2, b + h / 2 + 2, 34, '#1f7a45', 700, 290);

  // Rayas del depósito de refrigerante
  [a, b, w] = zona('nivel'); x.fillStyle = '#17231f';
  for (const [y, t] of [[40, 'MÁX'], [203, 'MÍN']]) { x.fillRect(a + 22, b + y - 4, w - 44, 8); texto(t, a + w / 2, b + y - 21, 34, '#17231f', 700); }

  // Afiche del método: el mismo orden en que se trabaja en el juego
  [a, b, w, h] = caja('metodo', '#f7f4ea');
  x.fillStyle = '#1f4e8c'; x.fillRect(a, b, w, 84); texto('ASÍ TRABAJAMOS', a + w / 2, b + 45, 54, '#f5b01e', 700, w - 30);
  x.textAlign = 'left';
  ['Escuchar al cliente', 'Inspeccionar el motor', 'Diagnosticar la falla', 'Desarmar en orden', 'Cambiar la pieza', 'Probar antes de entregar'].forEach((t, i) => {
    const y = b + 124 + i * 62;
    x.fillStyle = i % 2 ? '#c4301f' : '#1f4e8c'; x.beginPath(); x.arc(a + 48, y, 23, 0, 7); x.fill();
    x.textAlign = 'center'; texto(String(i + 1), a + 48, y + 2, 34, '#ffffff'); x.textAlign = 'left';
    texto(t, a + 86, y + 2, 36, '#1c232a', 600, w - 100);
  });
  x.textAlign = 'center';
  x.strokeStyle = '#1c232a'; x.lineWidth = 5; x.strokeRect(a + 5, b + 5, w - 10, h - 10);
  // Calendario del mes de verdad, con una foto de montaña
  [a, b, w, h] = caja('calendario', '#ffffff');
  const cielo = x.createLinearGradient(0, b, 0, b + 170); cielo.addColorStop(0, '#7fb6df'); cielo.addColorStop(1, '#f3d9a8'); x.fillStyle = cielo; x.fillRect(a, b, w, 170);
  for (const [col, y, k] of [['#6f8fae', 100, 34], ['#4f7f62', 128, 24], ['#386b45', 152, 14]]) { x.fillStyle = col; x.beginPath(); x.moveTo(a, b + 170); for (let i = 0; i <= w; i += 6) x.lineTo(a + i, b + y - k * Math.sin(i * 0.021 + y) - k * 0.4 * Math.sin(i * 0.06)); x.lineTo(a + w, b + 170); x.fill(); }
  const hoy = new Date(); const dias = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate(); const primero = (new Date(hoy.getFullYear(), hoy.getMonth(), 1).getDay() + 6) % 7;
  x.fillStyle = '#c4301f'; x.fillRect(a, b + 170, w, 42); texto(hoy.toLocaleDateString('es', { month: 'long', year: 'numeric' }).toUpperCase(), a + w / 2, b + 193, 32, '#ffffff', 700, w - 12);
  for (let d = 1; d <= dias; d++) {
    const n = primero + d - 1; const cx = a + 27 + (n % 7) * 41; const cy = b + 232 + Math.floor(n / 7) * 26;
    if (d === hoy.getDate()) { x.strokeStyle = '#c4301f'; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy - 1, 13, 0, 7); x.stroke(); }
    texto(String(d), cx, cy, 23, n % 7 === 6 ? '#c4301f' : '#1c232a', 600);
  }

  const tex = new THREE.CanvasTexture(lienzo);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const material = new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.02 });
  // Los de la camioneta van aparte porque se desvanecen con ella
  mat.calcas = material.clone();
  const deVia = doblar(material.clone()); // los de la carretera siguen las curvas

  const plano = (nombre, ancho, alto) => {
    const [zx, zy, zw, zh] = ZONAS[nombre];
    const g = new THREE.PlaneGeometry(ancho, alto);
    const uv = g.attributes.uv; const b = 3; // margen: evita que se cuele el letrero vecino
    for (let i = 0; i < 4; i++) uv.setXY(i, (zx + b + uv.getX(i) * (zw - 2 * b)) / 1024, 1 - (zy + b + (1 - uv.getY(i)) * (zh - 2 * b)) / ALTO);
    return g;
  };
  const objeto = new THREE.Object3D();
  return {
    letrero(nombre, ancho, alto, pos, rot = [0, 0, 0], enCarro) {
      const m = new THREE.Mesh(plano(nombre, ancho, alto), enCarro ? mat.calcas : material);
      m.position.set(...pos); m.rotation.set(...rot);
      return m;
    },
    // Emblema pegado a una pieza: se mueve con ella y no estorba al hacer clic.
    // curva(x, y): cuánto se levanta en cada punto, para pegarlo sobre una superficie redonda.
    calca(nombre, ancho, alto, pos, rot, curva) {
      const m = this.letrero(nombre, ancho, alto, pos, rot);
      if (curva) {
        const [zx, zy, zw, zh] = ZONAS[nombre]; m.geometry = new THREE.PlaneGeometry(ancho, alto, 18, 4);
        const { position: p, uv } = m.geometry.attributes;
        for (let i = 0; i < p.count; i++) { p.setZ(i, curva(p.getX(i), p.getY(i))); uv.setXY(i, (zx + 3 + uv.getX(i) * (zw - 6)) / 1024, 1 - (zy + 3 + (1 - uv.getY(i)) * (zh - 6)) / ALTO); }
        m.geometry.computeVertexNormals();
      }
      m.raycast = () => {}; m.userData.calca = true;
      return m;
    },
    // Letrero sobre cualquier superficie: fn(u, v) da el punto [x, y, z]. u va de izquierda a derecha.
    sobre(nombre, fn, nu, nv) {
      const [zx, zy, zw, zh] = ZONAS[nombre]; const g = lamina(fn, nu, nv); const uv = [];
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) uv.push((zx + 3 + (i / nu) * (zw - 6)) / 1024, 1 - (zy + 3 + (1 - j / nv) * (zh - 6)) / ALTO);
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      const m = new THREE.Mesh(g, material); m.raycast = () => {};
      return m;
    },
    enVia(lista) { const m = this.varios(lista); m.material = deVia; return m; },
    calcas(lista) { const m = this.varios(lista); m.userData.calca = true; return m; },
    // Muchos letreros fijos en una sola llamada de dibujo: [nombre, ancho, alto, pos, rot]
    varios(lista, enCarro) {
      const m = new THREE.Mesh(mergeGeometries(lista.map(([nombre, ancho, alto, pos, rot = [0, 0, 0]]) => {
        objeto.position.set(...pos); objeto.rotation.set(...rot); objeto.updateMatrix();
        return plano(nombre, ancho, alto).applyMatrix4(objeto.matrix);
      })), enCarro ? mat.calcas : material);
      m.raycast = () => {};
      return m;
    },
  };
}
