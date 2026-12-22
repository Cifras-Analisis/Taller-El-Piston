// Medidas del escenario en metros. El frente de la camioneta apunta a +X y su lado derecho a +Z.
// Son medidas de juego (esquemáticas), no datos de taller.
export const LIMITES = { x: 7.5, z: 5.5, alto: 4.7 };
export const LIMITES_VIA = { x: 13, z: 11, alto: 7 }; // en la carretera la cámara tiene más aire
export const MOTOR_X = 1.35;      // centro del motor en la camioneta
export const ALTURA_ELEVADOR = 1.62;

export const LUGARES = {
  mesa: { x: 2.3, z: 2.75, alto: 0.86, ancho: 1.7, fondo: 0.75 },
  tableroHerramientas: { x: 2.2, z: -5.4 },
  estante: { x: -2.6, z: -5.1 },
  controlElevador: { x: 0.36, z: 1.78 },
  bandeja: { x: 3.9, z: 1.2 },
  gato: { x: -3.6, z: 2.6 },
  gatoAparte: { x: -1.2, z: -2.1 },
  caneca: { x: 6.6, z: 3.4 },
  bidon: { x: 6.75, z: 2.35 },
  lona: { x: -1.3, z: 3.35, ancho: 3.1, fondo: 1.1 }, // solo en carretera
  grua: { x: 5.7, z: -2.6 },
  cliente: { x: -4.2, z: 3.6, giro: 1.9 },
  inicio: { x: 3.8, z: 2.6 },
  clienteVia: { x: 4.1, z: 1.9, giro: 0.95 }, // al lado de la trompa, donde se ve apenas empiezas
  inicioVia: { x: 5.7, z: 3.1 },
  cardan: { x: -1.6, z: 2.45 },
};
