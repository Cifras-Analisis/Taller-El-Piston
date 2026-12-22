// Dejar un líquido en su nivel: inclinar el galón, esperar a que baje, medir y, si quedó de más, sacarlo.
// El nivel "n" va de 0 (mínimo) a 1 (máximo). Lo que sale del galón pasa por el embudo y se demora en llegar abajo:
// por eso, si mides muy rápido, marca de menos y uno termina echando de más.
import * as THREE from 'three';
import { animar, esperar } from '../nucleo/animacion.js';
import { son } from '../nucleo/sonido.js';
import { V } from './manos.js';
import { medirVarilla, guardarVarilla, trabajar } from './oficios.js';
import { BarraLlenado } from '../ui/llenado.js';
import { preguntarMedida, siQuedaMal, parrafo, medidas } from '../ui/lectura.js';
import { verGrados } from '../ui/grados.js';

const SUBE = new THREE.Vector3(0, 1, 0);
const CAUDAL = 0.55; // cuánto sube el nivel en un segundo, con el galón volteado del todo
const CABE = 0.22;   // lo que alcanza a tener el embudo
const MAX = 1.02;    // hasta aquí todavía se lee "en el máximo"
const JERINGA = 0.3; // lo que saca cada jalón

// Por dónde se echa. boca: en las medidas del motor (o de la camioneta) · eje: hacia dónde abre · tarda: segundos en llegar abajo
// vivo: el nivel se ve mientras echas · chupa: por dónde entra la jeringa y hacia dónde queda
const SITIOS = {
  motor: {
    boca: [0.215, 1.046, 0.055], tapa: 'tapa-aceite', vista: [0.95, 0.72, -0.5], radio: 1, tarda: 2.2, chupa: [[-0.06, 0.95, -0.366], [0, 0.834, -0.551], [0.5, 0.45, -1]],
    titulo: 'Echa el aceite', botones: { medir: 'Medir con la varilla', sacar: 'Sacar un poco', cerrar: 'Tapar', grados: '¿Qué es 15W-40?' },
    empieza: 'Deja el clic oprimido: el galón se inclina. Para en la rayita, espera y mide.', bajando: 'Espera: todavía va bajando al cárter. Si mides ya, marca menos de lo que hay.', listo: 'Ya bajó todo. Mide con la varilla.', falta: 'Ya bajó todo. Mídelo, o échale otro poco hasta la rayita.',
  },
  radiador: {
    boca: [0.78, 1.038, 0.1], vista: [0.5, 0.95, 0.75], radio: 0.9, tarda: 0.5, burbuja: true, cabe: 0,
    titulo: 'Llena el radiador', botones: { medir: 'Mirar la boca', cerrar: 'Listo el radiador' },
    empieza: 'Echa despacio: por la misma boca tiene que salir el aire.', bajando: 'Espera a que termine de bajar.', listo: 'Mira la boca: el líquido debe llegar hasta arriba.', falta: 'Le falta para llegar a la rayita. Échale otro poco, despacio.',
  },
  deposito: {
    boca: [-0.285, 1.0, -0.59], pieza: 'deposito', vista: [0.55, 0.8, 0.62], radio: 0.54, tarda: 0.15, vivo: true, chupa: [[-0.285, 1.0, -0.59], [0.12, 1, 0.1], [0.55, 0.62, 0.62]], desde: -0.35,
    titulo: 'Ahora el depósito', botones: { sacar: 'Sacar un poco', cerrar: 'Tapar' },
    empieza: 'Échale hasta que quede entre las dos rayas. Está frío: al calentarse sube solo.',
  },
  tanque: {
    boca: [-2.12, 0.9, -0.845], base: 'camioneta', pieza: 'boca-tanque', eje: [0, 0.86, -0.51], vista: [0.75, 0.55, -1], radio: 1.15, tarda: 0.2, galon: 1.3,
    titulo: 'Echa el ACPM', botones: { cerrar: 'Tapar' }, empieza: 'Échalo todo. Un poquito no basta: la manguera vuelve a chupar aire.',
  },
};
const PASOS = { aceite: () => ['motor'], refrigerante: (t) => (t.deposito === false ? ['radiador'] : ['radiador', 'deposito']), acpm: () => ['tanque'] };
const comoEs = (n) => (n < 0 ? 'bajo' : n > MAX ? 'alto' : 'bien');

// Hace el paso completo. Devuelve { excesos, perfecto }: cuántas veces tapaste con el nivel mal y si nunca te pasaste.
export async function llenar(j, t) {
  const r = { excesos: 0, perfecto: true };
  for (const s of PASOS[t.fluido || 'aceite'](t)) { j.llenado = new Llenado(j, t, SITIOS[s], r); await j.llenado.hacer(); }
  j.llenado = null; return r;
}

class Llenado {
  constructor(j, t, s, r) {
    const m = j.manos; const { mundo } = j; this.j = j; this.m = m; this.t = t; this.s = s; this.r = r; this.v = m.vertido; this.id = t.fluido || 'aceite';
    this.n = s.desde ?? t.desde; this.conEmbudo = t.herramienta === 'embudo' && !s.vivo;
    this.embudo = 0; this.camino = 0; this.salio = 0; this.regado = 0; this.k = 0; this.glu = 0; this.burbuja = s.burbuja; this.aviso = 0;
    this.medido = null; this.echando = false; this.tramo(this.n < -1 ? -0.12 : 0.6);
    const base = s.base ? mundo[s.base] : mundo.motor; base.updateWorldMatrix(true, false); this.base = base;
    this.boca = base.localToWorld(V(s.boca)); this.eje = V(s.eje || [0, 1, 0]).normalize();
    this.barra = new BarraLlenado(s.botones, (cual) => this.escoger(cual)); this.barra.regla.dataset.liquido = this.id;
  }

  // Cuánto conviene echar ahora: hasta la rayita de la barra. En modo mecánico no hay rayita.
  tramo(meta) { this.meta = meta; this.inicio = this.salio; this.largo = Math.max(0.12, meta - this.total) / 0.7; }

  get total() { return this.n + this.camino + this.embudo; }

  get vacio() { return this.s.galon !== undefined && this.salio >= this.s.galon; }

  // El radiador se llena hasta la boca: de ahí en adelante el embudo ya no baja
  get topado() { return this.s.cabe !== undefined && this.n >= this.s.cabe; }

  escoger(cual) { if (cual === 'grados') { verGrados(this.j.ui.dialogos); return; } this.sigue = cual; this.j.gestos.parar(); }

  async hacer() {
    await this.#destapar();
    for (;;) {
      await this.#echar();
      if (this.sigue === 'medir') await this.#medir(); else if (this.sigue === 'sacar') await this.#sacar(); else if (await this.#cerrar()) break;
    }
    if (this.regado > 0.03) await this.#limpiar();
    await this.#tapar();
  }

  // ---------- Echar ----------
  async #echar() {
    const { m, s, v, t, boca } = this; this.sigue = null; m.tomar(null);
    m.acercar(boca.clone().addScaledVector(SUBE, this.conEmbudo ? 0.13 : s.vivo ? -0.02 : 0.07), V(s.vista).normalize(), s.radio);
    v.poner({ galon: t.repuesto, embudo: this.conEmbudo, boca, eje: this.eje, hacia: m.der.clone().setY(0).normalize().negate(), liquido: this.id });
    this.inclinar(0); this.echando = true; this.#pintar();
    await this.j.gestos.hacer({
      tipo: 'verter', titulo: s.titulo, punto: () => v.agarres.asa, inclinar: (k) => this.inclinar(k), estado: () => this.estado(), mal: () => this.regando || this.lleno > 0.86,
      mas: [this.barra.regla], botones: this.barra.botones, automatico: (dar) => this.#solo(dar), basta: () => this.basta(), quieto: () => this.k < 0.02 && (this.topado || this.embudo + this.camino < 0.04), toca: () => this.toca(),
    });
    this.inclinar(0); this.echando = false; v.fluir(0, 0);
  }

  inclinar(k) {
    const { m, v } = this; this.k = k; v.inclinar(k); const { asa, largo, fondo, abajo } = v.agarres;
    m.empunar(asa, largo, m.codo.clone().addScaledVector(m.der, 0.6)); m.manos.apoyar(fondo, abajo, m.der.clone().addScaledVector(m.arriba, -0.35).addScaledVector(m.atras, 0.7), 1, 0.05);
  }

  get lleno() { return this.embudo / CABE; }

  cuadro(dt) {
    if (!this.echando && !(this.embudo + this.camino > 1e-3)) return;
    const { s } = this; const f = this.echando && !this.vacio ? Math.max(0, (this.k - 0.42) / 0.58) : 0; const q = f * CAUDAL * dt;
    this.salio += q; this.regando = false;
    if (this.conEmbudo) {
      this.embudo += q; const baja = this.topado ? 0 : Math.min(this.embudo, (0.42 * Math.sqrt(this.lleno) + 0.05) * dt); this.embudo -= baja; this.camino += baja;
      if (this.embudo > CABE) { this.regado += this.embudo - CABE; this.embudo = CABE; this.regando = f > 0; }
    } else if (this.topado) { this.regado += q; this.regando = q > 0; } else this.camino += q;
    const llega = this.camino * (1 - Math.exp(-dt / s.tarda)); this.camino -= llega; this.n += llega;
    if (this.burbuja && this.n > -0.32) { this.burbuja = false; this.n -= 0.55; this.aviso = 3.2; this.tramo(0.05); for (const c of [0, 0.22, 0.4]) son.glu(c); } // el aire atrapado sale de golpe y el nivel baja
    this.aviso = Math.max(0, this.aviso - dt);
    if (q > 0) { this.medido = null; if ((this.glu += dt) > 0.24) { this.glu = 0; son.vierte(f); } }
    if (!this.echando) return;
    this.v.fluir(f, this.lleno); this.#mostrar(); this.#pintar();
  }

  // El depósito es de plástico: el nivel se ve por fuera
  #mostrar() { if (this.s.pieza === 'deposito') this.j.mundo.piezas.deposito.malla.userData.nivel(this.n); }

  #pintar() {
    const guiado = this.j.partida.modo === 'aprendiz'; const p = (this.salio - this.inicio) / this.largo;
    this.barra.pintar(this.s.galon ? this.salio / this.s.galon : p, guiado && !this.s.galon ? 0.7 : null, guiado && !this.s.galon && this.s.cabe === undefined && this.total > MAX); this.barra.regla.hidden = Boolean(this.s.vivo);
    if (this.s.vivo && this.n > MAX) this.barra.ver('sacar', true);
    this.barra.sigue(this.k < 0.05 && this.basta() && (this.topado || this.embudo + this.camino < 0.05) ? this.toca() : null); // mientras baja, no apura a medir
  }

  // Lo que dice la barra de abajo en cada momento
  estado() {
    const { s, medido } = this; const resto = this.embudo + this.camino;
    if (this.regando) return '¡Se está regando! Endereza el galón.';
    if (this.aviso > 0) return '¡Glu, glu! Salió una burbuja de aire y el líquido bajó. Por eso se echa despacio.';
    if (this.vacio) return 'Ya salió todo. Tapa el tanque.';
    if (this.topado && this.embudo > 0.02) return 'El embudo ya no baja: el radiador se llenó. Mira la boca.';
    if (this.lleno > 0.86) return 'Más despacio: el embudo se está llenando.';
    if (s.vivo && this.salio) return this.n < 0 ? 'Todavía está por debajo de la raya de abajo.' : this.n <= MAX ? 'Está entre las dos rayas. Para ahí y tápalo.' : 'Se pasó de la raya de arriba. Saca un poco.';
    if (this.k > 0.42) return 'Va bajando por el embudo. Si arrastras hacia abajo, sale más.'.replace(this.conEmbudo ? '' : ' por el embudo', '');
    if (resto > 0.05) return s.bajando || 'Va bajando.';
    if (medido === 'bajo') return 'Le falta. Échale un poquito, hasta la rayita, y mide otra vez.';
    if (medido === 'alto') return 'Tiene de más. Oprime "Sacar un poco".';
    if (medido === 'bien') return s.cabe === 0 ? 'Está lleno hasta la boca.' : 'Está entre los dos puntos. Ya la puedes tapar.';
    if (!this.salio) return this.n >= 0 && !s.vivo ? 'Mide primero: de pronto ya está bien.' : s.empieza;
    if (s.falta && this.j.partida.modo === 'aprendiz' && !this.basta()) return s.falta;
    return s.listo || s.empieza;
  }

  // ¿Ya no toca echar más? Lo usan la barra y el mecánico cuando lo hace solo.
  basta() { return this.vacio || (this.s.vivo ? this.n >= 0 : this.s.galon === undefined && (this.medido === 'bien' || this.medido === 'alto' || (this.n >= 0 && !this.salio) || this.total >= this.meta || this.topado)); }

  toca() { return this.s.vivo ? (this.n > MAX ? 'sacar' : 'cerrar') : this.s.galon ? 'cerrar' : { bien: 'cerrar', alto: 'sacar' }[this.medido] || 'medir'; }

  // Tecla N, o las pruebas: echa lo que hace falta y sigue con lo que toca
  async #solo(dar) {
    while (this.s.vivo ? this.total < this.meta : !this.basta()) await dar(0.1, () => this.inclinar(Math.min(0.72, this.k + 0.06)));
    const de = this.k; await dar(0.35, (k) => this.inclinar(de * (1 - k))); while (this.embudo + this.camino > 0.04 && !this.topado) await dar(0.2, () => {});
    this.sigue = this.toca();
  }

  // ---------- Medir ----------
  async #medir() {
    const { j, m, s, v } = this; const { mensajes } = j.ui; v.descubrir();
    if (s.cabe !== undefined) { // radiador: se mira por la boca
      const lleno = this.n > -0.06; this.embudo = 0;
      m.tomar(null); m.manos.quitar(); m.acercar(this.boca, new THREE.Vector3(0.35, 1, 0.55).normalize(), 0.4); v.descubrir(this.n > -0.4 ? -0.003 + Math.min(0, this.n) * 0.03 : undefined); await esperar(0.9);
      this.medido = lleno ? 'bien' : 'bajo'; if (!lleno) this.tramo(0.05);
      await j.ui.decir(lleno ? 'El líquido llega hasta la boca. Así debe quedar: si queda un espacio, ahí se guarda aire.' : 'Todavía no llega a la boca. Sigue echando de a poquitos.', { titulo: lleno ? 'Radiador lleno' : 'Le falta', tipo: lleno ? 'bien' : 'info' });
      return;
    }
    const n = await medirVarilla(m, () => this.n); this.medido = comoEs(n); this.sobra = n;
    await preguntarMedida(mensajes, { medida: this.id, lee: n, es: this.medido });
    if (this.medido === 'bajo') this.tramo(0.62);
    if (this.medido === 'alto') {
      this.r.perfecto = false; this.barra.ver('sacar', true);
      if (!this.explico) await j.ui.decir([parrafo('Por qué es malo', medidas[this.id].alto.pasa), parrafo('Cómo se corrige', medidas[this.id].alto.corrige), `Aquí lo hacemos con la jeringa. Por lo que marca la varilla, ${this.jalones > 1 ? `son unos ${this.jalones} jalones` : 'basta con un jalón'}. Después se mide otra vez.`], { titulo: 'Quedó de más: hay que sacarlo', tipo: 'mal' });
      this.explico = true;
    }
    await guardarVarilla(m);
  }

  // ---------- Corregir ----------
  // Cuántos jalones de jeringa faltan, según lo que marcó la varilla. En el depósito el nivel se ve: va de a uno.
  get jalones() { return this.s.vivo ? 1 : Math.max(1, Math.min(6, Math.ceil(((this.sobra ?? 1) - 0.85) / JERINGA))); }

  async #sacar() {
    const { m, s, v, base } = this; const [b, e, vista] = s.chupa; const boca = base.localToWorld(V(b)); const eje = V(e).normalize(); const { varilla } = this.j.mundo.piezas; const veces = this.jalones; this.sobra = 0;
    v.descubrir(); m.tomar(null); if (s.tapa) varilla.malla.visible = false; // la varilla se saca para meter la manguerita
    m.acercar(boca.clone().addScaledVector(eje, 0.17), V(vista).normalize(), 0.7); v.ponerJeringa(boca, eje);
    const manos = () => { m.empunar(v.embolo, m.der, m.codo); m.manos.apoyar(v.cuello.addScaledVector(m.atras, 0.012), m.atras, m.der.clone().negate().addScaledVector(m.arriba, -0.7).addScaledVector(m.atras, 0.4), 1, 0.03); };
    manos(); await esperar(0.5);
    for (let i = 1; i <= veces; i++) {
      if (i > 1) { // la saca, la vacía a un lado en el tarro y vuelve a meter la manguerita
        const sitio = v.jeringa.position.clone(); const lado = eje.clone().multiplyScalar(0.1).addScaledVector(m.der, 0.12); const correr = (k) => { v.jeringa.position.copy(sitio).addScaledVector(lado, k); manos(); };
        await animar(0.4, correr); son.vierte(0.5); await animar(0.6, (k) => { v.chupar(1 - k); manos(); }); await animar(0.4, (k) => correr(1 - k));
      }
      const de = this.n;
      await m.jalar({ titulo: `Jala el émbolo: chupa lo que sobra${veces > 1 ? ` (${i} de ${veces})` : ''}`, sube: true, punto: () => v.embolo, origen: v.embolo, recorrido: eje.clone().multiplyScalar(v.largo), cada: (k) => { this.n = de - JERINGA * k; v.chupar(k); manos(); this.#mostrar(); } });
    }
    son.toc(); await esperar(0.6); v.jeringa.visible = false; varilla.malla.visible = true; this.medido = null; if (this.n < 0.2) this.tramo(0.62);
  }

  // Se regó: hay que limpiarlo, porque después parece una fuga
  async #limpiar() {
    const { j, m, s, id } = this; this.v.quitar(); j.cinturon.enMano();
    await j.ui.decir({ aceite: 'Se regó un poco. El aceite sobre el motor caliente huele a quemado y después parece una fuga. Se limpia ya.', refrigerante: 'Se regó un poco. El refrigerante es venenoso y sabe dulce: los perros se lo toman. Se limpia ya.', acpm: 'Se regó un poco. El ACPM es resbaloso y se puede prender. Se limpia ya.' }[id], { titulo: 'Se regó', tipo: 'mal' });
    const objetivo = s.tapa || s.pieza || 'radiador'; const [x, y, z] = s.boca;
    await trabajar(m, { objetivo, vista: s.base ? undefined : objetivo, herramienta: 'trapo', accion: 'Limpia lo que se regó', gesto: { tipo: 'frotar', mugre: 'grasa', ...(!s.base && { en: [x, y - 0.03, z] }) } });
  }

  // ---------- Tapar ----------
  // Devuelve true si quedó bien. Si no, cuenta qué le pasaría al motor y deja corregir.
  async #cerrar() {
    const { j, s, id, r } = this; const mal = (texto, titulo = 'Todavía no') => { son.error(); return j.ui.decir(texto, { titulo, tipo: 'mal' }); };
    if (s.galon !== undefined) { if (this.vacio) return true; r.excesos++; await mal(siQuedaMal(id, 'bajo'), 'Todavía es muy poquito'); return false; }
    if (s.vivo) this.medido = comoEs(this.n);
    if (!this.medido) { await mal('Nunca se tapa sin medir: a ojo es fácil quedarse corto o pasarse.', 'Mide primero'); return false; }
    if (this.medido !== 'bien') { r.excesos++; await mal(siQuedaMal(id, this.medido), 'Así no puede quedar'); return false; }
    if (!s.vivo && s.cabe === undefined && comoEs(this.total) === 'alto') { this.medido = null; await mal('Mediste antes de que bajara todo, y con lo que faltaba quedó de más. Espera un momento y mide otra vez.', 'El nivel subió'); return false; }
    return true;
  }

  async #destapar() {
    const { j, m, s } = this; const { piezas } = j.mundo;
    if (s.tapa) { const p = piezas[s.tapa]; await m.pieza(s.tapa, j.mundo.recorrido(s.tapa), { titulo: 'Destapa la boca de llenado' }); await animar(0.5, (k) => p.malla.position.setY(p.pos.y + 0.04 + 0.1 * k)); p.malla.visible = false; }
    if (s.pieza) { son.rosca(); piezas[s.pieza].malla.userData.destapar(true); }
  }

  async #tapar() {
    const { j, m, s, v } = this; const { piezas } = j.mundo; if (v.quitar()) j.cinturon.enMano();
    if (s.tapa) { piezas[s.tapa].malla.visible = true; await m.pieza(s.tapa, j.mundo.recorrido(s.tapa), { entra: true, titulo: 'Tapa bien la boca de llenado' }); }
    if (s.pieza) { piezas[s.pieza].malla.userData.destapar(false); son.toc(); await esperar(0.5); }
  }
}
