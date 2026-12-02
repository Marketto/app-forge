// Icona per la registrazione dell'app su Dropbox (e Google): scatola isometrica nei colori dell'app,
// un simbolino dell'app sul fianco e la mascotte che esce. Funzione pura, testata (tests/box-icon.test.mjs).
// Niente loghi di Dropbox o Google: le loro regole lo vietano.
// Senza import: si copia così com'è in qualsiasi app (skill porta-funzione).

const HEX = /^#[0-9a-f]{6}$/i;
/** Schiarisce (k > 0) o scurisce (k < 0) un colore #rrggbb. */
const tint = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), to = k > 0 ? 255 : 0, a = Math.abs(k);
  return "#" + [16, 8, 0].map(b => Math.round(((n >> b) & 255) + (to - ((n >> b) & 255)) * a).toString(16).padStart(2, "0")).join("");
};

/**
 * @param {object} o
 * @param {string} o.mascot   SVG completo della mascotte (con viewBox); "" = app senza mascotte (R01)
 * @param {string} o.box      colore principale dell'app (scatola)
 * @param {string} o.bg       colore di sfondo (di solito lo sfondo dell'icona dell'app, R04)
 * @param {string} o.ink      contorno (di solito l'inchiostro della mascotte)
 * @param {string} o.symbol   simbolo 24×24 dell'app (tratti come in tools/icons/icons.mjs; class="f" = pieno)
 * @param {string} [o.paw]    colore delle zampette sul bordo (corpo della mascotte); vuoto = niente zampette
 * @param {number} [o.size]   larghezza della mascotte su 512 (default 300)
 * @param {number} [o.lift]   quanto esce: 0 = tutta dentro, 1 = tutta fuori (default .72)
 */
export function boxIconSVG({ mascot, box, bg, ink, symbol, paw = "", size = 300, lift = 0.72 }) {
  for (const [k, v] of Object.entries({ box, bg, ink })) if (!HEX.test(v)) throw new Error(`${k}: serve un colore #rrggbb (non ${v})`);
  if (paw && !HEX.test(paw)) throw new Error(`paw: serve un colore #rrggbb (non ${paw})`);
  const vb = mascot ? /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(mascot) : ["", "1", "1"];
  if (!vb) throw new Error("mascot: serve un SVG con viewBox=\"0 0 L A\" (vuoto = app senza mascotte)");
  if (!symbol || !symbol.trim()) throw new Error("symbol: serve il simbolo dell'app (SVG 24×24)");

  const inner = mascot.replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, "");
  // Cubo isometrico (pendenza 1/2): spigolo orizzontale ≈ altezza, così la scatola sembra quadrata.
  const C = 256, W = 104, T = 222, D = 124, s = W / 120;
  const P = (x, y) => [x, y], add = (p, dx, dy) => [p[0] + dx * s, p[1] + dy * s];
  const L = P(C - W, T + W / 2), B = P(C, T), R = P(C + W, T + W / 2), F = P(C, T + W);
  const Ld = P(L[0], L[1] + D), Rd = P(R[0], R[1] + D), Fd = P(F[0], F[1] + D);
  const d = (...pts) => "M" + pts.map(p => p.map(n => n.toFixed(1)).join(" ")).join("L") + "Z";
  const k = size / Number(vb[1]), mx = C - size / 2, my = F[1] - lift * Number(vb[2]) * k;
  const line = tint(box, -0.55), sw = 'stroke-width="6" stroke-linejoin="round"';
  const face = (path, fill) => `<path d="${path}" fill="${fill}" stroke="${line}" ${sw}/>`;
  const grad = (id, a, b, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const leftFace = d(L, F, Fd, Ld), rightFace = d(R, F, Fd, Rd);
  // Adesivo sul fianco destro (stesso piano: pendenza -1/2), sotto l'aletta anteriore che lo copre in parte.
  const sym = symbol.replace(/class="f"/g, `fill="${line}" stroke="none"`);
  const sx = C + W / 2 + 6, sy = (F[1] + R[1]) / 2 + D * 0.5 + 12;
  const sticker = `<g clip-path="url(#bx-rf)"><g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)}) matrix(1 -.5 0 1 0 0) rotate(-4)">
<rect x="-35" y="-33" width="74" height="70" rx="13" fill="${tint(box, -0.5)}" opacity=".28"/>
<rect x="-38" y="-37" width="74" height="70" rx="13" fill="url(#bx-st)"/>
<g transform="translate(0 5) scale(2.1) translate(-12 -12)" fill="none" stroke="${line}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${sym}</g>
<path d="M-30 -30h26l-34 34v-22a12 12 0 0 1 8-12z" fill="#fff" opacity=".55"/></g></g>`;
  const pawAt = dx => { const x = C + dx * s, y = F[1] - Math.abs(dx) * s / 2 - 3; return `<ellipse cx="${x.toFixed(1)}" cy="${(y + 4).toFixed(1)}" rx="19" ry="8" fill="${line}" opacity=".3"/><ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="20" ry="13" fill="url(#bx-paw)" stroke="${ink}" stroke-width="5"/><ellipse cx="${(x - 6).toFixed(1)}" cy="${(y - 5).toFixed(1)}" rx="6" ry="3" fill="#fff" opacity=".7"/>`; };
  const paws = paw && mascot ? pawAt(-46) + pawAt(46) : "";
  // Alette: posteriori aperte verso l'alto e l'esterno, anteriori ripiegate in basso (coprono il bordo dei fianchi).
  const flapBL = d(L, B, add(B, -30, -56), add(L, -34, -56)), flapBR = d(R, B, add(B, 30, -56), add(R, 34, -56));
  const flapFL = d(L, F, add(F, -40, 34), add(L, -44, 34)), flapFR = d(R, F, add(F, 40, 34), add(R, 44, 34));

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs>
${grad("bx-bg", tint(bg, 0.3), bg, 1, 1)}
${grad("bx-l", tint(box, 0.32), tint(box, 0.05))}
${grad("bx-r", box, tint(box, -0.2))}
${grad("bx-in", tint(box, -0.5), tint(box, -0.25))}
${grad("bx-fb", tint(box, 0.5), tint(box, 0.25))}
${grad("bx-ff", tint(box, 0.42), tint(box, 0.2))}
${grad("bx-ffr", tint(box, 0.3), tint(box, 0.1))}
${grad("bx-st", "#ffffff", "#eef0f6")}
${paws ? `<radialGradient id="bx-paw" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${tint(paw, 0.5)}"/><stop offset="1" stop-color="${paw}"/></radialGradient>` : ""}
<radialGradient id="bx-gr"><stop offset="0" stop-color="${tint(bg, -0.6)}" stop-opacity=".45"/><stop offset="1" stop-color="${tint(bg, -0.6)}" stop-opacity="0"/></radialGradient>
<clipPath id="bx-rf"><path d="${rightFace}"/></clipPath><clipPath id="bx-lf"><path d="${leftFace}"/></clipPath>
</defs>
<rect width="512" height="512" rx="112" fill="url(#bx-bg)"/>
<g fill="#fff" opacity=".85"><path d="M84 106l8-22 8 22 22 8-22 8-8 22-8-22-22-8z"/><path d="M424 116l6-16 6 16 16 6-16 6-6 16-6-16-16-6z"/></g>
<ellipse cx="${C + 18}" cy="${Fd[1] - 4}" rx="${W * 1.55}" ry="${W * 0.38}" fill="url(#bx-gr)"/>
<path d="${d(L, B, R, F)}" fill="url(#bx-in)"/>
${face(flapBL, "url(#bx-fb)")}
${face(flapBR, "url(#bx-fb)")}
<path d="${d(L, B, add(B, 0, 30), add(L, 0, 30))}" fill="${tint(box, -0.6)}" opacity=".35"/>
<ellipse cx="${C}" cy="${(L[1] + F[1]) / 2 + 2}" rx="${W * 0.72}" ry="${W * 0.26}" fill="${tint(box, -0.7)}" opacity=".45"/>
${mascot ? `<g transform="translate(${mx.toFixed(1)} ${my.toFixed(1)}) scale(${k.toFixed(4)})">${inner}</g>` : ""}
${face(leftFace, "url(#bx-l)")}
${face(rightFace, "url(#bx-r)")}
${sticker}
<g clip-path="url(#bx-lf)"><path d="${d(L, F, add(F, 0, 46), add(L, 0, 46))}" fill="${tint(box, -0.6)}" opacity=".22"/><path d="${d(add(L, 14, 40), add(L, 40, 53), add(L, 40, 120), add(L, 14, 107))}" fill="#fff" opacity=".22"/></g>
<g clip-path="url(#bx-rf)"><path d="${d(R, F, add(F, 0, 46), add(R, 0, 46))}" fill="${tint(box, -0.6)}" opacity=".3"/></g>
<path d="M${F[0]} ${F[1] + 8}V${Fd[1] - 8}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>
${face(flapFL, "url(#bx-ff)")}
${face(flapFR, "url(#bx-ffr)")}
<path d="M${(L[0] + 8).toFixed(1)} ${(L[1] + 4).toFixed(1)}L${(F[0] - 10).toFixed(1)} ${(F[1] - 1).toFixed(1)}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/>
${paws}
</svg>`;
}

/** Misure richieste: Dropbox (App Console → Branding) 64 e 256 px; Google (schermata di consenso) 120 px. */
export const SIZES = { dropbox: [64, 256], google: [120] };
