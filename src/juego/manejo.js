// Subirse, dar llave, acelerar y manejar. Mientras está activo, la camioneta la mueve este archivo.
import { animar, esperar } from '../nucleo/animacion.js';
import { son } from '../nucleo/sonido.js';
import { musica } from '../nucleo/musica.js';
import { META } from '../mundo/paisaje.js';
import { giroVia, subidaVia } from '../mundo/camino.js';
import { PLATAFORMA } from '../mundo/trafico.js';

const CARRIL = -3.4;                        // centro del carril derecho
const MARCHAS = [4.4, 7.8, 11.8, 30];       // hasta qué velocidad (m/s) llega cada cambio
const ZONA = [0.42, 0.78];                  // zona verde del acelerador en las pruebas
const PUERTA = [-0.55, -1.3];               // dónde te paras para abrir la puerta
const PRENDE = 1.5;                         // segundos con la llave en arranque hasta que prende
const entre = (v, a, b) => Math.min(b, Math.max(a, v));

// Lo que dice cada testigo cuando se queda prendido con el motor andando
const QUEDO = {
  aceite: 'Aceite: al motor le falta presión de aceite, o el aviso está fallando.',
  bateria: 'Batería: el alternador no está cargando.',
};

export class Manejo {
  constructor(juego) {
    this.j = juego;
    this.botones = new Set(); // lo que está oprimido en pantalla: gas, freno, izq, der, llave
    this.piloto = false;      // las pruebas automáticas manejan solas
    this.cancelar();
  }

  // Deja todo en cero (al salir de un trabajo o al bajarse).
  cancelar() {
    this.#limpiar();
    Object.assign(this, { activo: false, prendido: false, reloj: 0, esperas: [] });
    this.botones?.clear();
    this.j.ui.cabina?.cerrar();
  }

  // Relojes, avisos y síntomas en cero: cada prueba empieza limpia.
  #limpiar() { Object.assign(this, { modo: null, vueltas: 0, vel: 0, s: 0, z: 0, marcha: 0, cambio: 0, luces: {}, temp: 0.42, texto: '', nota: '', pide: null, avance: null, falla: {}, viaje: {}, salto: false, llave: false, giro: 0, dando: 0, testigos: null, aguante: 0, dir: 0, incl: 0 }); }

  // Espera a que algo pase en el bucle del juego.
  #hasta(cond) { return new Promise((listo) => this.esperas.push({ cond, listo })); }

  // texto: lo que hay que hacer. pide: botón que debe brillar.
  #decir(texto, pide = null) { this.texto = texto; this.pide = pide; }

  // ---------- Subirse y bajarse ----------
  async subirse() {
    const { mundo, personaje, camara, ui } = this.j;
    this.#limpiar();
    this.j.alejar(); // cierra la tarjeta y suelta la pieza que miraba
    await this.j.caminarA(...PUERTA);
    personaje.mirarA(0.1, -0.7);
    son.puerta();
    await animar(0.5, (t) => mundo.abrirPuerta(t));
    this.activo = true;
    camara.cabina(mundo.camioneta, 'adentro'); ui.modoEnfoque(false);
    await esperar(0.45);
    await animar(0.4, (t) => mundo.abrirPuerta(1 - t));
    son.puerta(true);
    ui.cabina.abrir(this);
  }

  async bajarse() {
    const { mundo, personaje, ui } = this.j;
    this.apagar();
    ui.cabina.cerrar();
    son.puerta();
    await animar(0.45, (t) => mundo.abrirPuerta(t));
    personaje.pos.set(PUERTA[0], 0, PUERTA[1]); personaje.mirarA(-3, -1.3);
    this.activo = false;
    this.j.alejar();
    await animar(0.45, (t) => mundo.abrirPuerta(1 - t));
    son.puerta(true);
  }

  // ---------- Llave ----------
  // Contacto, testigos y arranque, al ritmo del jugador. Devuelve true si el motor quedó prendido.
  async prender(falla = {}) {
    const { efectos } = this.j.mundo; const { camara, ui } = this.j;
    const { luces = {}, arranque: tipo = 'prende' } = falla;
    this.falla = falla; this.testigos = {}; // sale la fila de testigos con su nombre
    this.#decir('Gira la llave a contacto', 'llave');
    await this.#hasta(() => this.llave || this.piloto);
    this.giro = 1; musica.agachar(true); son.contacto();
    this.luces = { aceite: 'prendida', bateria: 'prendida', calentador: 'prendida' };
    this.#decir('Mira los testigos. Espera a que se apague el resorte');
    await esperar(3.4);
    this.luces.calentador = null; this.testigos.calentador = 'Se apagó: ya calentó'; son.contacto();
    await esperar(0.5);
    // La llave se sostiene en arranque hasta que el motor coge
    if (this.botones.has('llave')) { this.#decir('Suelta la llave un momento'); await this.#hasta(() => !this.botones.has('llave')); }
    this.dando = 0;
    this.#decir('Sostén la llave para dar arranque', 'llave');
    await this.#hasta(() => this.dando > PRENDE * 0.5);
    if (tipo !== 'prende' && falla.humo) { efectos.humo(falla.humo); camara.vista('escape'); }
    await this.#hasta(() => this.dando > (tipo === 'prende' ? PRENDE : 3));
    this.pide = null; this.giro = 1;
    if (tipo !== 'prende') { // solo gira, suena clic o nada
      this.luces = { ...this.luces, ...luces };
      for (const id of ['aceite', 'bateria']) this.testigos[id] = 'El motor no prendió';
      this.#decir('Suelta la llave');
      await ui.decir(falla.texto, { titulo: 'No prendió', tipo: 'mal' });
      efectos.humo(null); this.testigos = null;
      return false;
    }
    son.motor(true); this.prendido = true; this.j.mundo.vibrar = 1;
    this.#decir('¡Prendió! Suelta la llave y mira qué testigos se apagan');
    const quedan = [];
    for (const id of ['bateria', 'aceite']) { // se apagan uno por uno
      await esperar(1.1);
      this.luces[id] = luces[id] || null;
      if (luces[id]) quedan.push(QUEDO[id]);
      this.testigos[id] = luces[id] ? (luces[id] === 'titila' ? 'Titila: algo pasa' : 'Sigue prendido: algo pasa') : 'Se apagó: está bien';
    }
    await esperar(0.7);
    await ui.decir(quedan.length ? quedan : 'Los testigos de aceite, batería y resorte se apagaron. Así debe ser cada vez que prendes.', quedan.length ? { titulo: 'Ojo: un testigo no se apagó', tipo: 'mal' } : { titulo: 'Prendió bien', tipo: 'bien' });
    this.testigos = null;
    return true;
  }

  // La llave en arranque: gira el motor mientras la sostienes.
  #arranque(dt) {
    if (this.giro < 1 || this.pide !== 'llave') return;
    const tipo = this.falla.arranque || 'gira';
    if (this.botones.has('llave') || this.piloto) {
      this.giro = 2; this.tic = (this.dando ? this.tic : 0) - dt; this.dando += dt;
      if (this.tic <= 0) { son.arranque(tipo, this.dando); this.tic = tipo === 'clic' ? 0.9 : tipo === 'lento' ? 0.26 + this.dando * 0.12 : 0.13; }
    } else if (this.dando) {
      this.dando = 0; this.giro = 1; this.tic = 0;
      this.#decir('La soltaste antes de tiempo. Sostenla en arranque', 'llave');
    }
  }

  // La aguja sube a rojo y prende su testigo.
  calentar(luz) { this.luces = { ...this.luces, temperatura: luz }; this.#decir('Mira la aguja de temperatura: va subiendo'); }

  apagar() {
    const { mundo, camara } = this.j;
    son.motor(false); son.rodar(0); musica.agachar(false);
    this.prendido = false; this.vueltas = 0; this.luces = {}; this.giro = 0; this.testigos = null;
    mundo.vibrar = 0; mundo.revoluciones = 0; mundo.motor.position.y = 0; mundo.motor.rotation.x = 0;
    mundo.efectos.humo(null);
    if (this.activo) camara.vista('adentro');
  }

  // ---------- Prueba con la camioneta quieta ----------
  // Prende y acelera en neutro hasta sostener la zona verde. seguir: deja el motor prendido.
  async probar(falla = {}, { seguir = false } = {}) {
    const { camara, mundo, ui } = this.j;
    await this.subirse();
    if (await this.prender(falla)) {
      if (falla.luces?.aceite !== 'prendida') { // sin presión de aceite no se acelera
        this.modo = 'neutro'; this.aguante = 0; this.avance = 0;
        this.#decir('En neutro: acelera y sostén la aguja en lo verde', 'gas');
        await this.#hasta(() => this.aguante >= 0.7 || this.salto);
        if (falla.humo) camara.vista(falla.humo === 'vapor' ? 'frente' : 'escape');
        if (falla.luces?.temperatura) this.luces = { ...this.luces, temperatura: falla.luces.temperatura };
        this.#decir('Sostenla ahí. Mira y escucha', 'gas');
        await this.#hasta(() => this.aguante >= 3.4 || this.salto);
        this.modo = null; this.avance = null; this.salto = false;
        this.#decir('Suelta el acelerador');
      }
      await ui.decir(falla.texto || 'Acelera parejo, sin humo ni ruidos raros.', falla.texto ? { titulo: 'Esto fue lo que pasó', tipo: 'clave' } : { titulo: 'Suena bien', tipo: 'bien' });
    }
    mundo.efectos.humo(null);
    if (!seguir) await this.bajarse(); else this.j.ui.cabina.cerrar();
  }

  // ---------- Manejar ----------
  // desde y hasta: metros de la vía. En el metro META está la entrada del taller.
  async viajar({ desde = 0, hasta = META, falla = {}, viaje = {} } = {}) {
    const { mundo, camara, ui } = this.j;
    Object.assign(this, { modo: 'viaje', s: desde, z: desde ? CARRIL : 0, vel: 0, marcha: 0, hasta, desde, falla, viaje, llego: false, salto: false, avance: 0, nota: '' });
    mundo.paisaje.trafico.vaciar(true);
    this.#decir(desde ? 'Acelera' : 'Acelera para salir a la vía', 'gas');
    camara.vista('adentro');
    if (falla.humo) mundo.efectos.humo(falla.humo);
    await this.#hasta(() => this.llego || this.salto);
    this.modo = 'llega'; this.nota = '';
    this.#decir(hasta === META ? 'Llegaste al taller' : 'Listo: paraste bien');
    if (hasta === META && !this.salto) await animar(1.1, (t) => { this.z = CARRIL + t * 2.2; this.incl = -0.35 * t; });
    if (hasta === META) await ui.decir([viaje.texto, 'Ahora toca revisarla.'], { titulo: 'Llegaste al taller' });
  }

  // La lleva la grúa de plataforma: se ve desde afuera mientras avanza sola.
  async enGrua(razon) {
    const { mundo, camara, ui } = this.j; const { grua } = mundo.paisaje;
    this.#decir('Así no se puede andar');
    await ui.decir(razon, { titulo: 'Toca llamar la grúa', tipo: 'mal', boton: 'Llamar la grúa' });
    this.apagar();
    await ui.fundir(true, 'Llega la grúa');
    ui.cabina.cerrar();
    Object.assign(this, { modo: 'grua', s: 20, z: CARRIL, vel: 12.5, hasta: 240, salto: false, texto: '' }); // si te demoras leyendo, para y te espera
    grua.visible = true; mundo.paisaje.trafico.vaciar(true);
    camara.cabina(mundo.camioneta, 'grua'); ui.cabina.abrir(this, true);
    son.rodar(0.7);
    await ui.fundir(false);
    await ui.decir('Va subida en la plataforma, sin rodar: así no se daña más.', { titulo: 'La grúa la lleva al taller' });
  }

  // Aleja la vista entre adentro y afuera (tecla C).
  cambiarVista() { if (this.activo && this.modo !== 'grua') this.j.camara.vista(this.j.camara.cual === 'adentro' ? 'atras' : 'adentro'); }

  // ---------- Bucle ----------
  actualizar(dt) {
    if (!this.activo) return;
    this.reloj += dt;
    const t = this.j.teclas; const b = this.botones;
    let gas = t.has('w') || b.has('gas'); let freno = t.has('s') || b.has('freno');
    let dir = (t.has('d') || b.has('der') ? 1 : 0) - (t.has('a') || b.has('izq') ? 1 : 0);
    const lee = this.j.ui.modalAbierto(); // con un texto a la vista la camioneta te espera
    if (lee) gas = freno = false;
    if (this.piloto) { gas = this.modo === 'neutro' ? this.vueltas < 0.6 : this.s < this.hasta - 26; freno = !gas && this.modo === 'viaje'; dir = 0; }
    this.gas = gas; this.freno = freno;
    this.#arranque(dt);
    if (this.modo === 'viaje' && lee) this.vueltas += (0.13 - this.vueltas) * (1 - Math.exp(-dt * 4));
    else if (this.modo === 'viaje') this.#rodar(dt, gas, freno, dir);
    else if (this.modo === 'grua') { this.vel = Math.min(12.5, Math.max(0, this.hasta - this.s) * 0.5); this.s += this.vel * dt; this.#ponerCamioneta(dt, 0); } else if (this.modo === 'llega') { this.vel *= Math.exp(-dt * 2.5); this.s += this.vel * dt; this.#ponerCamioneta(dt, 0); } else this.#neutro(dt, gas);
    if (this.prendido) this.#motor(dt);
    this.esperas = this.esperas.filter((e) => { if (!e.cond()) return true; e.listo(); return false; });
    this.j.ui.cabina.pintar(this);
  }

  #neutro(dt, gas) {
    const meta = this.prendido ? (gas ? 1 : 0.13) : 0;
    this.vueltas += entre(meta - this.vueltas, -dt * 0.9, dt * (gas ? 0.62 : 0.9));
    if (this.modo !== 'neutro') return;
    const bien = this.vueltas > ZONA[0] && this.vueltas < ZONA[1];
    if (bien) this.aguante += dt;
    this.avance = Math.min(1, this.aguante / 3);
    this.pide = gas && this.vueltas > ZONA[1] - 0.06 ? 'suelta' : 'gas';
    if (this.falla.luces?.temperatura) this.temp = Math.min(0.97, 0.42 + this.aguante * 0.2);
  }

  #rodar(dt, gas, freno, dir) {
    const { falla, viaje } = this; const v = this.vel; const cuesta = subidaVia(this.s);
    // Fuerza del motor: baja con cada cambio y con la falla
    let fuerza = viaje.fuerza ?? 1;
    if (viaje.tirones) fuerza *= 0.55 + 0.45 * Math.sin(this.reloj * 9) * Math.sin(this.reloj * 3.7);
    if (this.cambio > 0) this.cambio -= dt;
    else if (v > MARCHAS[this.marcha]) { this.marcha++; this.cambio = 0.4; } else if (this.marcha && v < MARCHAS[this.marcha - 1] * 0.8) { this.marcha--; this.cambio = 0.3; }
    const empuje = gas && this.cambio <= 0 ? (3.2 - 0.5 * this.marcha) * fuerza : 0;
    let a = empuje - 9.8 * cuesta - 0.004 * v * v - (v > 0.1 ? 0.35 : 0) - (gas ? 0 : 0.7) - (freno ? 5.6 : 0);
    if (gas && v < 5.4) a = Math.max(a, 0.9 * Math.min(1, fuerza + 0.3)); // en primera siempre logra subir
    if (this.s > this.hasta) a = Math.min(a, -6);
    this.vel = Math.max(0, v + a * dt);
    this.s += this.vel * dt;
    // Dirección: vuelve sola al carril si no tocas nada, pero en las curvas se abre un poco
    const curva = (giroVia(this.s + 6) - giroVia(this.s - 6)) / 12;
    const anda = Math.min(1, this.vel / 6);
    const lat = dir * 1.9 * anda + (dir ? 0 : entre((CARRIL - this.z) * 0.9, -1.5, 1.5) * anda) - curva * this.vel * 5.5;
    this.dir += (lat - this.dir) * (1 - Math.exp(-dt * 5));
    this.z = entre(this.z + this.dir * dt, -7.6, 0.5);
    // Vueltas del motor según el cambio
    const lim = Math.min(18, MARCHAS[this.marcha]);
    let r = this.cambio > 0 ? 0.3 : 0.14 + 0.62 * (this.vel / lim);
    if (gas && this.vel < 2.5) r = Math.max(r, 0.4);
    if (viaje.patina && gas) r = Math.min(1, r + 0.18 + cuesta * 4); // el embrague resbala: sube la vuelta y no camina
    this.vueltas += (r - this.vueltas) * (1 - Math.exp(-dt * 7));
    if (falla.luces?.temperatura) { this.temp = Math.min(0.88, 0.42 + this.avance * 0.48); if (this.temp > 0.8) this.luces.temperatura = falla.luces.temperatura; }
    this.avance = entre((this.s - this.desde) / (this.hasta - this.desde), 0, 1);
    this.#guiar(cuesta);
    this.#ponerCamioneta(dt, a, curva);
    if (this.s > this.hasta - 26 && this.vel < 0.5) this.llego = true;
  }

  // Lo que se lee arriba mientras manejas
  #guiar(cuesta) {
    const faltan = Math.round(this.hasta - this.s); const taller = this.hasta === META;
    if (faltan < 34) this.#decir(taller ? 'Frena: el taller está a la derecha' : 'Frena suave y para', 'freno');
    else if (this.z < -5.1) this.#decir('¡Vas por el carril contrario! Vuelve a la derecha', 'der');
    else if (this.z > -1.9 && this.s > this.desde + 45) this.#decir('Te saliste a la berma. Vuelve a la izquierda', 'izq');
    else if (this.vel > 17.2) this.#decir('Ojo: el límite es 60', 'freno');
    else this.#decir(`${taller ? 'Taller' : 'Parar'} a ${Math.max(0, Math.round(faltan / 10) * 10)} m${cuesta > 0.05 ? ' · Subida' : ''}`, this.vel < 6 ? 'gas' : null);
    if (this.viaje.texto && this.s > this.desde + 55 && !this.nota) this.nota = this.viaje.texto;
    // Un carro de frente: pita y te devuelve a tu carril
    for (const { m } of this.j.mundo.paisaje.trafico.lista) if (m.visible && Math.abs(m.position.x - this.s) < 14 && Math.abs(m.position.z - this.z) < 2 && this.reloj - (this.pito || 0) > 2) { this.pito = this.reloj; son.pito(); this.dir = 5; this.vel *= 0.55; this.j.ui.decir('Venía un carro de frente. Quédate en tu carril, el de la derecha.', { titulo: '¡Cuidado!', tipo: 'mal' }); }
  }

  #ponerCamioneta(dt, a, curva = 0) {
    const { mundo } = this.j; const c = mundo.camioneta; const enGrua = this.modo === 'grua';
    const salto = Math.min(1, this.vel / 7) * (this.z > -1.9 ? 0.012 : 0.0035);
    const k = 1 - Math.exp(-dt * 6);
    c.position.set(this.s, (enGrua ? PLATAFORMA : 0) + Math.sin(this.s * 2.3) * salto + Math.sin(this.s * 5.1) * salto * 0.6, this.z);
    c.rotation.z += (entre(a * 0.007, -0.03, 0.03) - c.rotation.z) * k;
    c.rotation.x += (entre(-curva * this.vel * this.vel * 0.03, -0.03, 0.03) - c.rotation.x) * k;
    const giro = this.modo === 'llega' ? this.incl : -this.dir / Math.max(5, this.vel) * 0.7;
    c.rotation.y += (giro - c.rotation.y) * k;
    if (enGrua) { mundo.paisaje.grua.position.set(this.s + 0.75, 0, this.z); c.rotation.set(0, 0, 0); } else {
      mundo.timon.girar(-(this.dir * 0.5 + curva * 38)); mundo.girarRuedas(this.s / 0.355, -(this.dir * 0.05 + curva * 3));
    }
    mundo.sombraCarro.position.set(this.s, 0.008, this.z); mundo.sombraCarro.rotation.z = c.rotation.y; mundo.sombraCarro.visible = !enGrua;
    mundo.paisaje.poner(this.s);
    son.rodar(enGrua ? 0.7 : this.vel / 18);
  }

  // Sonido, temblor y síntomas mientras el motor trabaja
  #motor(dt) {
    const { mundo } = this.j; const r = this.vueltas;
    son.vueltas(r); mundo.revoluciones = r;
    mundo.efectos.fuerza = 0.35 + r;
    this.tic = (this.tic || 0) - dt;
    const oye = this.falla.sonido && (this.modo === 'viaje' || this.modo === 'neutro');
    if (oye && this.tic <= 0 && (r > 0.3 || this.falla.sonido === 'golpeteo')) { son.sintoma(this.falla.sonido, 1); this.tic = 1; }
    this.j.camara.tiembla = this.viaje.vibra || this.falla.vibra ? 0.0035 * r : 0.0008 * r;
  }
}
