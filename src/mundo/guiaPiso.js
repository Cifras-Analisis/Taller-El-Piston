// Señales en el piso: flechas que marcan el camino y un aro de luz donde debes pararte.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PASO = 0.46; // metros entre flechas
const MAX = 40;
const AMBAR = new THREE.Color('#ffb21a'); const BORDE = new THREE.Color('#0f2033');

// Pinta una geometría de un color con transparencia por vértice: alfa(y)
function teñir(g, color, alfa) {
  const p = g.attributes.position; const a = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) a.set([color.r, color.g, color.b, alfa(p.getY(i))], i * 4);
  g.setAttribute('color', new THREE.BufferAttribute(a, 4));
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  return g;
}
const plano = (g, y) => g.rotateX(-Math.PI / 2).translate(0, y, 0);

function flecha(escala, y, color, alfa) {
  const f = new THREE.Shape([[-0.09, -0.125], [0.0, -0.125], [0.1, 0], [0.0, 0.125], [-0.09, 0.125], [0.005, 0]].map(([a, b]) => new THREE.Vector2(a * escala, b * escala)));
  return teñir(plano(new THREE.ShapeGeometry(f), y), color, () => alfa);
}

export class GuiaPiso {
  constructor(escena) {
    const mate = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
    this.aro = new THREE.Mesh(mergeGeometries([
      teñir(plano(new THREE.RingGeometry(0.3, 0.45, 48), 0.02), BORDE, () => 0.45),
      teñir(plano(new THREE.RingGeometry(0.33, 0.42, 48), 0.022), AMBAR, () => 1),
      teñir(plano(new THREE.CircleGeometry(0.33, 32), 0.021), AMBAR, () => 0.25),
      teñir(new THREE.CylinderGeometry(0.375, 0.375, 1.3, 40, 1, true).translate(0, 0.67, 0), AMBAR, (y) => (y < 0.6 ? 0.5 : 0)),
    ]), mate);
    this.flechas = new THREE.InstancedMesh(mergeGeometries([flecha(1.4, 0.018, BORDE, 0.4), flecha(1, 0.02, AMBAR, 1)]), mate, MAX);
    this.flechas.frustumCulled = false;
    this.aro.renderOrder = 4; this.flechas.renderOrder = 3;
    this.puntos = []; this.tramos = [];
    this.ver(false);
    escena.add(this.aro, this.flechas);
  }

  ver(si) { this.aro.visible = si; this.flechas.visible = si; }

  // puntos: camino completo [{x, z}…] desde el mecánico hasta el sitio.
  poner(puntos) {
    this.puntos = puntos; this.largo = 0;
    this.tramos = puntos.slice(1).map((b, i) => {
      const a = puntos[i]; const d = Math.hypot(b.x - a.x, b.z - a.z) || 1e-6; const t = { a, d, desde: this.largo, ux: (b.x - a.x) / d, uz: (b.z - a.z) / d };
      this.largo += d; return t;
    });
    const f = puntos[puntos.length - 1];
    if (f) this.aro.position.set(f.x, 0, f.z);
  }

  actualizar(tiempo) {
    if (!this.aro.visible) return;
    const late = 1 + Math.sin(tiempo * 4) * 0.06;
    this.aro.scale.set(late, 1 + Math.sin(tiempo * 4) * 0.12, late);
    const m = new THREE.Matrix4(); const q = new THREE.Quaternion(); const eje = new THREE.Vector3(0, 1, 0); const p = new THREE.Vector3(); const s = new THREE.Vector3();
    let n = 0; let k = 0;
    for (let d = ((tiempo * 1.6) % 1) * PASO + 0.3; d < this.largo - 0.4 && n < MAX; d += PASO) { // van corriendo hacia el sitio
      while (k < this.tramos.length - 1 && d > this.tramos[k].desde + this.tramos[k].d) k++;
      const t = this.tramos[k]; const u = d - t.desde;
      const e = Math.min(1, (d - 0.25) / 0.45, (this.largo - 0.35 - d) / 0.4);
      p.set(t.a.x + t.ux * u, 0, t.a.z + t.uz * u); q.setFromAxisAngle(eje, Math.atan2(-t.uz, t.ux)); s.setScalar(Math.max(0.01, e));
      this.flechas.setMatrixAt(n++, m.compose(p, q, s));
    }
    this.flechas.count = n; this.flechas.instanceMatrix.needsUpdate = true;
  }
}
