// Dibujos de los aparatos con que se mide. Cada uno recibe la lectura y la muestra como se vería de verdad.
// El texto de aria-label dice lo mismo que el dibujo, para quien no lo pueda ver.
const T = '#12253a'; const METAL = '#c3ccd2';
const tope = (v, a, b) => Math.max(a, Math.min(b, v));
const svg = (caja, nombre, dentro, clase = '') => `<svg class="varilla ${clase}" viewBox="0 0 ${caja}" role="img" aria-label="${nombre}">${dentro}</svg>`;
const letra = (x, y, t, n = 15, mas = '') => `<text x="${x}" y="${y}" font-size="${n}" font-weight="700" fill="${T}" ${mas}>${t}</text>`;

// Punta de la varilla. nivel: 0 = mínimo, 1 = máximo. null: sin medir. sucio: aceite negro
export function varilla(nivel, { sucio } = {}) {
  const y = (n) => 150 - n * 70; const alto = nivel === null ? 236 : tope(y(nivel), 18, 236);
  const donde = nivel === null ? 'sin medir' : nivel < 0 ? 'mojada por debajo del punto de abajo' : nivel <= 1.02 ? 'mojada hasta un punto entre las dos marcas' : 'mojada por encima del punto de arriba';
  const hoja = 'M30 0H62V214Q62 234 46 234Q30 234 30 214Z';
  return svg('150 240', `Punta de la varilla: ${donde}`, `<defs><clipPath id="hojaV"><path d="${hoja}"/></clipPath><linearGradient id="brilloV"><stop offset="0" stop-color="#8f9aa2"/><stop offset=".35" stop-color="#eef2f4"/><stop offset="1" stop-color="#9da8b0"/></linearGradient></defs>
    <path d="${hoja}" fill="url(#brilloV)"/>
    <g clip-path="url(#hojaV)"><path d="M28 ${alto}q9-7 18 0t18 0V240H28z" fill="${sucio ? '#1c1310' : '#a8650f'}" opacity=".93"/><path d="M37 ${alto + 8}V236" stroke="#fff" stroke-width="3" opacity=".28"/></g>
    <path d="${hoja}" fill="none" stroke="${T}" stroke-width="2.5"/>
    ${[80, 150].map((c) => `<circle cx="46" cy="${c}" r="6.500" fill="#16202b"/>`).join('')}
    <g stroke="${T}" stroke-width="2.500"><path d="M66 80h12M66 150h12"/></g>${letra(82, 85, 'MÁXIMO')}${letra(82, 155, 'MÍNIMO')}`);
}

// Depósito transparente con sus dos rayas: refrigerante o ACPM. null: sin mirar
export function deposito(nivel, { liquido = 'refrigerante' } = {}) {
  const y = nivel === null ? 0 : tope(160 - nivel * 80, 24, 214); const color = liquido === 'acpm' ? '#d99a3a' : '#3fae74';
  const donde = nivel === null ? 'sin mirar' : nivel < 0 ? 'líquido por debajo de la raya de mínimo' : nivel <= 1.02 ? 'líquido entre las dos rayas' : 'líquido por encima de la raya de máximo';
  return svg('150 240', `Depósito: ${donde}`, `<rect x="38" y="4" width="34" height="16" rx="3" fill="${T}"/><rect x="16" y="20" width="78" height="200" rx="14" fill="#eef3f5"/>
    ${nivel === null ? letra(55, 135, '?', 46, 'text-anchor="middle" opacity=".4"') : `<rect x="18" y="${y}" width="74" height="${218 - y}" rx="9" fill="${color}"/><path d="M20 ${y + 2}h70" stroke="#fff" stroke-width="3" opacity=".6"/>`}
    <rect x="16" y="20" width="78" height="200" rx="14" fill="none" stroke="${T}" stroke-width="4"/><g stroke="${T}" stroke-width="3"><path d="M78 80h22M78 160h22"/></g>${letra(104, 85, 'MÁX')}${letra(104, 165, 'MÍN')}`);
}

// Multímetro. filas: ['12.6', …] · unidad: V, o nada si dice OL o PITA
export function multimetro(texto, unidad = 'V', nota = '') {
  return svg('150 240', `Multímetro: marca ${texto} ${unidad} ${nota}`, `<rect x="14" y="6" width="122" height="196" rx="20" fill="#f2ae1c"/><rect x="24" y="16" width="102" height="176" rx="12" fill="#2b3138"/><rect x="32" y="26" width="86" height="50" rx="5" fill="#c3d3bb"/>
    <text x="${unidad ? 97 : 110}" y="62" text-anchor="end" font-family="Consolas, monospace" font-size="${texto.length > 4 ? 22 : 27}" font-weight="700" fill="#16211a">${texto}</text>${unidad ? `<text x="100" y="62" font-size="16" font-weight="700" fill="#16211a">${unidad}</text>` : ''}
    ${nota ? `<text x="75" y="92" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${nota}</text>` : ''}<circle cx="75" cy="130" r="27" fill="#454d55"/><path d="M75 130L${unidad === 'V' ? '58 112' : '92 112'}" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
    <g fill="none" stroke-width="6" stroke-linecap="round"><path d="M57 178C57 214 24 208 22 236" stroke="#14181b"/><path d="M93 178C93 214 126 208 128 236" stroke="#c4301f"/></g><circle cx="57" cy="176" r="8" fill="#14181b"/><circle cx="93" cy="176" r="8" fill="#c4301f"/>`);
}

// Los cuatro calentadores uno al lado del otro. lista: 1 pita, 0 marca OL
export const calentadores = (lista) => svg('150 240', `Calentadores: ${lista.map((s, i) => `el ${i + 1} ${s ? 'pita' : 'marca OL'}`).join(', ')}`, lista.map((s, i) => {
  const y = 10 + i * 58; return `<path d="M8 ${y + 18}h30v-7h34v7h26q6 5 0 10H72v7H38v-7H8z" fill="${METAL}" stroke="${T}" stroke-width="2.5" stroke-linejoin="round"/><rect x="104" y="${y + 6}" width="44" height="32" rx="5" fill="${s ? '#c3e6cd' : '#f4c9c2'}" stroke="${T}" stroke-width="2"/>${letra(126, y + 27, s ? 'PITA' : 'OL', 14, 'text-anchor="middle"')}${letra(2, y + 12, i + 1, 14)}`;
}).join(''));

// Correa entre dos poleas, con la regla que mide cuánto se hunde. mm: null si no la están oprimiendo
export function correa(mm) {
  const d = mm === null ? 0 : tope(mm, 2, 26) * 2.6; const bien = mm >= 8 && mm <= 12;
  return svg('150 240', mm === null ? 'Correa sin oprimir' : `Correa: se hunde ${mm} milímetros`, `<g fill="none" stroke="#191c1f" stroke-width="8"><path d="M30 56Q${30 + d * 1.9} 120 30 184"/><path d="M84 56V184"/></g>
    ${[52, 188].map((y) => `<circle cx="57" cy="${y}" r="30" fill="#8b98a3" stroke="${T}" stroke-width="4"/><circle cx="57" cy="${y}" r="8" fill="${T}"/>`).join('')}
    ${mm === null ? '' : `<path d="M30 20V222" stroke="${T}" stroke-width="1.500" stroke-dasharray="5 4"/><path d="M-6 120H${16 + d}" stroke="#d9a074" stroke-width="17" stroke-linecap="round"/><path d="M30 146h${Math.max(5, d)}" stroke="${bien ? '#1f7a45' : '#b92d1c'}" stroke-width="4"/><rect x="94" y="104" width="54" height="32" rx="5" fill="${bien ? '#c3e6cd' : '#f4c9c2'}" stroke="${T}" stroke-width="2"/>${letra(121, 126, `${mm} mm`, 15, 'text-anchor="middle"')}`}`);
}

// Balancín, válvula y la lámina de la galga. v: -2 muy apretada … 0 en su punto … 2 muy floja. hoja: grueso de la lámina, si está puesta
export function galga(v, hoja) {
  const hueco = 10 + v * 4; const color = v === 0 ? '#1f7a45' : '#b92d1c';
  return svg('150 240', `Balancín y válvula${hoja ? `: lámina de ${hoja}, ${v < 0 ? 'no entra' : v > 0 ? 'baila' : 'pasa rozando'}` : ''}`, `<rect x="14" y="${106 + hueco}" width="26" height="10" rx="2" fill="${METAL}" stroke="${T}" stroke-width="3"/><rect x="20" y="${114 + hueco}" width="14" height="112" fill="#d5dade" stroke="${T}" stroke-width="3"/>
    ${[0, 1, 2, 3, 4].map((i) => `<path d="M8 ${132 + hueco + i * 17}Q27 ${142 + hueco + i * 17} 46 ${132 + hueco + i * 17}" fill="none" stroke="#6d7a84" stroke-width="5"/>`).join('')}
    <path d="M10 84Q14 74 30 74L108 58q12 0 12 11t-10 13L40 104q-24 6-30-6z" fill="#8b98a3" stroke="${T}" stroke-width="4"/><circle cx="66" cy="80" r="9" fill="#59626b" stroke="${T}" stroke-width="3"/><rect x="98" y="22" width="12" height="52" rx="3" fill="#c9a24a" stroke="${T}" stroke-width="3"/><rect x="91" y="42" width="26" height="12" rx="2" fill="#a9853a" stroke="${T}" stroke-width="3"/>
    ${hoja ? `<path d="M${v < 0 ? 46 : 4} ${104 + hueco / 2}H146" stroke="${color}" stroke-width="${v < 0 ? 5 : 4}"/>${letra(146, 98 + hueco / 2, hoja, 14, 'text-anchor="end"')}` : ''}`);
}

// Escala del torquímetro en kgf·m. rango: lo que pide el manual
export function torquimetro(valor, maximo) {
  const y = (v) => 204 - (v / maximo) * 168; const paso = maximo > 6 ? 2 : 0.5; const rayas = []; for (let v = 0; v <= maximo + 1e-6; v += paso) rayas.push(v);
  return svg('150 240', `Torquímetro graduado en ${valor.toFixed(1)} kilogramos fuerza por metro`, `<rect x="34" y="0" width="40" height="240" fill="#dfe5e9" stroke="${T}" stroke-width="3"/><rect x="28" y="${y(valor)}" width="52" height="${260 - y(valor)}" rx="6" fill="#1f4e8c" stroke="${T}" stroke-width="3"/>${[0, 1, 2, 3].map((i) => `<path d="M${36 + i * 12} ${y(valor) + 22}V240" stroke="#173c6d" stroke-width="4"/>`).join('')}
    ${rayas.map((v, i) => `<path d="M80 ${y(v)}h${i % 2 ? 9 : 15}" stroke="${T}" stroke-width="2.500"/>${i % 2 ? '' : letra(100, y(v) + 5, v, 15)}`).join('')}<path d="M24 ${y(valor)}H94" stroke="#b92d1c" stroke-width="3"/>`);
}

// Olla con agua, termómetro y termostato colgado. abre: milímetros
export function olla(grados, abre) {
  const t = tope((grados - 20) / 80, 0, 1); const h = 118 - t * 100; const s = tope(abre, 0, 10) * 1.7;
  return svg('150 240', `Termómetro: ${Math.round(grados)} grados. Termostato ${abre > 0.4 ? `abierto ${Math.round(abre)} milímetros` : 'cerrado'}`, `<path d="M8 96H104V206Q104 222 88 222H24Q8 222 8 206z" fill="#cfe6f0" stroke="${T}" stroke-width="4"/><path d="M8 96H104" stroke="#7fb4cf" stroke-width="5"/>
    <path d="M56 40V${132 - s}" stroke="${T}" stroke-width="2"/><path d="M30 156h52v8H30z" fill="#c9a24a" stroke="${T}" stroke-width="2.5"/><path d="M42 ${156 - s}h28l-5-13H47z" fill="#e0be6a" stroke="${T}" stroke-width="2.500"/><path d="M56 ${156 - s}V170" stroke="${T}" stroke-width="4"/>${[0, 1, 2].map((i) => `<path d="M42 ${170 + i * 9}q14 7 28 0" fill="none" stroke="#6d7a84" stroke-width="3.500"/>`).join('')}
    ${t > 0.75 ? [22, 40, 74, 92].map((x, i) => `<circle cx="${x}" cy="${118 + ((i * 37) % 70)}" r="${3 + (i % 2) * 2}" fill="#fff" opacity=".8"/>`).join('') : ''}
    <rect x="118" y="12" width="15" height="134" rx="7.500" fill="#fff" stroke="${T}" stroke-width="3"/><circle cx="125.500" cy="152" r="13" fill="#c4301f" stroke="${T}" stroke-width="3"/><rect x="122" y="${20 + h}" width="7" height="${128 - h}" fill="#c4301f"/>${letra(125, 190, `${Math.round(grados)}°`, 21, 'text-anchor="middle"')}`);
}

// Vaso del separador. nivel de agua: 0 nada, 1 en la marca
export const separador = (nivel) => {
  const y = 196 - tope(nivel, 0, 1.2) * 92;
  return svg('150 240', `Separador: el flotador rojo ${nivel >= 0.95 ? 'llegó a la marca' : nivel > 0.1 ? 'subió un poco' : 'está abajo'}`, `<rect x="10" y="8" width="96" height="30" rx="6" fill="#59626b" stroke="${T}" stroke-width="4"/><path d="M18 38H98V196Q98 212 82 212H34Q18 212 18 196z" fill="#e2b45f" stroke="${T}" stroke-width="4"/>
    <path d="M20 ${y}H96V196Q96 210 82 210H34Q20 210 20 196z" fill="#a9d3e6"/><path d="M18 38H98V196Q98 212 82 212H34Q18 212 18 196z" fill="none" stroke="${T}" stroke-width="4"/><ellipse cx="58" cy="${y - 1}" rx="33" ry="9" fill="#c4301f" stroke="${T}" stroke-width="3"/><rect x="48" y="212" width="20" height="18" rx="3" fill="#8b98a3" stroke="${T}" stroke-width="3"/>
    <path d="M100 104h14" stroke="${T}" stroke-width="4"/>${letra(116, 100, 'Marca', 12)}${letra(116, 114, 'de agua', 12)}`);
};
