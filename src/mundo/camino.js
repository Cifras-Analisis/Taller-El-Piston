// Forma de la carretera: cuánto se corre a los lados y cuánto sube en cada metro.
// La camioneta avanza en línea recta y el paisaje se dobla a su alrededor. La misma cuenta
// corre en JavaScript (manejo) y en la tarjeta gráfica (dibujo): si cambias un número, cambia en ambas.
const RECTA = [45, 150];                                   // el arranque es recto y plano
const CURVAS = [[10.5, 0.0205, -1.2], [4.2, 0.041, 0.6]];  // [metros, frecuencia, desfase]
const LOMAS = [[5.8, 0.0205, -3.28], [0.5, 0.06, 0.4]];    // la subida va del metro 95 al 235

const paso = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const suma = (ondas, s) => paso(...RECTA, s) * ondas.reduce((n, [a, w, f]) => n + a * Math.sin(s * w + f), 0);
export const lado = (s) => suma(CURVAS, s);
export const alto = (s) => suma(LOMAS, s);
export const giroVia = (s) => lado(s + 0.5) - lado(s - 0.5);   // hacia dónde dobla
export const subidaVia = (s) => alto(s + 0.5) - alto(s - 0.5); // qué tan empinada está

const uVia = { value: [0, 0, 0, 0, 0] }; // metro actual, lado, giro, alto, subida
export function moverVia(s) { uVia.value = [s, lado(s), giroVia(s), alto(s), subidaVia(s)]; }

const n = (v) => v.toFixed(5);
const glsl = (ondas) => ondas.map(([a, w, f]) => `${n(a)} * sin(s * ${n(w)} + ${n(f)})`).join(' + ');
const FUNCION = `
uniform float uVia[5];
vec2 formaVia(float s) { return smoothstep(${n(RECTA[0])}, ${n(RECTA[1])}, s) * vec2(${glsl(CURVAS)}, ${glsl(LOMAS)}); }`;
const DOBLA = `
vec4 enMundo = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  enMundo = instanceMatrix * enMundo;
#endif
enMundo = modelMatrix * enMundo;
float dVia = enMundo.x - uVia[0]; vec2 fVia = formaVia(enMundo.x);
enMundo.z += fVia.x - uVia[1] - uVia[2] * dVia;
enMundo.y += fVia.y - uVia[3] - uVia[4] * dVia;
vec4 mvPosition = viewMatrix * enMundo;
gl_Position = projectionMatrix * mvPosition;`;

// Hace que todo lo que use este material siga las curvas y las lomas.
export function doblar(m) {
  const antes = m.onBeforeCompile; const clave = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    antes.call(m, s, r);
    s.uniforms.uVia = uVia;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${FUNCION}`).replace('#include <project_vertex>', DOBLA);
  };
  m.customProgramCacheKey = () => `${clave}-via`;
  return m;
}
