// ¿Se puede manejar así hasta el taller? Devuelve la razón para llamar la grúa, o null.
export function razonGrua({ arranque = 'prende', luces = {} } = {}) {
  if (arranque !== 'prende') return 'No prende. Toca llevarla al taller en grúa.';
  if (luces.aceite) return 'Bombillo rojo de aceite: apaga ya. Sin presión de aceite se funde el motor. Va en grúa.';
  if (luces.temperatura === 'prendida') return 'Aguja en rojo: apaga ya. Recalentada se tuerce la culata. Va en grúa.';
  return null;
}
