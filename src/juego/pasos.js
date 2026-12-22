// Convierte la lista de pasos del JSON en pasos completos.
// Un paso puede ser: "id" (paso común), { "usar": "id", ...cambios } o un objeto completo.
export function expandirPasos(caso, trabajo) {
  const comunes = caso.pasos_comunes;
  const ids = new Set(trabajo.pasos.map((p) => (typeof p === 'string' ? p : p.id || p.usar)));
  // Un paso común solo exige los pasos que sí están en este trabajo.
  const propios = (lista) => (lista || []).filter((r) => ids.has(r));
  return trabajo.pasos.map((p) => {
    if (typeof p === 'string') return { id: p, ...comunes[p], requiere: propios(comunes[p].requiere) };
    if (p.usar) return { id: p.usar, ...comunes[p.usar], requiere: propios(comunes[p.usar].requiere), ...p };
    return { requiere: [], ...p };
  });
}

// Suma los pasos compartidos por todos los casos (pasos-comunes.json) a los del caso.
export function completarCaso(caso, comunes) {
  return { ...caso, pasos_comunes: { ...comunes, ...caso.pasos_comunes } };
}

// Qué herramientas y repuestos hay que tener a la mano en un caso.
export function surtido(caso) {
  const h = new Set(['epp']); const r = new Set();
  const ver = (t) => { if (t.herramienta) h.add(t.herramienta); if (t.repuesto) r.add(t.repuesto); };
  caso.inspeccion.puntos.forEach(ver);
  for (const t of caso.trabajos) { expandirPasos(caso, t).forEach(ver); (t.prueba || caso.prueba).pasos.forEach(ver); }
  return { herramientas: [...h], repuestos: [...r] };
}
