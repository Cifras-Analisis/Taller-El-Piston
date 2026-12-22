// Nitidez automática: si el PC no alcanza a dar 60 cuadros por segundo, dibuja con menos pixeles.
// Cuando lleva un rato fluido, prueba a subir otra vez. Así el juego no se traba en equipos modestos.
const PASOS = [1.5, 1.25, 1, 0.8];
const LENTO = 19;   // ms por cuadro, en promedio: más que esto se nota
const FLUIDO = 17.6;

export class Nitidez {
  // tope: la mayor nitidez permitida (pixeles por punto de pantalla)
  constructor(renderer, tope) {
    this.renderer = renderer;
    this.pasos = [tope, ...PASOS.filter((p) => p < tope - 0.05)]; this.i = 0;
    this.suma = 0; this.cuadros = 0; this.malas = 0; this.buenas = 0;
    this.espera = 12; this.subio = 999; // segundos fluidos que pide antes de subir, y hace cuánto subió
    // Cronómetro de la tarjeta gráfica: dice si la culpa es de ella. No todos los navegadores lo tienen.
    this.gl = renderer.getContext(); this.cronometro = this.gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.gpu = null;
  }

  get valor() { return this.pasos[this.i]; }

  // Se llama justo antes y justo después de dibujar. Mide un cuadro a la vez.
  empezar() {
    if (!this.cronometro || this.medida) return;
    this.medida = this.gl.createQuery(); this.midiendo = true; this.gl.beginQuery(this.cronometro.TIME_ELAPSED_EXT, this.medida);
  }

  terminar() {
    const { gl } = this;
    if (this.midiendo) { gl.endQuery(this.cronometro.TIME_ELAPSED_EXT); this.midiendo = false; return; }
    if (!this.medida || !gl.getQueryParameter(this.medida, gl.QUERY_RESULT_AVAILABLE)) return;
    const ms = gl.getQueryParameter(this.medida, gl.QUERY_RESULT) / 1e6;
    if (ms < 200) this.gpu = this.gpu === null ? ms : this.gpu * 0.85 + ms * 0.15;
    gl.deleteQuery(this.medida); this.medida = null;
  }

  // ms: tiempo desde el cuadro anterior
  cuadro(ms) {
    if (ms > 150) { this.suma = this.cuadros = 0; return; } // la ventana estuvo tapada o algo cargó: no cuenta
    this.suma += ms; this.cuadros++;
    if (this.suma < 700) return;
    const medio = this.suma / this.cuadros; const s = this.suma / 1000; this.suma = this.cuadros = 0; this.subio += s;
    if (medio > LENTO) {
      this.buenas = 0;
      if (this.gpu !== null && this.gpu < 11) return; // la tarjeta gráfica va sobrada: bajar la nitidez no ayuda
      this.malas += medio > 27 ? 2 : 1;
      if (this.malas < 2 || this.i === this.pasos.length - 1) return;
      if (this.subio < 10) this.espera = Math.min(this.espera * 2, 240); // subió y no aguantó: la próxima vez espera más
      this.#poner(this.i + 1);
    } else {
      this.malas = 0; this.buenas = medio < (this.gpu === null ? FLUIDO : LENTO) ? this.buenas + s : 0; // con cronómetro basta que la tarjeta tenga aire: hay pantallas que no van a 60
      const costo = this.i && this.gpu * (this.pasos[this.i - 1] / this.valor) ** 2;
      // Con poca carga la tarjeta se frena para ahorrar energía y parece más cansada de lo que está: tras un buen rato fluido, prueba de todos modos.
      if (this.i && this.buenas > this.espera * (costo < 13.5 ? 1 : 2.5)) { this.subio = 0; this.#poner(this.i - 1); }
    }
  }

  #poner(i) { this.i = i; this.malas = this.buenas = 0; this.gpu = null; this.renderer.setPixelRatio(this.valor); }
}
