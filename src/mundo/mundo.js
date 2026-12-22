// Arma la escena y ofrece acciones sobre piezas: quitar, poner, resaltar, fantasma.
import * as THREE from 'three';
import { mat } from '../nucleo/materiales.js';
import { animar, esperar, llevar, quatDe } from '../nucleo/animacion.js';
import { son } from '../nucleo/sonido.js';
import { LUGARES as P, MOTOR_X } from './medidas.js';
import { crearLetreros } from './letreros.js';
import { crearTaller } from './taller.js';
import { crearCamioneta } from './camioneta.js';
import { crearMotor } from './motor.js';
import { crearFrente } from './frente.js';
import { crearRefrigeracion } from './refrigeracion.js';
import { crearCombustible } from './combustible.js';
import { crearAire } from './aire.js';
import { crearCarretera } from './carretera.js';
import { crearPaisaje, HORIZONTE } from './paisaje.js';
import { crearTransmision } from './transmision.js';
import { crearEquipos } from './equipos.js';
import { crearHerramientas, surtir } from './herramientas3d.js';
import { crearCliente, crearOcupantes } from './cliente.js';
import { crearEfectos } from './efectos.js';
import { GuiaPiso } from './guiaPiso.js';
import { Navegacion } from './navegacion.js';
import { devolverTrozos, Trozo } from './trozos.js';
import { Interior } from './interior.js';
import { vidrioDe, graduar } from './colores.js';
import { olvidarTornillos } from './tornillos.js';

const ROSCA = 0.35; // qué parte del camino sale dando vueltas una pieza enroscada

export class Mundo {
  constructor(escena) {
    this.escena = escena;
    this.piezas = {};
    const letreros = crearLetreros();
    const antes = new Set(escena.children);
    const { sombraCarro } = crearTaller(escena, letreros);

    this.camioneta = new THREE.Group();
    this.motor = new THREE.Group();
    this.motor.position.x = MOTOR_X;
    this.camioneta.add(this.motor);
    escena.add(this.camioneta);

    const registrar = this.#registrar;
    Object.assign(this, crearCamioneta(registrar, this.camioneta, letreros)); // cuerpo, capo, puerta, timon, girarRuedas
    crearMotor(registrar, letreros);
    crearRefrigeracion(registrar, letreros);
    crearFrente(registrar, letreros);
    crearCombustible(registrar);
    crearAire(registrar, letreros);
    crearTransmision(registrar);
    this.interior = new Interior(this.motor); // cigüeñal, pistones, válvulas: se ven con el motor de vidrio o sin el cárter
    Object.assign(this, crearEquipos(escena, registrar, this.camioneta, sombraCarro));
    // Todo lo creado hasta aquí es del taller y se oculta en carretera
    this.delTaller = escena.children.filter((o) => !antes.has(o) && o !== this.camioneta && o !== sombraCarro);
    this.sombraCarro = sombraCarro;
    this.carretera = crearCarretera(escena, registrar, letreros);
    this.paisaje = crearPaisaje(escena, letreros);
    this.niebla = new THREE.Fog(HORIZONTE, 75, 265);
    this.herramientas = crearHerramientas(escena, this.piezas);
    this.cliente = crearCliente(escena);
    this.ocupantes = crearOcupantes(this.camioneta);
    this.letreros = letreros;
    this.efectos = crearEfectos(this.motor, this.camioneta, this.piezas);

    // Un solo fantasma reutilizable: muestra dónde va la pieza que falta.
    this.fantasma = new THREE.Mesh(new THREE.BufferGeometry(), mat.fantasma);
    this.fantasma.visible = false;
    this.fantasma.userData = { clase: 'pieza', fantasma: true };
    // Flecha amarilla que señala el objetivo.
    const cono = new THREE.ConeGeometry(0.07, 0.16, 4);
    cono.rotateX(Math.PI);
    this.flecha = new THREE.Mesh(cono, new THREE.MeshBasicMaterial({ color: 0xf5b01e, depthTest: false, transparent: true }));
    this.flecha.renderOrder = 10;
    this.flecha.visible = false;
    escena.add(this.flecha);
    this.guiaPiso = new GuiaPiso(escena); // camino y aro: a dónde ir

    this.interactivos = [
      ...Object.values(this.piezas).filter((p) => !p.fijo).map((p) => p.malla),
      ...Object.values(this.herramientas), this.cliente, this.fantasma, this.cuerpo,
    ];
    this.cuerpo.userData = { clase: 'carroceria', id: 'carroceria' };
    this.nav = new Navegacion(() => this.#obstaculos());
    this.vibrar = 0; this.revoluciones = 0;
    this.fondo = 0x3b4650;
    this.abrirCapo(1);
    this.escenario('taller');
  }

  // Cambia entre el taller y la carretera. enCaso: el arreglo se hace ahí mismo, con las lonas puestas.
  escenario(cual, enCaso = true) {
    const via = cual === 'carretera';
    this.enVia = via; this.enCaso = enCaso;
    this.delTaller.forEach((o) => { o.visible = !via; });
    this.carretera.ver(via, enCaso); this.paisaje.ver(via);
    for (const p of Object.values(this.piezas)) if (p.soloEn) p.malla.visible = p.soloEn === cual && !p.oculta && (!via || enCaso);
    if (via) for (const m of Object.values(this.herramientas)) m.visible = false;
    const l = via ? P.clienteVia : P.cliente;
    this.cliente.position.set(l.x, 0, l.z); this.cliente.rotation.y = l.giro; this.cliente.visible = true;
    this.cliente.userData.lugar = [l.x + Math.sin(l.giro) * 1.05, l.z + Math.cos(l.giro) * 1.05];
    this.quietar();
    this.#cielo(via);
  }

  #cielo(via) {
    this.fondo = via ? HORIZONTE : 0x3b4650;
    this.escena.background.set(this.fondo); this.escena.fog = via ? this.niebla : null;
  }

  // La camioneta vuelve a su puesto, derecha y en el piso.
  quietar() {
    this.camioneta.position.set(0, 0, 0); this.camioneta.rotation.set(0, 0, 0);
    this.sombraCarro.position.set(0, 0.008, 0); this.sombraCarro.rotation.z = 0; this.sombraCarro.visible = true;
    this.girarRuedas(0, 0); this.timon.girar(0);
    this.paisaje.grua.visible = false; this.paisaje.trafico.vaciar(false); this.paisaje.poner(0);
  }

  // Saca la camioneta del taller a la vía para la prueba de ruta, y después la devuelve todo como estaba.
  aLaVia(si) {
    if (si) {
      this.guardados = this.escena.children.filter((o) => o.visible && !o.isLight && ![this.camioneta, this.sombraCarro, this.paisaje.grupo].includes(o));
      this.guardados.forEach((o) => { o.visible = false; });
      this.paisaje.ver(true); this.abrirCapo(0); this.#cielo(true);
    } else if (this.guardados) {
      this.guardados.forEach((o) => { o.visible = true; });
      this.guardados = null;
      this.paisaje.ver(this.enVia); this.quietar(); this.abrirCapo(1); this.#cielo(this.enVia);
    }
  }

  // Deja el puesto listo para un caso: escenario, herramientas y repuestos a la mano.
  preparar(caso, lista) {
    this.escenario(caso.escenario || 'taller');
    surtir(this.herramientas, lista.repuestos, this.enVia, lista.herramientas);
  }

  // Estado inicial de la falla: piezas sucias, rotas o caídas.
  averiar(inicio = {}) {
    for (const id of inicio.sucias || []) { const p = this.piezas[id]; p.material = mat.sucio; p.malla.material = mat.sucio; }
    for (const id of inicio.ausentes || []) { this.piezas[id].estado = 'ausente'; this.piezas[id].malla.visible = false; }
    if (inicio.pinchada) { // llanta en el rin: la camioneta queda caída de atrás
      const r = this.piezas.rueda.malla; r.scale.y = 0.9; r.position.y -= 0.02;
      this.camioneta.rotation.set(0.012, 0, 0.012);
    }
  }

  // Registra una pieza del motor, carro o equipo.
  #registrar = (id, malla, op, padre = this.motor) => {
    padre.add(malla);
    const p = { id, malla, padre, ...op, estado: 'montada', pos: malla.position.clone(), quat: malla.quaternion.clone(), material: malla.material, original: malla.material };
    malla.userData = { ...malla.userData, clase: op.equipo ? 'equipo' : 'pieza', id };
    this.piezas[id] = p;
    return p;
  };

  #obstaculos() {
    if (this.enVia) {
      const l = P.lona; const k = P.clienteVia;
      const o = [
        [-7.5, 7.5, -5.5, -1.9], [-2.52, 2.5, -0.92, 0.92], // la vía y la camioneta
        [k.x - 0.2, k.x + 0.2, k.z - 0.2, k.z + 0.2],
      ];
      if (this.enCaso) o.push([l.x - l.ancho / 2, l.x + l.ancho / 2, l.z - l.fondo / 2, l.z + l.fondo / 2], [P.mesa.x - P.mesa.ancho / 2, P.mesa.x + P.mesa.ancho / 2, P.mesa.z - P.mesa.fondo / 2, P.mesa.z + P.mesa.fondo / 2]);
      return o;
    }
    const o = [
      [0.45, 3.95, -5.5, -4.85], [-3.85, -1.35, -5.5, -4.95],
      [P.mesa.x - P.mesa.ancho / 2, P.mesa.x + P.mesa.ancho / 2, P.mesa.z - P.mesa.fondo / 2, P.mesa.z + P.mesa.fondo / 2],
      [6.3, 6.9, 3.1, 3.7], [6.5, 7, 2.15, 2.55], [4.9, 6.7, -3.05, -2.15], [5.65, 7.15, -5.5, -4.35], [-7.3, -4.1, 4.65, 5.5], [6.75, 7.5, -1.2, 0.1], [-7.2, -6.55, -5.4, -5.05], // llantas, sala, compresor y cilindros
      [-0.15, 0.4, 1.6, 1.95], [-0.15, 0.35, -1.95, -1.6],
      [P.cliente.x - 0.2, P.cliente.x + 0.2, P.cliente.z - 0.2, P.cliente.z + 0.2],
    ];
    if (!this.elevador.arriba) o.push([-2.52, 2.5, -0.92, 0.92]);
    for (const [m, r] of [[this.gato, 0.28], [this.bandeja, 0.22]]) {
      if (!m.userData.debajo) o.push([m.position.x - r, m.position.x + r, m.position.z - r, m.position.z + r]);
    }
    return o;
  }

  // Con el capó cerrado no se dibuja el motor: nadie lo ve y el juego va más liviano.
  abrirCapo(t) { this.capo.rotation.z = t * 1.05; this.motor.visible = t > 0.02; }

  abrirPuerta(t) { this.puerta.rotation.y = -t * 1.1; }

  // ---------- Resaltado y señales ----------
  resaltar(obj) {
    if (this.resaltado === obj) return;
    const pintar = (o, m) => { o.material = m; for (const h of o.userData.partes || []) h.material = m; };
    if (this.resaltado) pintar(this.resaltado, this.resaltado.userData.antes);
    this.resaltado = null;
    if (obj && obj !== this.fantasma && obj !== this.cuerpo) {
      obj.userData.antes = obj.material;
      pintar(obj, mat.resalte);
      this.resaltado = obj;
    }
  }

  mostrarFantasma(id) {
    const p = id && this.piezas[id];
    this.fantasma.visible = Boolean(p);
    if (!p) return;
    this.fantasma.geometry = p.malla.geometry;
    this.fantasma.userData.id = id;
    p.padre.add(this.fantasma);
    this.fantasma.position.copy(p.pos);
    this.fantasma.quaternion.copy(p.quat);
  }

  senalar(obj) { this.objetivoFlecha = obj || null; this.flecha.visible = Boolean(obj); }

  // Punto del mundo justo encima de un objeto: ahí va la señal en pantalla.
  encimaDe(obj, v) {
    if (obj.userData.alto) return obj.localToWorld(v.set(0, obj.userData.alto, 0));
    if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
    const { center, radius } = obj.geometry.boundingSphere;
    obj.localToWorld(v.copy(center)); v.y += Math.min(1, radius) * obj.scale.y;
    return v;
  }

  // Vista de circuito: el motor se vuelve de vidrio y por dentro se ve todo moviéndose.
  //   color: cada familia de piezas con su tono · fuertes: las familias que más se notan
  //   ver: lo que se explica ahora, que se ve de verdad (piezas o partes de adentro; 'todo': todo lo de adentro)
  //   extra: 'fuego', lo que pasa en los cilindros; 'agua', el refrigerante que los rodea · oculta: piezas que estorban
  motorTransparente(si, { color = false, fuertes = [], ver = [], extra = [], oculta = [] } = {}) {
    this.resaltar(null);
    for (const p of Object.values(this.piezas)) if (p.padre === this.motor) {
      const real = !si || (ver.includes(p.id) && p.id !== 'bloque');
      p.malla.material = oculta.includes(p.id) ? mat.nada : !real ? vidrioDe(p.id, color) : si && this.interior.partes[p.id] ? mat.interior : p.material; // si por dentro tiene algo que mostrar, queda a medias
      for (const h of p.malla.children) if (h.userData.calca) h.visible = real;
    }
    this.piezas.balancines.malla.visible = !si; // los que se mueven son los de adentro
    for (const [id, n] of [['bomba-agua', 'rodete'], ['turbo', 'eje']]) { const { malla } = this.piezas[id]; const z = Trozo.de(malla, malla.geometry.userData.trozos[n]); if (si) z.esconder(); else if (this.deVidrio) z.volver(); } // y las aletas quietas estorbarían
    this.deVidrio = si;
    this.interior.ver(si, this.piezas.carter.estado !== 'montada');
    if (si) { const todo = ver.includes('todo'); this.interior.destacar(todo ? null : ver, extra); graduar(fuertes, ver.length > 0 && !todo); }
  }

  // Deja solo el motor sobre fondo oscuro para ver el circuito sin distracciones.
  soloMotor(si, como) {
    this.motorTransparente(si, como);
    this.motor.visible = si || this.capo.rotation.z > 0.02;
    this.escena.background.set(si ? 0x0f2136 : this.fondo);
    if (si && !this.ocultos) {
      this.ocultos = [...this.escena.children, ...this.camioneta.children].filter((o) => o.visible && !o.isLight && o !== this.camioneta && o !== this.motor);
      this.ocultos.forEach((o) => { o.visible = false; });
    } else if (!si && this.ocultos) {
      this.ocultos.forEach((o) => { o.visible = true; });
      this.ocultos = null;
    }
  }

  // ---------- Desmontar y montar ----------
  // Cómo sale una pieza. sacar(k): 0 puesta … 1 afuera. Las enroscadas dan una vuelta, a la izquierda para aflojar.
  // n: hacia dónde sale la rosca y delta: cuánto se corre, los dos en el espacio del mundo
  recorrido(id) {
    const p = this.piezas[id]; const s = new THREE.Vector3(...(p.salida || [0, 0, 0])); const n = new THREE.Vector3(); const q = new THREE.Quaternion(); const g = p.padre.getWorldQuaternion(new THREE.Quaternion());
    if (p.giro) { n[p.giro] = Math.sign(s[p.giro]) || 1; s.multiplyScalar(ROSCA); }
    return {
      n: n.clone().applyQuaternion(g), delta: s.clone().applyQuaternion(g),
      sacar(k) {
        p.malla.position.copy(p.pos).addScaledVector(s, k);
        if (p.giro) p.malla.quaternion.copy(p.quat).multiply(q.setFromAxisAngle(n, k * Math.PI * 2));
      },
    };
  }

  // como: función que hace el recorrido a mano. Sin ella, la pieza sale sola.
  async quitar(id, { desecha, como = (r) => animar(1.2, r.sacar) } = {}) {
    const p = this.piezas[id];
    for (const l of p.lleva || []) p.malla.attach(this.piezas[l].malla); // se va con ella
    await como(this.recorrido(id));
    if (p.giro) await llevar(p.malla, p.pos.clone().add(new THREE.Vector3(...p.salida)), null, 0.7);
    p.estado = 'suelta';
    this.efectos.retirada(id);
    if (id === 'carter') this.interior.ver(false, true); // quedan a la vista el cigüeñal y las bielas
    if (p.quieto) return;
    if (desecha) {
      p.estado = 'ausente';
      await animar(0.7, (t) => p.malla.scale.setScalar(1 - t * 0.99));
      p.malla.visible = false;
      return;
    }
    this.escena.attach(p.malla);
    const { pos, quat } = this.#puestoEnMesa(p);
    await llevar(p.malla, pos, quat, 1.6, p.piso ? 0 : 0.25);
  }

  // Coloca la pieza en su sitio. Si es repuesto nuevo, aparece desde las manos.
  async poner(id, { nueva, como = (r) => animar(1.3, (k) => r.sacar(1 - k)) } = {}) {
    const p = this.piezas[id];
    const s = new THREE.Vector3(...(p.salida || [0, 0, 0])).multiplyScalar(p.giro ? ROSCA : 1);
    if (nueva) { p.material = mat.base; p.malla.material = mat.base; p.malla.visible = true; p.malla.scale.setScalar(1); p.padre.attach(p.malla); p.malla.position.copy(p.pos).add(s); p.malla.quaternion.copy(p.quat); }
    p.padre.attach(p.malla);
    p.malla.scale.setScalar(1);
    await llevar(p.malla, p.pos.clone().add(s), p.quat, nueva ? 0.1 : 1.1);
    await como(this.recorrido(id));
    p.malla.position.copy(p.pos); p.malla.quaternion.copy(p.quat);
    p.estado = 'montada';
    if (id === 'carter') this.interior.ver(false);
    for (const l of p.lleva || []) { const x = this.piezas[l]; x.padre.attach(x.malla); x.malla.position.copy(x.pos); x.malla.quaternion.copy(x.quat); }
  }

  // Dos piezas iguales cambian de lugar (la llanta de repuesto pasa a ser la rueda).
  intercambiar(a, b) {
    const x = this.piezas[a].malla; const y = this.piezas[b].malla;
    const pos = x.position.clone(); const quat = x.quaternion.clone();
    x.position.copy(y.position); x.quaternion.copy(y.quaternion); x.scale.setScalar(1);
    y.position.copy(pos); y.quaternion.copy(quat); y.scale.set(1, 0.9, 1);
  }

  #puestoEnMesa(p) {
    if (p.piso === true) return { pos: new THREE.Vector3(P.cardan.x, 0.06, P.cardan.z), quat: quatDe(0, 0, -0.09) };
    const [dx, dz, rot] = p.piso || p.mesa || [0.5, 0, [0, 0, 0]];
    const quat = quatDe(...rot);
    const g = p.malla.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const caja = g.boundingBox.clone().applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(quat));
    if (p.piso) return { pos: new THREE.Vector3(dx, -caja.min.y, dz), quat };
    return { pos: new THREE.Vector3(P.mesa.x + dx, (this.enVia ? 0.012 : P.mesa.alto) - caja.min.y, P.mesa.z + dz), quat };
  }

  // La caja baja y sube siempre sobre el gato. jalar, bombear y meter: funciones que lo hacen a mano, de 0 a 1.
  async bajarCaja({ jalar = (cada) => animar(1.1, cada) } = {}) {
    const p = this.piezas.caja; const v = this.gato.userData.vastago;
    v.attach(p.malla);
    const x = this.gato.position.x;
    await jalar((t) => { this.gato.position.x = x - 0.42 * t; });
    son.elevador(2.4);
    const y = v.position.y;
    await animar(2.4, (t) => { v.position.y = y + (0.98 - y) * t; });
    await llevar(this.gato, new THREE.Vector3(P.gatoAparte.x, 0, P.gatoAparte.z), null, 2.2);
    this.gato.userData.debajo = false;
    p.estado = 'suelta';
  }

  async subirCaja({ bombear = (cada) => animar(1.3, cada), meter = (cada) => animar(1.1, cada) } = {}) {
    const p = this.piezas.caja; const v = this.gato.userData.vastago;
    const x = MOTOR_X - 0.75;
    await llevar(this.gato, new THREE.Vector3(x - 0.42, 0, 0), null, 2.2);
    this.gato.userData.debajo = true;
    const alto = this.#alturaGato();
    await bombear((t) => { v.position.y = 0.98 + (alto - 0.98) * t; });
    await meter((t) => { this.gato.position.x = x - 0.42 * (1 - t); });
    p.padre.attach(p.malla);
    p.malla.position.copy(p.pos); p.malla.quaternion.copy(p.quat);
    p.estado = 'montada';
  }

  #alturaGato() { return this.camioneta.position.y + 0.452 - 0.045; }

  async moverEquipo(id, destino) {
    const m = this[id];
    const sitio = { 'bajo-carter': [MOTOR_X - 0.15, 0.24], 'bajo-caja': [MOTOR_X - 0.75, 0], 'bajo-radiador': [MOTOR_X + 0.76, 0.1], caneca: [P.caneca.x - 0.75, P.caneca.z - 0.1], bidon: [P.bidon.x - 0.75, P.bidon.z], origen: [P[id].x, P[id].z] }[destino];
    const v = m.userData.vastago;
    if (v && destino === 'origen') { const y = v.position.y; await animar(1.5, (t) => { v.position.y = y + (0.92 - y) * t; }); }
    await llevar(m, new THREE.Vector3(sitio[0], 0, sitio[1]), null, Math.max(1.3, Math.hypot(sitio[0] - m.position.x, sitio[1] - m.position.z) / 1.9)); // al paso del mecánico
    m.userData.debajo = destino.startsWith('bajo');
    if (v && m.userData.debajo) { const y = v.position.y; const a = this.#alturaGato(); await animar(1.7, (t) => { v.position.y = y + (a - y) * t; }); }
    if (destino === 'caneca' || destino === 'bidon') {
      await animar(1.2, (t) => { m.rotation.z = -t * 0.9; m.position.y = t * 0.75; }); son.chorro(1.6); await esperar(1.4);
      Object.values(m.userData.liquidos).forEach((l) => { l.visible = false; });
      await animar(1, (t) => { m.rotation.z = -(1 - t) * 0.9; m.position.y = (1 - t) * 0.75; });
      await llevar(m, new THREE.Vector3(P.bandeja.x, 0, P.bandeja.z), null, 1.6);
    }
  }

  async drenar(liquido = 'aceite') {
    this.efectos.cortar();
    this.efectos.chorro(liquido); son.chorro(4.4);
    this.bandeja.userData.liquidos[liquido].visible = true;
    await esperar(4.4);
    this.efectos.chorro(null);
  }

  // ---------- Reinicio completo ----------
  reiniciar() {
    devolverTrozos(); olvidarTornillos();
    this.resaltar(null); this.mostrarFantasma(null); this.senalar(null);
    for (const p of Object.values(this.piezas)) {
      p.padre.add(p.malla);
      p.malla.position.copy(p.pos); p.malla.quaternion.copy(p.quat); p.malla.scale.setScalar(1);
      p.material = p.original; p.malla.material = p.original;
      p.malla.visible = !p.oculta; p.estado = 'montada';
    }
    this.soloMotor(false);
    this.guardados = null; this.abrirPuerta(0); this.piezas.varilla.malla.userData.mojar(null);
    this.escenario('taller');
    surtir(this.herramientas, [], false, []); // tablero completo para la vista del menú
    this.piezas['pernos-carter'].malla.userData.poner(0);
    this.gato.userData.vastago.position.y = 0.92;
    this.gato.userData.debajo = false; this.bandeja.userData.debajo = false;
    Object.values(this.bandeja.userData.liquidos).forEach((l) => { l.visible = false; });
    this.motor.position.set(MOTOR_X, 0, 0); this.motor.rotation.set(0, 0, 0);
    this.grua.position.set(P.grua.x + 0.6, 0, P.grua.z); this.grua.userData.pluma.rotation.z = 0;
    this.efectos.limpiar(); this.efectos.chorro(null); this.efectos.humo(null); this.efectos.parche.visible = false;
    this.camioneta.position.y = 0;
    this.elevador.ocupado = false; this.elevador.arriba = true; this.elevador.mover(false, 0);
    this.elevador.arriba = false; this.elevador.ocupado = false;
    this.abrirCapo(1); this.vibrar = 0; this.revoluciones = 0;
  }

  actualizar(dt, tiempo, camara) {
    this.efectos.actualizar(dt);
    if (this.interior.todo) { this.interior.actualizar(dt); for (const id of ['ventilador', 'polea-ventilador']) this.piezas[id].malla.rotation.x -= dt * 2.8; }
    this.paisaje.actualizar(dt, camara);
    if (this.vibrar) {
      const r = 1 + this.revoluciones * 1.4;
      this.motor.position.y = Math.sin(tiempo * 70) * 0.0022;
      this.motor.rotation.x = Math.sin(tiempo * 47) * 0.004;
      if (this.piezas.correa.estado === 'montada') for (const id of ['ventilador', 'polea-ventilador']) this.piezas[id].malla.rotation.x += dt * 19 * r;
    }
    if (this.objetivoFlecha && this.flecha.visible) {
      const o = this.objetivoFlecha;
      o.getWorldPosition(this.flecha.position);
      const e = THREE.MathUtils.clamp(camara.position.distanceTo(this.flecha.position) * 0.24, 0.2, 1);
      this.flecha.scale.setScalar(e);
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      this.flecha.position.y += Math.min(0.42, o.geometry.boundingSphere.radius + 0.1 * e) + (0.03 + Math.sin(tiempo * 4) * 0.03) * e;
      this.flecha.rotation.y = tiempo * 2;
    }
    this.guiaPiso.actualizar(tiempo);
    mat.fantasma.opacity = 0.3 + Math.sin(tiempo * 4) * 0.12;
  }
}
