// Revisa que los JSON de casos no tengan referencias rotas. Uso: npm run verificar
import { readFileSync, readdirSync } from 'node:fs';
import { expandirPasos, completarCaso, surtido } from '../src/juego/pasos.js';
import { razonGrua } from '../src/juego/grua.js';

const leer = (r) => JSON.parse(readFileSync(new URL(`../src/datos/${r}`, import.meta.url)));
const codigo = (r) => readFileSync(new URL(`../src/${r}`, import.meta.url), 'utf8');
const piezas = leer('piezas.json');
const herramientas = leer('herramientas.json');
const repuestos = leer('repuestos.json');
const sistemas = leer('sistemas.json');
const medidas = leer('medidas.json');
const fotos = leer('fotos.json');
const insignias = new Set(leer('progresion.json').insignias.map((i) => i.id));
const comunes = leer('pasos-comunes.json');
const oficios = codigo('juego/oficios.js'); const acciones = codigo('juego/acciones.js') + oficios; const efectos = codigo('mundo/efectos.js'); const modelos = codigo('mundo/herramientas3d.js') + codigo('mundo/modelosHerramientas.js'); const figuras = codigo('mundo/cliente.js');
const enCodigo = (texto, id) => texto.includes(`'${id}'`) || new RegExp(`[\\s{,']${id}'?[:(]`).test(texto);
const NEUTRAS = ['desenroscar', 'enroscar']; // solo describen el gesto
// Lo que un conductor lleva en el carro. En carretera no se puede pedir nada más.
const DE_VIAJE = new Set(['epp', 'trapo', 'linterna', 'embudo', 'llave-mixta', 'alicate', 'destornillador', 'cruceta', 'cables', 'cinta']);
let errores = 0; let total = 0;
const falla = (m) => { errores++; console.error('✗', m); };
const vistos = new Set();

// Movimiento de la mano que pide un paso: el tipo, la mugre, el pedazo de pieza y el sonido tienen que existir
const mugres = codigo('mundo/mugre.js'); const sonidos = codigo('nucleo/sonido.js'); const marcados = ['motor', 'bloque', 'frente', 'combustible', 'aire', 'refrigeracion', 'transmision', 'equipos'].map((f) => codigo(`mundo/${f}.js`)).join('');
function gesto(donde, g) {
  if (Array.isArray(g)) { g.forEach((x) => gesto(donde, x)); return; }
  const { tipo, mugre, trozo, sonido, alFinal, pieza, adentro, con = [] } = typeof g === 'string' ? { tipo: g } : g;
  if (!oficios.includes(`  async ${tipo}(m, t`)) falla(`${donde}: movimiento ${tipo}`);
  if (mugre && !enCodigo(mugres, mugre)) falla(`${donde}: mugre ${mugre}`);
  if (trozo && !marcados.includes(`marcar('${trozo}'`)) falla(`${donde}: trozo ${trozo}`);
  for (const s of [sonido, alFinal]) if (s && !enCodigo(sonidos, s)) falla(`${donde}: sonido ${s}`);
  for (const p of [pieza, adentro, ...con]) if (p && !piezas[p]) falla(`${donde}: pieza ${p}`);
}

// Una medida que se lee: existe y la respuesta correcta es una de sus opciones
const medida = (donde, m) => { if (m?.medida && !medidas[m.medida]) falla(`${donde}: medida ${m.medida}`); else if (m?.medida && m.es && m.es !== 'bien' && !medidas[m.medida][m.es]) falla(`${donde}: la medida ${m.medida} no explica "${m.es}"`); };
const conFotos = (donde, ids) => { for (const f of ids || []) if (!fotos[f]) falla(`${donde}: foto ${f}`); };

// Lo que se aprende: cada pieza explicada y cada foto con su archivo, su autor y su licencia
for (const [id, p] of Object.entries(piezas)) {
  if (p.funcion) for (const k of ['explica', 'falla', 'reconoce']) if (!p[k]) falla(`pieza ${id}: falta "${k}"`);
  conFotos(`pieza ${id}`, p.fotos);
}
const imagenes = new Set(readdirSync(new URL('../src/fotos/', import.meta.url)).filter((f) => f.endsWith('.jpg')).map((f) => f.slice(0, -4)));
for (const [id, f] of Object.entries(fotos)) {
  for (const k of ['nombre', 'pie', 'autor', 'licencia', 'pagina']) if (!f[k]) falla(`foto ${id}: falta "${k}"`);
  if (!imagenes.delete(id)) falla(`foto ${id}: no está src/fotos/${id}.jpg`);
}
for (const id of imagenes) falla(`src/fotos/${id}.jpg no está en fotos.json`);
for (const [id, s] of Object.entries(sistemas)) for (const e of s.etapas) {
  for (const k of ['texto', 'explica', 'falla']) if (!e[k]) falla(`circuito ${id}, número ${e.n}: falta "${k}"`);
  conFotos(`circuito ${id}, número ${e.n}`, e.fotos);
}

for (const archivo of readdirSync(new URL('../src/datos/casos/', import.meta.url)).sort()) {
  const caso = completarCaso(leer(`casos/${archivo}`), comunes);
  const puntos = new Set(caso.inspeccion.puntos.map((p) => p.id));
  if (caso.sistema && !sistemas[caso.sistema]) falla(`${archivo}: sistema "${caso.sistema}" no existe`);
  if (!insignias.has(caso.id)) falla(`${archivo}: falta la insignia "${caso.id}"`);
  for (const k of ['pregunta', 'objetivo']) if (!caso[k]) falla(`${archivo}: falta ${k}`);
  const tarea = (donde, p) => {
    if (p.pieza !== '*' && !piezas[p.objetivo || p.pieza] && !herramientas[p.objetivo || p.pieza]) falla(`${donde}: pieza ${p.objetivo || p.pieza}`);
    if (p.vista && !piezas[p.vista]) falla(`${donde}: vista ${p.vista}`);
    if (p.herramienta && !herramientas[p.herramienta]) falla(`${donde}: herramienta ${p.herramienta}`);
    if (p.repuesto && !repuestos[p.repuesto]) falla(`${donde}: repuesto ${p.repuesto}`);
    if (p.anim && !NEUTRAS.includes(p.anim) && !enCodigo(acciones, p.anim)) falla(`${donde}: animación ${p.anim}`);
    if (p.gesto) gesto(donde, p.gesto);
    if (caso.escenario === 'carretera' && p.herramienta && !DE_VIAJE.has(p.herramienta)) falla(`${donde}: un conductor no lleva ${p.herramienta}`);
    if (caso.escenario === 'carretera' && p.elevador === 'arriba') falla(`${donde}: en carretera no hay elevador`);
  };
  caso.inspeccion.puntos.forEach((p) => { tarea(`${archivo}/${p.id}`, p); medida(`${archivo}/${p.id}`, p); if (!p.significa) falla(`${archivo}/${p.id}: falta "significa"`); });
  for (const o of caso.inspeccion.obligatorias) if (!puntos.has(o)) falla(`${archivo}: obligatoria ${o}`);
  const lista = surtido(caso);
  for (const r of lista.repuestos) if (!enCodigo(modelos, r)) falla(`${archivo}: el repuesto ${r} no tiene modelo 3D`);
  for (const h of lista.herramientas) if (!enCodigo(modelos, h)) falla(`${archivo}: la herramienta ${h} no tiene modelo 3D`);
  if (lista.repuestos.length > 8) falla(`${archivo}: ${lista.repuestos.length} repuestos y solo caben 8`);
  for (const t of caso.trabajos) {
    total++;
    if (vistos.has(t.id)) falla(`${t.id}: id de trabajo repetido`);
    vistos.add(t.id);
    const pasos = expandirPasos(caso, t);
    const ids = new Set(pasos.map((p) => p.id));
    if (ids.size !== pasos.length) falla(`${t.id}: hay pasos con el mismo id`);
    if (!caso.hipotesis[t.causa]) falla(`${t.id}: causa ${t.causa} no está en hipotesis`);
    for (const k of Object.keys(caso.hipotesis)) if (k !== t.causa && !t.explicaHipotesis[k]) falla(`${t.id}: falta explicar la hipótesis ${k}`);
    for (const c of ['hallazgos', 'significados', 'textos', 'lecturas', 'fotos']) for (const k of Object.keys(t[c] || {})) if (!puntos.has(k)) falla(`${t.id}: ${c}, ${k} no es un punto de inspección`);
    for (const k of Object.keys(t.hallazgos)) if (!t.significados?.[k]) falla(`${t.id}: falta decir qué significa el hallazgo ${k}`);
    for (const [k, l] of Object.entries(t.lecturas || {})) medida(`${t.id}/${k}`, { ...caso.inspeccion.puntos.find((p) => p.id === k), ...l });
    for (const [k, ids] of Object.entries(t.fotos || {})) conFotos(`${t.id}/${k}`, ids);
    if (t.fuga && !enCodigo(efectos, t.fuga)) falla(`${t.id}: fuga ${t.fuga} no tiene modelo`);
    if (t.sistema && !sistemas[t.sistema]) falla(`${t.id}: sistema ${t.sistema}`);
    for (const id of [t.piezaFinal, ...(t.inicio?.sucias || []), ...(t.inicio?.ausentes || [])]) if (!piezas[id]) falla(`${t.id}: pieza ${id}`);
    if (caso.escenario !== 'carretera' && !razonGrua(t.falla) && !t.viaje?.texto) falla(`${t.id}: falta "viaje" (lo que se siente al manejarla hasta el taller)`);
    if (caso.escenario === 'carretera' && !t.llevar?.length) falla(`${t.id}: falta "llevar" (qué necesita el conductor)`);
    if (!new RegExp(`\\n  ${t.cliente.figura}\\(i\\)`).test(figuras)) falla(`${t.id}: la figura del cliente "${t.cliente.figura}" no existe`);
    if (t.ruta && (!t.ruta.siente || !t.ruta.texto)) falla(`${t.id}: "ruta" necesita siente y texto`);
    (t.prueba || caso.prueba).pasos.forEach((p) => { tarea(`${t.id}/${p.id}`, p); if (!p.significa) falla(`${t.id}/${p.id}: falta "significa"`); });
    for (const p of pasos) {
      tarea(`${t.id}/${p.id}`, p);
      for (const k of ['titulo', 'accion', 'porque', 'tipo']) if (!p[k]) falla(`${t.id}/${p.id}: falta ${k}`);
      if (p.requiere.length && !p.errorOrden && p.tipo !== 'accion') falla(`${t.id}/${p.id}: falta errorOrden`);
      for (const r of p.requiere) if (!ids.has(r)) falla(`${t.id}/${p.id}: requiere ${r}, que no existe`);
    }
    // Simula el trabajo: todos los pasos deben poder hacerse en algún orden.
    const hechos = new Set();
    let avanzo = true;
    while (avanzo) {
      avanzo = false;
      for (const p of pasos) {
        if (!hechos.has(p.id) && p.requiere.every((r) => hechos.has(r))) { hechos.add(p.id); avanzo = true; }
      }
    }
    const imposibles = pasos.filter((p) => !hechos.has(p.id)).map((p) => p.id);
    if (imposibles.length) falla(`${t.id}: pasos imposibles: ${imposibles}`);
    // Todo lo que se quita y no se bota tiene que volver a montarse.
    const quitadas = pasos.filter((p) => p.tipo === 'quitar').map((p) => p.objetivo); const puestas = new Set(pasos.filter((p) => p.tipo === 'poner').map((p) => p.objetivo));
    for (const q of quitadas) if (!puestas.has(q)) falla(`${t.id}: quita ${q} y nunca lo vuelve a montar`);
    for (const q of [...t.quiz, ...caso.quizGeneral]) if (!q.o[q.c] || !q.e) falla(`${t.id}: pregunta incompleta "${q.p}"`);
    console.log(`✓ ${caso.id}/${t.id}: ${pasos.length} pasos, ${t.quiz.length} preguntas`);
  }
}
console.log(errores ? `${errores} errores` : `Todo bien: ${total} trabajos y ${Object.keys(fotos).length} fotos`);
process.exit(errores ? 1 : 0);
