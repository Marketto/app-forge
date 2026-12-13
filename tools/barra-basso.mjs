#!/usr/bin/env node
// R11/R07: una barra di navigazione in basso (schede) sta attaccata al bordo inferiore e sotto non c'è niente.
//   node tools/barra-basso.mjs [cartella]     (esce con 1 se trova problemi)
// Controllo sui file, senza browser: trova nei CSS le regole «position: sticky|fixed» con «bottom: 0» (le barre in
// basso), poi nelle pagine HTML guarda cosa viene dopo l'elemento con quella classe o id. Il controllo vero, con le
// misure, è `npm run ui` dell'app (tools/ui-audit.mjs del modello).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKIP = new Set(["node_modules", "vendor", "dist", "build", ".git", "_site", "coverage", "tests", "test", "tools", "docs", ".claude"]);

function files(dir, re, out = [], depth = 0) {
  if (depth > 6) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) files(p, re, out, depth + 1); else if (re.test(e.name)) out.push(p);
  }
  return out;
}

/** Classi e id delle barre in basso in un testo CSS: regole con position sticky/fixed e bottom 0. */
/** Il lato inferiore vale 0? Da `bottom` (0, 0px, env(safe-area-inset-bottom), anche con !important) o da `inset`. */
function bottomZero(corpo) {
  const ZERO = /^(0(px|rem|em)?|env\(safe-area-inset-bottom[^)]*\)|max\(0[^)]*\))$/;
  const b = /(?:^|[;\s{])bottom\s*:\s*([^;]+)/.exec(corpo);
  if (b) return ZERO.test(b[1].replace(/!important/, "").trim());
  const i = /(?:^|[;\s{])inset\s*:\s*([^;]+)/.exec(corpo);
  if (!i) return false;
  const v = i[1].replace(/!important/, "").trim().split(/\s+/); // 1 valore: tutti; 2: alto/basso, lati; 3–4: il terzo è il basso
  return ZERO.test(v.length < 3 ? v[0] : v[2]);
}

export function selettoriBarra(css) {
  const out = new Set();
  css = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const corpo = m[2];
    if (!/position\s*:\s*(sticky|fixed)/.test(corpo) || !bottomZero(corpo)) continue;
    if (/(^|[;\s])top\s*:\s*0/.test(corpo) && /(^|[;\s])height\s*:\s*100/.test(corpo)) continue; // velo a tutto schermo
    if (/(^|[;\s])inset\s*:\s*0\s*(;|$|!)/.test(corpo)) continue; // velo: tutti i lati a 0
    for (const sel of m[1].split(",")) {
      const ultimo = (sel.trim().split(/[\s>+~]+/).pop() || "").replace(/:(not|is|where|has)\([^)]*\)/g, "");
      if (/::?(before|after)|^(body|html|dialog|@)/.test(ultimo)) continue;
      const parti = [...ultimo.matchAll(/([.#])([\w-]+)/g)].map(t => t[1] + t[2]);
      if (parti.length) parti.forEach(x => out.add(x));
      else if (/^[a-z][\w-]*$/.test(ultimo)) out.add(ultimo); // solo il tag (nav { … })
    }
  }
  return [...out].filter(s => !/^\.(toast|tour|skip|sr|veil|overlay|backdrop|modal|sheet|snackbar)/.test(s));
}

/** Cosa c'è di visibile dopo la barra (fino a </body>), tolti commenti, dialoghi, script, template e contenitori vuoti. */
export function dopoLaBarra(html, sel) {
  const pulito = html.replace(/<!--[\s\S]*?-->/g, m => m.replace(/[^\n]/g, " ")); // stessi a capo: numeri di riga giusti
  let ap;
  if (sel[0] === "#" || sel[0] === ".") {
    const attr = sel[0] === "#" ? `id=["']${sel.slice(1)}["']` : `class=["'](?:[^"']*\\s)?${sel.slice(1)}(?:\\s[^"']*)?["']`;
    ap = new RegExp(`<([a-zA-Z][\\w-]*)\\b[^>]*${attr}[^>]*>`).exec(pulito);
  } else { // solo il tag: l'ultimo nel body (la barra in basso è in fondo; un <nav> in alto non conta)
    const re = new RegExp(`<(${sel})\\b[^>]*>`, "gi"); re.lastIndex = Math.max(0, pulito.search(/<body\b/i));
    for (let m; (m = re.exec(pulito));) ap = m;
  }
  if (!ap) return null;
  // fine dell'elemento: conta le aperture e chiusure dello stesso tag
  const tag = ap[1].toLowerCase(), re = new RegExp(`<(/?)${tag}\\b[^>]*>`, "gi");
  re.lastIndex = ap.index + ap[0].length;
  let prof = 1, fine = -1;
  for (let m; (m = re.exec(pulito));) { prof += m[1] ? -1 : 1; if (!prof) { fine = re.lastIndex; break; } }
  if (fine < 0) return null;
  // solo barre vere: con pulsanti o link dentro, non decorazioni (sfondi fissi, aria-hidden)
  if (/aria-hidden=["']true["']/.test(ap[0]) || !/<(button|a)\b|role=["'](tab|link|button)["']/.test(pulito.slice(ap.index, fine))) return null;
  const chiude = pulito.search(/<\/body>/i);
  let resto = pulito.slice(fine, chiude < 0 ? undefined : chiude);
  const riga = pulito.slice(0, fine).split("\n").length;
  resto = resto.replace(/<(dialog|script|template|style|noscript)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<(input|img|br|hr|link|meta|source)\b[^>]*>/gi, m => (/\shidden(?=[\s=>\/])|type=["']hidden["']/.test(m) ? "" : m))
    .replace(/<([a-zA-Z][\w-]*)\b[^>]*\shidden(?=[\s=>\/])[^>]*>[\s\S]*?<\/\1>/g, "")
    .replace(/<div\b[^>]*(role=["']status["']|aria-live|class=["'][^"']*\btoast\b)[^>]*>\s*<\/div>/gi, "");
  const primo = /<([a-zA-Z][\w-]*)\b[^>]*>/.exec(resto);
  return primo ? { riga, cosa: primo[0].slice(0, 80) } : null;
}

/** Problemi di tutta l'app: [{ file, riga, barra, cosa }]. */
export function controlla(dir) {
  dir = path.resolve(dir);
  const pagine = files(dir, /\.html?$/);
  const stili = pagine.map(f => [...fs.readFileSync(f, "utf8").matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]).join("\n")); // app in un file solo
  const sel = [...new Set([...files(dir, /\.(css|scss)$/).map(f => fs.readFileSync(f, "utf8")), ...stili].flatMap(selettoriBarra))];
  const out = [];
  for (const f of pagine) {
    const html = fs.readFileSync(f, "utf8");
    for (const s of sel) { const p = dopoLaBarra(html, s); if (p) out.push({ file: path.relative(dir, f), riga: p.riga, barra: s, cosa: p.cosa }); }
  }
  return { barre: sel, problemi: out };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const { barre, problemi } = controlla(process.argv[2] || ".");
  if (!problemi.length) { console.log(`Barra in basso OK${barre.length ? ` (${barre.join(", ")})` : " (nessuna barra in basso)"}`); process.exit(0); }
  for (const p of problemi) console.log(`⚠️ ${p.file}:${p.riga} dopo la barra in basso ${p.barra} c'è ${p.cosa} (R07/R11: sotto la barra non va niente)`);
  process.exit(1);
}
