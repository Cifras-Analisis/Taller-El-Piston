// Chevrolet Luv 2002: junta carrocería, capó, cabina, ruedas, vano del motor y chasís.
import { Constructor, A } from '../nucleo/constructor.js';
import { Trozo } from './trozos.js';
import { mat } from '../nucleo/materiales.js';
import { carroceria, capo as formaCapo, puertaConductor, vidrios, BISAGRA, PINTURA2, EJE_DEL, EJE_TRAS } from './carroceria.js';
import { crearRuedas } from './ruedas.js';
import { crearCabina } from './cabina.js';
import { crearVano } from './vano.js';
import { MOTOR_X } from './medidas.js';

export function crearCamioneta(registrar, grupo, atlas) {
  const cuerpo = carroceria().malla([0, 0, 0], mat.carro);
  cuerpo.name = 'carroceria';
  grupo.add(cuerpo);
  const vidrio = vidrios().malla([0, 0, 0], mat.vidrio);
  vidrio.renderOrder = 3;
  grupo.add(vidrio);
  const cabina = crearCabina(grupo);
  const vano = crearVano(grupo);

  // Letreros: LUV en puertas, CHEVROLET en la tapa, placas y avisos del vano
  const D = -Math.PI / 2;
  grupo.add(atlas.varios([
    ['luv', 0.27, 0.075, [0.42, 0.785, 0.853], [-0.02, 0, 0]],
    ['chevrolet', 0.78, 0.1, [-2.437, 0.8, 0], [0, D, 0]],
    ['placa', 0.34, 0.16, [2.462, 0.68, 0], [0, -D, 0]],
    ['placa', 0.3, 0.14, [-2.444, 0.645, 0], [0, D, 0]],
    ['atencion', 0.17, 0.062, [MOTOR_X + 0.845, 0.9425, -0.14], [D, 0, -D]],
    ['isuzu', 0.15, 0.036, [MOTOR_X + 0.48, 0.9464, -0.626], [D, 0.036, Math.PI]],
  ], true));

  // Puerta del conductor: gira en sus bisagras y desde aquí se prende el motor
  const eje = [0.62, 0.78, -0.8];
  const puerta = puertaConductor().malla(eje, mat.carro);
  const vp = vidrios(true).malla([0, 0, 0], mat.vidrio);
  vp.position.set(-eje[0], -eje[1], -eje[2]); vp.renderOrder = 3; vp.raycast = () => {};
  const lp = atlas.letrero('luv', 0.27, 0.075, [0.42 - eje[0], 0.785 - eje[1], -0.853 - eje[2]], [0.02, Math.PI, 0], true);
  lp.raycast = () => {};
  puerta.add(vp, lp);
  registrar('tablero', puerta, { vista: [-0.35, 0.5, -1], radio: 2.8, abajo: [-0.55, -1.3], arriba: [-0.55, -1.3] }, grupo);

  const capo = formaCapo().malla([0, 0, 0], mat.carro);
  capo.position.set(...BISAGRA);
  registrar('capo', capo, { fijo: true, salida: [0, 0.9, 0] }, grupo);

  const girarRuedas = crearRuedas(registrar, grupo);

  // Boca del tanque y punta del escape
  const bt = new Constructor();
  bt.caja(0.17, 0.17, 0.012, PINTURA2, [-2.12, 0.9, -0.838], [0, 0, 0], 0.005).cil(0.033, 0.033, 0.003, ['#101316', 0, 0.8], [-2.12, 0.9, -0.845], 'z', 20).aro(0.034, 0.004, A.negro, [-2.12, 0.9, -0.846], 'z', 22).torno([[0.05, 0], [0.05, 0.02], [0.042, 0.03], [0, 0.032]], A.negro, [-2.12, 0.9, -0.84], 'z', 20, [1, -1, 1]).caja(0.07, 0.016, 0.014, A.rojo, [-2.12, 0.9, -0.873], [0, 0, 0], 0.005).marcar('tapa', 2);
  const mBoca = bt.malla([-2.12, 0.9, -0.855]); mBoca.userData.destapar = (si) => { const t = Trozo.de(mBoca, mBoca.geometry.userData.trozos.tapa); if (si) t.esconder(); else t.volver(); };
  registrar('boca-tanque', mBoca, { vista: [-0.3, 0.4, -1], radio: 1.3, abajo: [-2.1, -1.4], arriba: [-2.1, -1.4] }, grupo);
  const pe = new Constructor();
  pe.torno([[0.024, -0.08], [0.031, -0.08], [0.031, 0.075], [0.034, 0.08], [0.027, 0.08], [0.025, -0.05]], A.acero, [-2.45, 0.37, 0.63], 'x', 20, [1, -1, 1]).cil(0.024, 0.024, 0.004, A.negro, [-2.45, 0.37, 0.63], 'x', 14);
  registrar('escape', pe.malla([-2.45, 0.37, 0.63]), { vista: [-0.9, 0.45, 0.9], radio: 2.3, abajo: [-3.1, 1.3], arriba: [-3.1, 1.3] }, grupo);

  // Chasís, ejes, tanque y escape
  const h = new Constructor();
  const viga = ['#2a3036', 0.4, 0.6];
  for (const z of [-0.45, 0.45]) {
    h.caja(4.4, 0.11, 0.06, viga, [-0.08, 0.44, z], [0, 0, 0], 0.012);
    for (let i = 0; i < 3; i++) h.tubo([[EJE_TRAS - 0.58 + i * 0.14, 0.43 - i * 0.02, z * 1.12], [EJE_TRAS, 0.31 - i * 0.012, z * 1.12], [EJE_TRAS + 0.6 - i * 0.14, 0.43 - i * 0.02, z * 1.12]], 0.013, viga, 14); // ballestas
    h.capsula([1.55, 0.34, z], [1.55, 0.31, z * 1.4], 0.035, viga); // tijeras
    h.capsula([1.55, 0.52, z], [1.55, 0.5, z * 1.36], 0.026, viga);
    h.capsula([1.45, 0.36, z * 1.27], [1.45, 0.66, z * 1.2], 0.026, A.amarillo); // amortiguadores
    h.cil(0.13, 0.13, 0.025, A.hierro, [EJE_DEL, 0.36, z * 1.38], 'z', 24);
  }
  for (const x of [2.1, -0.55, -2.15]) h.caja(0.07, 0.09, 0.86, viga, [x, 0.44, 0], [0, 0, 0], 0.012);
  h.caja(0.09, 0.05, 0.9, viga, [1.78, 0.375, 0], [0, 0, 0], 0.012); // travesaño delantero
  h.cil(0.045, 0.045, 1.2, viga, [EJE_TRAS, 0.36, 0], 'z', 16);
  h.esfera(0.13, A.hierro, [EJE_TRAS, 0.37, 0], [1, 1, 0.85]);
  h.torno([[0, -0.03], [0.1, -0.03], [0.128, -0.02], [0.13, 0.05], [0.04, 0.055]], A.hierro, [EJE_TRAS, 0.36, 0.58], 'z', 24); // tambor de la rueda que se quita
  for (let i = 0; i < 6; i++) h.cil(0.006, 0.006, 0.12, A.acero, [EJE_TRAS + Math.sin(i * 1.047 + 0.5) * 0.087, 0.36 + Math.cos(i * 1.047 + 0.5) * 0.087, 0.68], 'z', 6);
  h.caja(0.95, 0.18, 0.27, ['#39424a', 0.3, 0.6], [-0.5, 0.45, -0.62], [0, 0, 0], 0.05); // tanque ACPM
  h.tubo([[1.0, 0.5, 0.29], [0.7, 0.44, 0.34], [0.1, 0.42, 0.34], [-0.3, 0.42, 0.33]], 0.026, A.oxido, 14);
  h.capsula([-0.36, 0.42, 0.33], [-0.74, 0.42, 0.33], 0.075, A.oxido, 16);
  h.tubo([[-0.8, 0.42, 0.33], [-1.3, 0.56, 0.34], [-1.9, 0.5, 0.5], [-2.4, 0.38, 0.62]], 0.024, A.oxido, 14);
  grupo.add(h.malla([0, 0, 0], mat.chasis));

  return { cuerpo, vano, capo, puerta, timon: cabina, girarRuedas };
}
