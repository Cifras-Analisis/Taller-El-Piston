// Pasos que se miden en una ventana: purgar, templar la correa, calibrar válvulas y probar el termostato.
// Cada función recibe (d, t): d son los Diálogos y t el paso del JSON. Devuelve { excesos } (veces que quedó mal).
import { h, vaciar, mezclar } from './dom.js';
import { son } from '../nucleo/sonido.js';
import * as ver from './aparatos.js';
import { medidas, siQuedaMal } from './lectura.js';

const ventana = (d, t, sobre, dibujo, extra, ...botones) => d.abrir(
  h('p.sobre', {}, sobre), h('h2', {}, t.titulo),
  h('div.llenar', {}, dibujo, h('div', {}, h('p', {}, t.porque), extra, h('div.columna', {}, botones))),
);

// El renglón que responde a lo que haces. Si cierras con la medida mal, cuenta qué le pasaría al carro.
const decir = (estado, texto) => { estado.classList.remove('mal'); vaciar(estado, h('p', {}, texto)); };
const avisar = (estado, texto) => { decir(estado, texto); son.error(); };
const quedaMal = (estado, medida, como) => { estado.classList.add('mal'); vaciar(estado, siQuedaMal(medida, como)); son.error(); };
const renglon = (texto) => h('div.respuesta', { 'aria-live': 'polite' }, h('p', {}, texto));
const manual = (medida, texto) => [h('p.manual', {}, texto), h('p.tenue', {}, medidas[medida].fuente)];

// Sacar el aire del ACPM: aflojar, bombear hasta que no salgan burbujas, apretar y endurecer la bomba.
export function purga(d, t) {
  return new Promise((listo) => {
    let abierto = false; let aire = 6; let duro = 0; let excesos = 0;
    const dibujo = h('div.medida', {}); const estado = renglon('El tornillo de purga está apretado. Aflójalo: por ahí va a salir el aire.');
    const pintar = () => {
      const b = Array.from({ length: aire }, (_, i) => `<circle cx="${46 + ((i * 17) % 30)}" cy="${40 + i * 29}" r="${5 + (i % 3) * 2}" fill="#fff" opacity=".85"/>`).join('');
      dibujo.innerHTML = `<svg class="varilla" viewBox="0 0 120 240" role="img" aria-label="${aire ? 'ACPM con burbujas' : 'ACPM sin burbujas'}"><rect x="34" y="14" width="52" height="212" rx="10" fill="#d99a3a" stroke="#12253a" stroke-width="4"/>${b}<rect x="${abierto ? 92 : 84}" y="26" width="24" height="18" rx="3" fill="#c9a24a" stroke="#12253a" stroke-width="3"/></svg>`;
    };
    const tornillo = () => {
      son.ratchet(0.4);
      if (!abierto) { abierto = true; decir(estado, 'Tornillo flojo. Ahora bombea.'); } else if (aire) { excesos++; quedaMal(estado, 'purga', 'bajo'); } else { abierto = false; duro = 1; decir(estado, 'Tornillo apretado. Bombea hasta que la bomba se ponga dura.'); }
      boton.textContent = abierto ? 'Apretar el tornillo de purga' : 'Aflojar el tornillo de purga'; pintar();
    };
    const bombear = () => {
      son.bomba();
      if (duro) { duro++; if (duro > 3) decir(estado, 'La bomba está dura: hay presión y no hay aire.'); return; }
      if (!abierto) { decir(estado, 'Con el tornillo apretado, el aire no tiene por dónde salir.'); return; }
      aire = Math.max(0, aire - 1); pintar(); decir(estado, aire ? 'Sale ACPM con burbujas: eso es aire. Sigue.' : 'Sale limpio, sin burbujas. Aprieta el tornillo mientras todavía está saliendo.');
    };
    const terminar = () => { if (duro <= 3) avisar(estado, duro ? 'Falta bombear hasta que se ponga dura.' : 'Todavía hay aire en el sistema.'); else { d.cerrar(); listo({ excesos }); } };
    const boton = d.boton('Aflojar el tornillo de purga', tornillo, 'secundario', 'tornillo');
    pintar();
    ventana(d, t, 'Purga', dibujo, [h('p.manual', {}, `Queda bien así: ${medidas.purga.bien}`), estado], d.boton('Bombear', bombear, 'principal', 'bombear'), boton, d.boton('Terminar la purga', terminar, 'secundario', 'cerrar'));
  });
}

// Correa: se mueve el alternador, se oprime con el dedo, se mira cuántos milímetros se hunde y se aprieta.
export function tension(d, t) {
  return new Promise((listo) => {
    let probado = false; let excesos = 0;
    const barra = h('input', { type: 'range', min: 0, max: 100, step: 1, value: 10, 'aria-label': 'Posición del alternador', 'data-mini': 'barra' });
    const dibujo = h('div.medida', {}); const estado = renglon('Aleja el alternador del motor y prueba la correa con el dedo.');
    const mm = () => Math.round(26 - +barra.value * 0.23); const pintar = (dedo) => { dibujo.innerHTML = ver.correa(dedo ? mm() : null); };
    barra.addEventListener('input', () => { probado = false; pintar(false); });
    const como = () => (mm() > 12 ? 'alto' : mm() < 8 ? 'bajo' : 'bien');
    const probar = () => {
      probado = true; pintar(true); son.tomar();
      decir(estado, `Se hunde ${mm()} mm. ${{ bien: 'Está en su punto: firme, pero cede un poco.', alto: 'Es mucho: está floja.', bajo: 'Es muy poco: está muy templada.' }[como()]}`);
    };
    const apretar = () => {
      if (!probado) { avisar(estado, 'Prueba la correa con el dedo antes de apretar.'); return; }
      if (como() !== 'bien') { excesos++; quedaMal(estado, 'correa', como()); return; }
      d.cerrar(); listo({ excesos });
    };
    pintar(false);
    ventana(d, t, 'Tensión de la correa', dibujo, [...manual('correa', 'Con 10 kilos de fuerza en la mitad, debe hundirse de 8 a 12 mm'), estado, h('label.columna', {}, h('span', {}, 'Mover el alternador: a la derecha templa'), barra)],
      d.boton('Oprimir con el dedo y medir', probar, 'principal', 'probar'), d.boton('Apretar los pernos', apretar, 'secundario', 'cerrar'));
  });
}

// Válvulas: se escoge la lámina, y por cada cilindro se pasa, se gira el tornillo y se fija la tuerca.
const LAMINAS = { '0.20': 'Con la de 0.20 quedarían apretadas: no cerrarían bien y se queman.', '0.40': '', '0.60': 'Con la de 0.60 quedarían flojas: seguiría el tic, tic, tic y entraría menos aire.' };
export function valvulas(d, t) {
  return new Promise((listo) => {
    const orden = [1, 3, 4, 2]; // orden de encendido
    const juego = mezclar([-2, -1, 1, 2]); // negativo = apretada, positivo = floja
    let i = 0; let medido = false; let excesos = 0;
    const dibujo = h('div.medida', {}); const estado = renglon('El abanico trae muchas láminas. ¿Cuál sirve para este motor?'); const cual = h('h3', {}, 'Escoge la lámina');
    const pintar = () => { dibujo.innerHTML = ver.galga(juego[i], medido ? '0.40' : null); };
    const cilindro = () => { cual.textContent = `Cilindro ${orden[i]} en compresión (${i + 1} de 4)`; pintar(); };
    const galga = () => {
      medido = true; son.metal(); pintar(); const v = juego[i];
      decir(estado, v < 0 ? 'La lámina no entra: la válvula está apretada.' : v > 0 ? 'La lámina baila: la válvula está floja. Por eso suena.' : 'La lámina pasa rozando suave. Está en su punto.');
    };
    const girar = (n) => () => { son.ratchet(0.2); juego[i] += n; medido = false; decir(estado, 'Giraste el tornillo. Pasa la lámina otra vez.'); pintar(); };
    const fijar = () => {
      if (!medido) { avisar(estado, 'Pasa la lámina antes de apretar la tuerca.'); return; }
      if (juego[i] !== 0) { excesos++; quedaMal(estado, 'valvulas', juego[i] < 0 ? 'bajo' : 'alto'); return; }
      son.bien();
      if (++i === 4) { d.cerrar(); listo({ excesos }); return; }
      medido = false; decir(estado, 'Tuerca apretada sin mover el tornillo. Gira el motor a mano hasta el siguiente cilindro.'); cilindro();
    };
    const mandos = [d.boton('Pasar la lámina', galga, 'principal', 'galga'), h('div.fila', {}, d.boton('Apretar el tornillo', girar(-1), 'secundario', 'menos'), d.boton('Soltar el tornillo', girar(1), 'secundario', 'mas')), d.boton('Fijar la tuerca', fijar, 'secundario', 'cerrar')];
    const botones = h('div.columna', {}, h('div.fila', {}, Object.entries(LAMINAS).map(([k, mal]) => d.boton(`${k} mm`, () => {
      if (mal) { avisar(estado, mal); return; }
      vaciar(botones, mandos); decir(estado, 'Esa es. Pásala para saber cómo está la primera. En cada cilindro se hacen las dos válvulas: la de entrada y la de escape.'); cilindro();
    }, 'secundario', `hoja-${k}`))));
    pintar();
    ventana(d, t, 'Calibración', dibujo, [cual, ...manual('valvulas', 'El manual pide 0.40 mm con el motor frío'), estado], botones);
  });
}

// Termostato: se cuelga en agua, se calienta y se mira a qué temperatura abre. Primero el viejo y después el nuevo.
export function termostato(d, t) {
  return new Promise((listo) => {
    let nuevo = false; let grados = 25; let reloj = 0; let antes = 0; let visto = false; const probados = new Set();
    const dibujo = h('div.medida', {}); const cual = h('h3', {}); const estado = renglon('');
    const abre = () => (nuevo ? Math.max(0, Math.min(1, (grados - 82) / 13)) * 9 : 0);
    const pintar = () => { dibujo.innerHTML = ver.olla(grados, abre()); };
    const apagar = () => { clearInterval(reloj); reloj = 0; fuego.textContent = 'Calentar el agua'; };
    const paso = () => {
      if (!fuego.isConnected) { apagar(); return; } // salió del trabajo
      const a = performance.now(); grados = Math.min(97, grados + Math.min(0.2, (a - antes) / 1000) * 9); antes = a; pintar();
      if (nuevo && !visto && grados >= 82.5) { visto = true; son.tic(); decir(estado, '¡Empezó a abrir! Mira el termómetro. Sigue calentando hasta que abra del todo.'); }
      if (grados >= 96) { apagar(); probados.add(nuevo); decir(estado, nuevo ? 'Empezó a abrir a los 82 °C, y a los 95 °C ya estaba bien abierto. Este sirve.' : 'El agua pasó de 95 °C y sigue cerrado. Está pegado: por eso el líquido no llegaba al radiador.'); siguiente.disabled = false; }
    };
    const calentar = () => { if (reloj) { apagar(); return; } if (grados >= 96) { grados = 25; visto = false; } antes = performance.now(); son.chorro(0.6); fuego.textContent = 'Apagar la estufa'; reloj = setInterval(paso, 60); };
    const poner = (n) => { nuevo = n; grados = 25; visto = false; cual.textContent = n ? 'Ahora el nuevo' : 'Primero el viejo'; siguiente.textContent = n ? 'Sirve: montar el nuevo' : 'Probar el nuevo'; siguiente.disabled = !probados.has(n); decir(estado, n ? 'El nuevo también se prueba antes de montarlo: a veces salen malos.' : 'Cuélgalo en el agua, sin que toque el fondo, y calienta.'); pintar(); };
    const fuego = d.boton('Calentar el agua', calentar, 'principal', 'calentar');
    const siguiente = d.boton('Probar el nuevo', () => { if (!nuevo) { poner(true); return; } d.cerrar(); listo({ excesos: 0 }); }, 'secundario', 'cerrar');
    poner(false);
    ventana(d, t, 'Prueba del termostato', dibujo, [cual, ...manual('termostato', 'Debe empezar a abrir a los 82 °C'), estado], fuego, siguiente);
  });
}
