// Cinturón: hasta 5 herramientas o repuestos encima. La activa va en la mano derecha.
export class Cinturon {
  constructor(mundo, personaje) {
    this.mundo = mundo; this.personaje = personaje;
    this.items = []; this.activo = null; this.alCambiar = null;
    this.anotarCasas();
    this.maximo = 5;
    this.uso = []; this.prestados = new Map();
  }

  // Recuerda el puesto de cada cosa. Se llama cada vez que cambia el surtido.
  anotarCasas() {
    this.casa = new Map(Object.entries(this.mundo.herramientas).map(([id, m]) => [id, { padre: m.parent, pos: m.position.clone(), quat: m.quaternion.clone(), esc: m.scale.clone() }]));
  }

  tiene(id) { return this.items.includes(id); }

  // Devuelve el id que tocó soltar por falta de espacio, o null.
  tomar(id) {
    let soltado = null;
    if (!this.tiene(id)) {
      if (this.items.length >= this.maximo) { soltado = this.uso.find((u) => this.tiene(u)); this.devolver(soltado); }
      this.items.push(id);
    }
    this.elegir(id);
    return soltado;
  }

  elegir(id) {
    this.activo = id;
    if (id) this.uso = [...this.uso.filter((u) => u !== id), id];
    this.#refrescar();
  }

  devolver(id) {
    this.items = this.items.filter((i) => i !== id);
    const m = this.mundo.herramientas[id]; const c = this.casa.get(id);
    c.padre.add(m); m.position.copy(c.pos); m.quaternion.copy(c.quat); m.scale.copy(c.esc); m.visible = true;
    if (this.activo === id) this.activo = null;
    this.#refrescar();
  }

  vaciar() { [...this.items].forEach((i) => this.devolver(i)); this.uso = []; }

  // Algo que se usa un momento sin llevarlo en el cinturón: el trapo que siempre se tiene cerca
  prestar(id) { if (!this.tiene(id) && !this.prestados.has(id)) this.prestados.set(id, this.mundo.herramientas[id].visible); }

  // Cada cosa vuelve a la mano del mecánico; solo se ve la activa. Lo prestado vuelve a su sitio.
  enMano() {
    for (const [id, visible] of this.prestados) { const m = this.mundo.herramientas[id]; const c = this.casa.get(id); c.padre.add(m); m.position.copy(c.pos); m.quaternion.copy(c.quat); m.scale.copy(c.esc); m.visible = visible; }
    this.prestados.clear();
    for (const id of this.items) {
      const m = this.mundo.herramientas[id];
      this.personaje.mano.add(m);
      m.position.set(0, 0.04, 0); m.rotation.set(0, 0, 0); m.scale.setScalar(Math.min(1.15, 0.36 / m.userData.mayor));
      m.visible = id === this.activo;
    }
  }

  #refrescar() { this.enMano(); this.alCambiar?.(); }
}
