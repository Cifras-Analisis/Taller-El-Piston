// Ruedas de la Luv: llanta con hombros redondos y rin de aluminio con agujeros.
import * as THREE from 'three';
import { Constructor, A } from '../nucleo/constructor.js';
import { mat } from '../nucleo/materiales.js';
import { EJE_DEL, EJE_TRAS } from './carroceria.js';

const CAUCHO = ['#1a1c1e', 0, 0.88]; const RIN = ['#c3c8cb', 0.85, 0.32]; const FONDO = ['#33383d', 0.4, 0.6];
export const RADIO_RUEDA = 0.355;

// Rueda centrada en el origen, con la cara de afuera hacia +Z.
export function rueda() {
  const c = new Constructor();
  // Llanta: perfil torneado con tres canales en la banda de rodadura
  const p = [[0.205, -0.085], [0.225, -0.098], [0.275, -0.108], [0.322, -0.104], [0.344, -0.09]];
  for (const y of [-0.056, 0, 0.056]) p.push([0.355, y - 0.017], [0.345, y - 0.009], [0.345, y + 0.009], [0.355, y + 0.017]);
  p.push([0.344, 0.09], [0.322, 0.104], [0.275, 0.108], [0.225, 0.098], [0.205, 0.085]);
  c.torno(p, CAUCHO, [0, 0, 0], 'z', 40);
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; for (const s of [-1, 1]) c.caja(0.026, 0.02, 0.03, CAUCHO, [Math.cos(a) * 0.343, Math.sin(a) * 0.343, 0.088 * s], [0, 0, a - Math.PI / 2]); }
  // Rin: aro, plato abombado, agujeros y tapa cromada
  c.torno([[0.2, -0.085], [0.196, -0.02], [0.19, 0.05], [0.208, 0.09], [0.214, 0.096], [0.2, 0.09]], RIN, [0, 0, 0], 'z', 36);
  c.cil(0.194, 0.194, 0.01, FONDO, [0, 0, 0.0], 'z', 28);
  c.torno([[0.193, 0.045], [0.165, 0.06], [0.12, 0.07], [0.085, 0.058], [0.05, 0.056], [0.0, 0.056]], RIN, [0, 0, 0], 'z', 36);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; c.esfera(0.02, FONDO, [Math.cos(a) * 0.143, Math.sin(a) * 0.143, 0.066], [1, 1, 0.35]); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.5; c.cil(0.0105, 0.0115, 0.022, A.acero, [Math.sin(a) * 0.087, Math.cos(a) * 0.087, 0.068], 'z', 6); }
  c.torno([[0.058, 0.055], [0.056, 0.085], [0.045, 0.098], [0, 0.102]], ['#eef2f4', 1, 0.12], [0, 0, 0], 'z', 24);
  return c;
}

// Crea las cuatro ruedas y la de repuesto. Devuelve cómo girarlas al andar.
export function crearRuedas(registrar, grupo) {
  const T = 0.72;
  // Tres ruedas fijas en una sola llamada de dibujo
  const sitios = [[EJE_DEL, T, 1], [EJE_DEL, -T, 1], [EJE_TRAS, -T, 0]];
  const tres = new THREE.InstancedMesh(rueda().geometria(), mat.chasis, 3);
  const o = new THREE.Object3D();
  o.rotation.order = 'YXZ';
  const poner = (giro, volante) => {
    sitios.forEach(([x, z, dirige], i) => {
      const s = Math.sign(z);
      o.position.set(x, 0.36, z);
      o.rotation.set(0, (s < 0 ? Math.PI : 0) + dirige * volante, s * -giro);
      o.updateMatrix(); tres.setMatrixAt(i, o.matrix);
    });
    tres.instanceMatrix.needsUpdate = true;
  };
  poner(0, 0);
  tres.frustumCulled = false;
  grupo.add(tres);

  const r = new THREE.Mesh(rueda().geometria(), mat.chasis);
  r.position.set(EJE_TRAS, 0.36, T);
  registrar('rueda', r, { vista: [-0.35, 0.35, 1], radio: 1.5, abajo: [EJE_TRAS, 1.42], arriba: [EJE_TRAS, 1.42], salida: [0, 0, 0.3], piso: [-3.1, 1.7, [Math.PI / 2, 0, 0]], carga: true }, grupo);
  const rp = new THREE.Mesh(r.geometry, mat.chasis);
  rp.position.set(-2.0, 0.56, 0); rp.rotation.x = Math.PI / 2;
  registrar('llanta-repuesto', rp, { tapada: true, vista: [-1, 0.35, 0.5], radio: 1.5, abajo: [-3.0, 0.2], arriba: [-3.0, 0.2], salida: [-0.1, -0.3, 0], piso: [-0.45, 1.75, [Math.PI / 2, 0, 0]], carga: true }, grupo);
  return (giro, volante) => { poner(giro, volante); if (r.parent === grupo && r.position.x === EJE_TRAS && r.scale.y === 1) r.rotation.z = -giro; };
}
