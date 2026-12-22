// Materiales compartidos. Casi toda la escena usa UN solo material con color por vértice:
// así cada pieza cuesta una sola llamada de dibujo, sin texturas.
import * as THREE from 'three';
import { doblar } from '../mundo/camino.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const mat = {}; // base, carro, resalte, fantasma, vidrioMotor, interior, luz…

// Reflejo del taller y brillo del sol sobre metal, pintura y plástico liso. Lo áspero se salta estas cuentas.
// Hace casi lo mismo que el material físico de three, pero le cuesta la mitad a la tarjeta gráfica.
const BRILLO = `
if (vMr.x > 0.02 || vMr.y < 0.62) {
  float asp = max(vMr.y, 0.06); float nv = saturate(dot(normal, geometryViewDir)); vec3 f0 = mix(vec3(0.04), tono, vMr.x);
  vec4 k = asp * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04); // cuánto refleja según el ángulo
  float a = min(k.x * k.x, exp2(-9.28 * nv)) * k.x + k.y; float b = 1.04 * a + k.w; a = k.z - 1.04 * a;
  #ifdef USE_ENVMAP
    outgoingLight += 1.16 * (f0 * a + b) * (1.0 + f0 * (1.0 / (a + b) - 1.0)) * getIBLRadiance(geometryViewDir, normal, asp);
  #endif
  float nl = saturate(dot(normal, directLight.direction)); float nh = saturate(dot(normal, normalize(directLight.direction + geometryViewDir)));
  float a2 = asp * asp * asp * asp; float d = nh * nh * (a2 - 1.0) + 1.0;
  outgoingLight += f0 * directLight.color * nl * a2 * RECIPROCAL_PI / (d * d) * 0.5 / max(mix(2.0 * nl * nv, nl + nv, asp * asp), 0.01);
} else outgoingLight += 0.04 * irradiance * RECIPROCAL_PI;`;

// Le agrega el brillo a un material mate. Cada vértice trae su metal y su aspereza en el atributo "mr".
function conBrillo(m) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 mr;\nvarying vec2 vMr;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMr = mr;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vMr;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 tono = diffuseColor.rgb; diffuseColor.rgb *= 0.96 * (1.0 - vMr.x);')
      .replace('#include <envmap_fragment>', BRILLO);
  };
  m.customProgramCacheKey = () => 'brillo';
  return m;
}

// Vidrio con los bordes marcados: se ve la forma de cada pieza aunque sea casi transparente.
export function crearVidrio(color, opacidad) {
  const m = new THREE.MeshLambertMaterial({ color, transparent: true, opacity: opacidad, depthWrite: false });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float filo = 1.0 - abs(dot(normal, normalize(vViewPosition))); diffuseColor.a *= 1.0 + 5.0 * filo * filo;\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'radiografia';
  return m;
}

export function crearMateriales(renderer, escena, calidad) {
  const media = calidad === 'media';
  const nuevo = (extra = {}) => {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, forceSinglePass: true, ...extra });
    return media ? conBrillo(m) : m;
  };

  if (media) {
    // Reflejo suave generado por código (sin archivos).
    const pmrem = new THREE.PMREMGenerator(renderer);
    escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    escena.environmentIntensity = 0.55;
    pmrem.dispose();
  }

  mat.base = nuevo({ side: THREE.DoubleSide });
  mat.carro = nuevo({ side: THREE.DoubleSide }); // láminas curvas: se ven por ambos lados
  mat.vano = nuevo({ side: THREE.DoubleSide }); // lo que rodea al motor: se desvanece junto con la carrocería
  mat.via = doblar(nuevo({ side: THREE.DoubleSide })); // paisaje y tráfico: siguen las curvas de la carretera
  mat.vidrio = nuevo({ color: 0x7d9aa8, vertexColors: false, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
  mat.chasis = nuevo({ side: THREE.DoubleSide });  // ruedas, chasís y brazos del elevador
  mat.columna = nuevo({ side: THREE.DoubleSide }); // columnas del elevador
  mat.sucio = nuevo({ color: 0x5c4a38 }); // filtros tapados y piezas embarradas
  mat.resalte = nuevo({ emissive: 0xf5b01e, emissiveIntensity: 0.45 });
  mat.fantasma = new THREE.MeshBasicMaterial({ color: 0x4aa8ff, transparent: true, opacity: 0.38, depthWrite: false });
  mat.vidrioMotor = crearVidrio('#9fc0e0', 0.085);
  mat.interior = nuevo({ side: THREE.DoubleSide, transparent: true, opacity: 0.3 }); // lo que trabaja adentro del motor de vidrio, cuando no es lo que se explica
  mat.pelicula = new THREE.MeshPhongMaterial({ color: 0x9a5a10, transparent: true, opacity: 0.72, shininess: 120, specular: 0xffffff }); // aceite pegado a la varilla
  mat.liquido = new THREE.MeshPhongMaterial({ color: 0xb06a0c, transparent: true, opacity: 0.88, shininess: 140, specular: 0xffffff }); // lo que sale del galón: el color cambia con cada líquido
  mat.nada = new THREE.MeshBasicMaterial({ visible: false }); // para esconder una pieza sin perder dónde estaba
  mat.luz = new THREE.MeshBasicMaterial({ vertexColors: true });
  mat.sombra = new THREE.MeshBasicMaterial({ map: texturaSombra(), transparent: true, depthWrite: false, opacity: 0.55 });
}

// Desvanece lo que estorba la vista: 'carro', 'chasis' o 'columna'.
export function desvanecer(nombre, si, opacidad = 0.1) {
  const m = mat[nombre];
  if (m.transparent === si) return;
  if (nombre === 'carro') { mat.vidrio.opacity = si ? 0.04 : 0.3; mat.calcas.opacity = si ? opacidad : 1; desvanecer('vano', si, opacidad); }
  m.transparent = si;
  m.opacity = si ? opacidad : 1;
  m.userData.fantasma = si; // se dibuja de último y en una sola capa: ver main.js
  m.side = si ? THREE.FrontSide : THREE.DoubleSide; // transparente pesa mucho: se dibuja solo la cara de afuera
  m.needsUpdate = true;
}

// Manda a hacer durante la carga los programas de dibujo de lo que todavía no se ve: la vía con neblina, el resaltado y la
// carrocería desvanecida. La tarjeta gráfica los hace por su lado, sin que haya que esperarla. Devuelve los que faltan por abrir.
export function precalentar(renderer, escena, camara, niebla) {
  const nada = new THREE.BufferGeometry(); const muestras = [mat.resalte, mat.sucio, mat.vidrioMotor, mat.interior, mat.pelicula, mat.liquido].map((m) => new THREE.Mesh(nada, m));
  muestras.push(...[mat.interior, mat.vidrioMotor].map((m) => new THREE.InstancedMesh(nada, m, 1)));
  const antes = escena.fog; escena.add(...muestras);
  for (const fog of [niebla, null]) for (const si of [true, false]) {
    escena.fog = fog; for (const n of ['carro', 'chasis', 'columna']) desvanecer(n, si);
    renderer.compile(escena, camara);
  }
  escena.fog = antes; escena.remove(...muestras);
  return [...renderer.info.programs];
}

// La primera vez que se usa un programa hay que abrirlo, y si aún no está listo el juego se frena hasta medio segundo.
// Por eso se abren antes de necesitarlos, de a uno por cuadro y solo cuando ya están listos. Casi todo pasa mientras ves el menú.
export function abrirPrograma(faltan) {
  for (let i = 0; i < 4 && faltan.length; i++) {
    const p = faltan.shift(); if (!p.isReady()) { faltan.push(p); continue; } // todavía no: vuelve a la fila
    p.getUniforms(); p.getAttributes(); return;
  }
}

// Mancha redonda y difusa: hace de sombra falsa.
function texturaSombra() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 4, 32, 32, 32);
  g.addColorStop(0, 'rgba(8,14,22,.95)');
  g.addColorStop(0.55, 'rgba(8,14,22,.55)');
  g.addColorStop(1, 'rgba(8,14,22,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
