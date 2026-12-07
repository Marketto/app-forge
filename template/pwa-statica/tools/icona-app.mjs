// R04 Icona dell'app, proporzioni prese da Ottoteca (l'icona più riuscita, misurata il 2026-12-07):
// mascotte alta ~82% del riquadro, appoggiata in basso (margine ~4%), sopra ~14% di aria; accessorio dell'app
// (il «logo») tenuto tra le zampe e largo ~25% dell'icona; sfondo a gradiente pastello in diagonale con 4 puntini
// di luce; angoli 22%. Funzioni pure: tools/icons.mjs misura l'ingombro nel browser e chiama queste.

export const ICONA = { alt: 0.82, larMax: 0.86, basso: 0.04, rx: 0.22, maskAlt: 0.62, accessorio: 0.25 };

/** Trasformazione che porta l'ingombro della mascotte {x, y, width, height} (unità del disegno) nell'icona di lato `lato`. */
export function adatta(box, lato = 120, { maskable = false } = {}) {
  const k = Math.min((maskable ? ICONA.maskAlt : ICONA.alt) * lato / box.height, (maskable ? ICONA.maskAlt : ICONA.larMax) * lato / box.width);
  const tx = lato / 2 - (box.x + box.width / 2) * k;
  // Normale: base appoggiata in basso; maskable: centrata (la zona sicura è il cerchio centrale dell'80%).
  const ty = maskable ? lato / 2 - (box.y + box.height / 2) * k : lato * (1 - ICONA.basso) - (box.y + box.height) * k;
  return { k, tx, ty, transform: `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${k.toFixed(4)})` };
}

/** SVG completo dell'icona: gradiente, puntini di luce, mascotte (senza effetti animati). */
export function iconaSVG({ inner, box, stops, maskable = false, lato = 120 }) {
  const { transform } = adatta(box, lato, { maskable });
  const rx = maskable ? 0 : Math.round(ICONA.rx * lato);
  const [a, b, c] = stops.length === 3 ? stops : [stops[0], stops[0], stops[0]];
  const p = (x, y, r) => `<circle cx="${(x * lato).toFixed(1)}" cy="${(y * lato).toFixed(1)}" r="${(r * lato).toFixed(1)}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lato} ${lato}">`
    + `<defs><linearGradient id="ibg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>`
    + `<rect width="${lato}" height="${lato}" rx="${rx}" fill="url(#ibg)"/>`
    + `<g fill="#fff" opacity=".55">${p(0.176, 0.188, 0.02)}${p(0.84, 0.273, 0.014)}${p(0.82, 0.82, 0.021)}${p(0.137, 0.781, 0.012)}</g>`
    + `<g transform="${transform}">${togliEffetti(inner)}</g></svg>`;
}

/** Via scintille e stati animati: nell'icona restano solo mascotte e accessorio. */
export const togliEffetti = svg => svg.replace(/<g class="m-fx m-twinkles">[\s\S]*?<\/g>/g, "");
