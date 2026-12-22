// Animaciones pequeñas basadas en promesas: await animar(0.6, (t) => ...)
import * as THREE from 'three';

const activas = new Set();
export const suave = (t) => t * t * (3 - 2 * t);

export function animar(segundos, cada, curva = suave) {
  return new Promise((listo) => activas.add({ t: 0, segundos, cada, curva, listo }));
}

export const esperar = (s) => animar(s, () => {});

// Abandona todo lo que se esté moviendo (al salir de un trabajo).
export const cancelarAnimaciones = () => activas.clear();

export function actualizarAnimaciones(dt) {
  for (const a of activas) {
    a.t = Math.min(1, a.t + dt / a.segundos);
    a.cada(a.curva(a.t));
    if (a.t >= 1) { activas.delete(a); a.listo(); }
  }
}

// Mueve un objeto a otra posición y giro (en el espacio de su padre), con un arco opcional.
export function llevar(obj, pos, quat, segundos = 0.7, arco = 0) {
  const p0 = obj.position.clone();
  const q0 = obj.quaternion.clone();
  const p1 = pos.clone();
  const q1 = quat ? quat.clone() : q0.clone();
  return animar(segundos, (t) => {
    obj.position.lerpVectors(p0, p1, t);
    obj.position.y += Math.sin(t * Math.PI) * arco;
    obj.quaternion.slerpQuaternions(q0, q1, t);
  });
}

export const quatDe = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
