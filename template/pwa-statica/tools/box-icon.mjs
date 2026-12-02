// Icona per la registrazione dell'app su Dropbox (e Google): scatola isometrica nei colori dell'app,
// un simbolino dell'app sul fianco e la mascotte che esce. Funzione pura, testata (tests/box-icon.test.mjs).
// Niente loghi di Dropbox o Google: le loro regole lo vietano.
import { tint } from "../js/mascot.js";

const HEX = /^#[0-9a-f]{6}$/i;

/**
 * @param {object} o
 * @param {string} o.mascot   SVG completo della mascotte (con viewBox); "" = app senza mascotte (R01)
 * @param {string} o.box      colore principale dell'app (scatola)
 * @param {string} o.bg       colore di sfondo (di solito lo sfondo dell'icona dell'app, R04)
 * @param {string} o.ink      contorno (di solito l'inchiostro della mascotte)
 * @param {string} o.symbol   simbolo 24×24 dell'app (tratti come in tools/icons/icons.mjs; class="f" = pieno)
 * @param {string} [o.paw]    colore delle zampette sul bordo (corpo della mascotte); vuoto = niente zampette
 * @param {number} [o.size]   larghezza della mascotte su 512 (default 330)
 * @param {number} [o.lift]   quanto esce: 0 = tutta dentro, 1 = tutta fuori (default .72)
 */
export function boxIconSVG({ mascot, box, bg, ink, symbol, paw = "", size = 330, lift = 0.72 }) {
  for (const [k, v] of Object.entries({ box, bg, ink })) if (!HEX.test(v)) throw new Error(`${k}: serve un colore #rrggbb (non ${v})`);
  if (paw && !HEX.test(paw)) throw new Error(`paw: serve un colore #rrggbb (non ${paw})`);
  const vb = mascot ? /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(mascot) : ["", "1", "1"];
  if (!vb) throw new Error("mascot: serve un SVG con viewBox=\"0 0 L A\" (vuoto = app senza mascotte)");
  if (!symbol || !symbol.trim()) throw new Error("symbol: serve il simbolo dell'app (SVG 24×24)");

  const inner = mascot.replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, "");
  const k = size / Number(vb[1]), x = 256 - size / 2, y = 360 - lift * Number(vb[2]) * k;
  const line = tint(box, -0.5), sw = 'stroke-width="6" stroke-linejoin="round"';
  const face = (d, fill) => `<path d="${d}" fill="${fill}" stroke="${line}" ${sw}/>`;
  // Simbolo su un'etichetta bianca, inclinata come il fianco destro (pendenza -1/2).
  const sym = symbol.replace(/class="f"/g, `fill="${line}" stroke="none"`);
  const label = `<g transform="translate(316 386) matrix(1 -.5 0 1 0 0)">
<rect x="-40" y="-36" width="80" height="72" rx="14" fill="#fff" stroke="${line}" stroke-width="5"/>
<g transform="scale(2.4) translate(-12 -12)" fill="none" stroke="${line}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${sym}</g></g>`;
  const paws = paw && mascot ? [206, 306].map(px => `<ellipse cx="${px}" cy="335" rx="21" ry="14" fill="${paw}" stroke="${ink}" stroke-width="5"/>`).join("") : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs><linearGradient id="bx-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${tint(bg, 0.28)}"/><stop offset="1" stop-color="${bg}"/></linearGradient></defs>
<rect width="512" height="512" rx="112" fill="url(#bx-bg)"/>
<g fill="#fff" opacity=".85"><path d="M84 106l8-22 8 22 22 8-22 8-8 22-8-22-22-8z"/><path d="M424 116l6-16 6 16 16 6-16 6-6 16-6-16-16-6z"/></g>
<ellipse cx="256" cy="472" rx="150" ry="16" fill="${tint(bg, -0.45)}" opacity=".25"/>
<path d="M136 300L256 240 376 300 256 360Z" fill="${tint(box, -0.32)}"/>
${face("M136 300L256 240 226 186 104 246Z", tint(box, 0.35))}
${face("M376 300L256 240 286 186 408 246Z", tint(box, 0.45))}
${mascot ? `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(4)})">${inner}</g>` : ""}
${face("M136 300L256 360 256 470 136 410Z", tint(box, 0.18))}
${face("M376 300L256 360 256 470 376 410Z", box)}
${face("M136 300L256 360 218 396 96 336Z", tint(box, 0.4))}
${face("M376 300L256 360 294 396 416 336Z", tint(box, 0.3))}
${label}
${paws}
</svg>`;
}

/** Misure richieste: Dropbox (App Console → Branding) 64 e 256 px; Google (schermata di consenso) 120 px. */
export const SIZES = { dropbox: [64, 256], google: [120] };
