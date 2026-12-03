// Icona per la registrazione dell'app su Dropbox (e Google): scatola isometrica nei colori dell'app,
// un simbolino dell'app sul fianco e la mascotte che esce. Funzione pura, testata (tests/box-icon.test.mjs).
// Niente loghi di Dropbox o Google: le loro regole lo vietano.
// Senza import: la usano tools/icona-cloud.mjs (CLI e MCP) per tutte le app (R19).

const HEX = /^#[0-9a-f]{6}$/i;
/** Schiarisce (k > 0) o scurisce (k < 0) un colore #rrggbb. */
const tint = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), to = k > 0 ? 255 : 0, a = Math.abs(k);
  return "#" + [16, 8, 0].map(b => Math.round(((n >> b) & 255) + (to - ((n >> b) & 255)) * a).toString(16).padStart(2, "0")).join("");
};

const VIEWBOX = /viewBox\s*=\s*["']\s*(-?[\d.]+)[\s,]+(-?[\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*["']/;
const ROOT_SKIP = /^(xmlns(:\w+)?|viewBox|width|height|id|class|version|x|y|preserveAspectRatio|transform)$/;

/** Separa un SVG completo in { vb: [x, y, l, a], attrs (attributi grafici della radice), inner }. */
export function splitSVG(svg) {
  const root = /<svg\b([^>]*)>/i.exec(svg);
  if (!root) return null;
  const vb = VIEWBOX.exec(root[1])?.slice(1).map(Number) ?? null;
  const attrs = [...root[1].matchAll(/([\w:-]+)\s*=\s*("[^"]*"|'[^']*')/g)].filter(m => !ROOT_SKIP.test(m[1])).map(m => `${m[1]}=${m[2]}`).join(" ");
  const end = svg.toLowerCase().lastIndexOf("</svg>");
  const inner = svg.slice(root.index + root[0].length, end > root.index ? end : undefined);
  return { vb, attrs, inner };
}

/** Rinomina gli id e tutti i loro riferimenti (url(), href, #id negli stili, begin/end SMIL) in un solo passaggio. */
export const prefixIds = (svg, p) => {
  const map = new Map([...svg.matchAll(/(?<![\w-])id\s*=\s*["']([^"']+)["']/g)].map(m => [m[1], p + m[1]]));
  if (!map.size) return svg;
  const to = id => map.get(id) ?? id;
  return svg
    .replace(/((?<![\w-])id\s*=\s*["'])([^"']+)(["'])/g, (_, a, id, b) => a + to(id) + b)
    .replace(/(url\(\s*["']?#)([^"')\s]+)/g, (_, a, id) => a + to(id))
    .replace(/((?:xlink:)?href\s*=\s*["']#)([^"']+)/g, (_, a, id) => a + to(id))
    .replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (_, a, css, b) => a + css.replace(/#([\w-]+)/g, (m, id) => map.has(id) ? "#" + to(id) : m) + b)
    .replace(/((?:begin|end)\s*=\s*["'])([^"']+)/g, (_, a, v) => a + v.replace(/([\w-]+)\.(?=[a-z])/gi, (m, id) => map.has(id) ? to(id) + "." : m));
};

const COLOR_ATTR = /\s(fill|stroke)\s*=\s*("(?!none")[^"]*"|'(?!none')[^']*')/g;

/**
 * Simbolo dell'app → contenuto 24×24 nel colore del tratto. Accetta il contenuto di un'icona del font
 * (class="f" = pieno) oppure un SVG completo con qualsiasi viewBox (es. Material 0 -960 960 960), scalato a 24:
 * i suoi colori diventano quello del tratto e, se non ha tratti, viene disegnato pieno.
 */
export function symbol24(symbol, line, fill = false) {
  const full = /<svg\b/i.test(symbol) ? splitSVG(symbol) : null;
  let inner = (full ? full.inner : symbol).replace(/currentColor/g, line);
  inner = inner.replace(/<([a-z]+)\b([^>]*?)\bclass\s*=\s*["']f["']([^>]*?)(\/?)>/gi,
    (_, tag, a, b, end) => `<${tag}${(a + b).replace(/\s(fill|stroke)\s*=\s*("[^"]*"|'[^']*')/g, "").replace(/\s+/g, " ").trimEnd()} fill="${line}" stroke="none"${end}>`);
  if (!full) return inner;
  if (!full.vb) throw new Error("symbol: l'SVG del simbolo non ha un viewBox");
  inner = inner.replace(COLOR_ATTR, (_, k) => ` ${k}="${line}"`);
  // Fill, stroke e spessore li decide `paint`: toglierli dalla radice evita attributi doppi (SVG non valido).
  const attrs = (" " + full.attrs).replace(/currentColor/g, line).replace(COLOR_ATTR, "").replace(/\s(fill|stroke|stroke-width)\s*=\s*("[^"]*"|'[^']*')/g, "").trim();
  const stroked = /\sstroke\s*=\s*["'](?!none)/.test(" " + full.attrs + inner);
  const [x, y, l, a] = full.vb, m = Math.max(l, a), k = 24 / m;
  const paint = stroked && !fill ? `fill="none" stroke="${line}" stroke-width="${+(2.3 / k).toFixed(2)}"` : `fill="${line}" stroke="none"`;
  return `<g ${[`transform="scale(${+k.toFixed(5)}) translate(${-x - (l - m) / 2} ${-y - (a - m) / 2})"`, attrs, paint].filter(Boolean).join(" ")}>${inner}</g>`;
}

const lum = hex => [16, 8, 0].map(b => ((parseInt(hex.slice(1), 16) >> b) & 255) / 255)
  .map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
/** Avviso se scatola e sfondo non si staccano né per luce (contrasto < 1,5) né per tinta (distanza RGB < 110); altrimenti "". */
export function boxWarning(box, bg) {
  if (!HEX.test(box) || !HEX.test(bg)) return "";
  const [x, y] = [lum(box), lum(bg)].sort((p, q) => q - p);
  const rgb = h => [16, 8, 0].map(b => (parseInt(h.slice(1), 16) >> b) & 255);
  const dist = Math.hypot(...rgb(box).map((v, i) => v - rgb(bg)[i]));
  return (x + 0.05) / (y + 0.05) < 1.5 && dist < 110 ? `Scatola ${box} e sfondo ${bg} si distinguono poco: prova un'altra scatola o un altro sfondo.` : "";
}

const rgb = h => [16, 8, 0].map(b => (parseInt(h.slice(1), 16) >> b) & 255);
const dist = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
const grey = h => { const c = rgb(h); return Math.max(...c) - Math.min(...c) < 24; };

/** Colori usati in un SVG (fill, stroke, stop-color, style), il più frequente per primo; niente grigi né bianco/nero. */
export function svgColors(svg) {
  const n = new Map();
  for (const [, h] of (svg || "").matchAll(/(?:fill|stroke|stop-color)\s*[=:]\s*["']?(#[0-9a-f]{6})\b/gi)) {
    const c = h.toLowerCase();
    if (!grey(c)) n.set(c, (n.get(c) || 0) + 1);
  }
  return [...n].sort((a, b) => b[1] - a[1]).map(([c]) => c);
}

/** Colore del corpo della mascotte: il più usato che non sia l'inchiostro dei contorni. */
export const mascotBody = colors => colors.find(c => lum(c) > 0.15) || "";

/**
 * Propone fino a 3 abbinamenti scatola/sfondo dai colori dell'app e della mascotte (R00: poi si sceglie nella pagina).
 * Scatola: colori dell'app, poi della mascotte (non il corpo, se no la mascotte sparisce), poi il corpo più scuro.
 * Sfondo: sfondo dell'icona dell'app, poi tinte chiare e scure dei colori. Ogni coppia si stacca (boxWarning)
 * e lascia risaltare la mascotte; le scatole proposte sono diverse tra loro.
 * @returns {{ id: string, box: string, bg: string }[]}
 */
export function boxPalettes({ app = [], mascot = [], body = "", iconBg = "" }) {
  const ok = c => HEX.test(c || "");
  const uniq = a => [...new Set(a.filter(ok).map(c => c.toLowerCase()))];
  const far = (c, from, min) => !ok(from) || dist(c, from) >= min;
  // I colori principali della mascotte (corpo e i due più usati) non vanno sulla scatola: la mascotte sparirebbe.
  const main = uniq([body, ...mascot.filter(c => lum(c) > 0.15).slice(0, 3)]);
  const free = c => main.every(m => dist(c, m) >= 55);
  const boxes = uniq([...app, ...mascot, ok(body) ? tint(body, -0.4) : "", ...app.map(c => tint(c, -0.3)), ...app.map(c => tint(c, 0.3))])
    .filter(c => !grey(c) && lum(c) > 0.06 && free(c));
  const bgs = uniq([iconBg, ...[...app, ...mascot].map(c => tint(c, 0.6)), ...app.map(c => tint(c, -0.45))]).filter(c => c === iconBg || !grey(c));
  const out = [];
  for (const box of boxes) {
    if (out.length === 3) break;
    if (out.some(p => dist(p.box, box) < 60)) continue;
    const bg = bgs.find(b => b !== box && !boxWarning(box, b) && far(b, body, 50) && !out.some(p => p.bg === b));
    if (bg) out.push({ id: "ABC"[out.length], box, bg });
  }
  return out;
}

/**
 * @param {object} o
 * @param {string} o.mascot   SVG completo della mascotte (con viewBox); "" = app senza mascotte (R01): esce il simbolo
 * @param {string} o.box      colore principale dell'app (scatola)
 * @param {string} o.bg       colore di sfondo (di solito lo sfondo dell'icona dell'app, R04)
 * @param {string} o.ink      bordo delle zampette (l'inchiostro della mascotte); i contorni della scatola sono una tinta scura di box
 * @param {string} o.symbol   simbolo dell'app: contenuto 24×24 come in tools/icons/icons.mjs (class="f" = pieno) o SVG completo
 * @param {boolean} [o.symbolFill] simbolo pieno (loghi) invece che a tratto
 * @param {string} [o.paw]    colore delle zampette sul bordo (corpo della mascotte); vuoto = niente zampette
 * @param {number} [o.size]   larghezza della mascotte su 512 (default 300)
 * @param {number} [o.lift]   quanto esce: 0 = tutta dentro, 1 = tutta fuori (default .72)
 */
export function boxIconSVG({ mascot, box, bg, ink, symbol, symbolFill = false, paw = "", size = 300, lift = 0.72 }) {
  for (const [k, v] of Object.entries({ box, bg, ink })) if (!HEX.test(v)) throw new Error(`${k}: serve un colore #rrggbb (non ${v})`);
  if (paw && !HEX.test(paw)) throw new Error(`paw: serve un colore #rrggbb (non ${paw})`);
  const m = mascot ? splitSVG(prefixIds(mascot, "m-")) : { vb: [0, 0, 1, 1], attrs: "", inner: "" };
  if (!m?.vb) throw new Error("mascot: serve un SVG con viewBox (vuoto = app senza mascotte)");
  if (!symbol || !symbol.trim()) throw new Error("symbol: serve il simbolo dell'app (SVG 24×24)");
  const [vx, vy, vl, va] = m.vb;
  // Cubo isometrico (pendenza 1/2): spigolo orizzontale ≈ altezza, così la scatola sembra quadrata.
  const C = 256, W = 104, T = 222, D = 124, s = W / 120;
  const P = (x, y) => [x, y], add = (p, dx, dy) => [p[0] + dx * s, p[1] + dy * s];
  const L = P(C - W, T + W / 2), B = P(C, T), R = P(C + W, T + W / 2), F = P(C, T + W);
  const Ld = P(L[0], L[1] + D), Rd = P(R[0], R[1] + D), Fd = P(F[0], F[1] + D);
  const d = (...pts) => "M" + pts.map(p => p.map(n => n.toFixed(1)).join(" ")).join("L") + "Z";
  const k = size / vl, mx = C - size / 2, my = F[1] - lift * va * k;
  const line = tint(box, -0.55), sw = 'stroke-width="6" stroke-linejoin="round"';
  const face = (path, fill) => `<path d="${path}" fill="${fill}" stroke="${line}" ${sw}/>`;
  const grad = (id, a, b, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const leftFace = d(L, F, Fd, Ld), rightFace = d(R, F, Fd, Rd);
  // Adesivo sul fianco destro (stesso piano: pendenza -1/2), sotto l'aletta anteriore che lo copre in parte.
  const sym = symbol24(symbol, line, symbolFill);
  const symStyle = symbolFill ? `fill="${line}" stroke="none"` : `fill="none" stroke="${line}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"`;
  const sx = C + W / 2 + 6, sy = (F[1] + R[1]) / 2 + D * 0.5 + 12;
  // Senza mascotte (R01) il simbolo esce lui dalla scatola, su una tessera bianca: niente adesivo.
  const token = `<g transform="translate(${C} ${(F[1] - 66).toFixed(1)}) rotate(-7)">
<rect x="-76" y="-80" width="160" height="160" rx="34" fill="${tint(box, -0.6)}" opacity=".3"/>
<rect x="-80" y="-84" width="160" height="160" rx="34" fill="url(#bx-st)" stroke="${line}" stroke-width="6"/>
<g transform="translate(0 -4) scale(4.6) translate(-12 -12)" ${symStyle.replace('stroke-width="2.3"', 'stroke-width="2"')}>${sym}</g>
<path d="M-64 -70h58l-72 72v-50a22 22 0 0 1 14-22z" fill="#fff" opacity=".6"/></g>`;
  const sticker = mascot ? `<g clip-path="url(#bx-rf)"><g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)}) matrix(1 -.5 0 1 0 0) rotate(-4)">
<rect x="-35" y="-33" width="74" height="70" rx="13" fill="${tint(box, -0.5)}" opacity=".28"/>
<rect x="-38" y="-37" width="74" height="70" rx="13" fill="url(#bx-st)"/>
<g transform="translate(0 5) scale(2.1) translate(-12 -12)" ${symStyle}>${sym}</g>
<path d="M-30 -30h26l-34 34v-22a12 12 0 0 1 8-12z" fill="#fff" opacity=".55"/></g></g>` : "";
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
${mascot ? `<ellipse cx="${C}" cy="${(L[1] + F[1]) / 2 + 2}" rx="${W * 0.72}" ry="${W * 0.26}" fill="${tint(box, -0.7)}" opacity=".45"/>
<g transform="translate(${mx.toFixed(1)} ${my.toFixed(1)}) scale(${k.toFixed(4)}) translate(${-vx} ${-vy})" ${m.attrs}>${m.inner}</g>` : `<ellipse cx="${C}" cy="${(L[1] + F[1]) / 2 + 4}" rx="${W * 0.6}" ry="${W * 0.22}" fill="${tint(box, -0.7)}" opacity=".45"/>
${token}`}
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
