// Pagina per indicare un punto disegnando su un'immagine (skill segna-punto). Funziona da telefono e da PC,
// anche senza server: i segni diventano coordinate in % dentro un prompt da copiare e incollare.
//   node tools/segna.mjs <immagine.png|jpg|webp|gif|svg> [-o pagina.html] [--domanda "Dove vuoi il pulsante?"]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif", svg: "image/svg+xml" };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** Riassunto di un tratto (punti in 0..1): riquadro e centro in %, per il prompt. */
export function describeStroke(pts) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), pc = v => Math.round(v * 100);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const small = x1 - x0 < 0.03 && y1 - y0 < 0.03;
  return small ? `punto a x ${pc((x0 + x1) / 2)}%, y ${pc((y0 + y1) / 2)}%`
    : `zona x ${pc(x0)}–${pc(x1)}%, y ${pc(y0)}–${pc(y1)}% (centro ${pc((x0 + x1) / 2)}%, ${pc((y0 + y1) / 2)}%)`;
}

/** Pagina da un file immagine: usata dalla riga di comando e dallo strumento MCP. */
export function segnaDaFile(file, domanda = "") {
  const ext = path.extname(file).slice(1).toLowerCase();
  if (!MIME[ext] || !fs.existsSync(file)) throw new Error("immagine: serve un file png, jpg, webp, gif o svg esistente");
  return creaSegna({ img: `data:${MIME[ext]};base64,${fs.readFileSync(file).toString("base64")}`, name: path.basename(file), domanda });
}

export function creaSegna({ img, name, domanda = "" }) {
  return `<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Segna sull'immagine</title>
<style>
:root{color-scheme:light dark;--bg:light-dark(#f6f7fb,#15151f);--card:light-dark(#fff,#1f1f2e);--ink:light-dark(#1e2033,#eceaf6);--mute:light-dark(#5b5f78,#a9a7bf);--pink:light-dark(#b8325d,#ff8fb3);--line:light-dark(#e3e5ef,#33334a)}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,sans-serif;padding:14px max(4vw,12px) 200px}
h1{font-size:22px;margin:0 0 4px}p{margin:0 0 10px;color:var(--mute)}
.stage{position:relative;max-width:900px;margin:0 auto;border-radius:12px;overflow:hidden;border:1px solid var(--line);touch-action:none}
.stage img{display:block;width:100%;height:auto;user-select:none;-webkit-user-drag:none}
canvas{position:absolute;inset:0;width:100%;height:100%;cursor:crosshair}
.tools{display:flex;gap:8px;flex-wrap:wrap;margin:10px auto;max-width:900px}
button{font:inherit;font-weight:700;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:12px;padding:10px 14px;min-height:44px;cursor:pointer}
button:focus-visible,textarea:focus-visible,input:focus-visible{outline:3px solid var(--pink);outline-offset:2px}
ol{max-width:900px;margin:8px auto;padding-left:22px}li{margin:6px 0}li input{width:100%;font:inherit;padding:8px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink)}
.dock{position:fixed;left:0;right:0;bottom:0;background:var(--card);border-top:1px solid var(--line);padding:10px max(4vw,12px)}
.dock div{max-width:900px;margin:0 auto;display:flex;gap:10px;align-items:center}
textarea{display:block;width:100%;max-width:900px;margin:8px auto 0;height:74px;font:13px/1.4 ui-monospace,monospace;border:1px solid var(--line);border-radius:10px;padding:8px;background:var(--bg);color:var(--ink)}
.copy{margin-left:auto;background:var(--pink);color:#fff;border:0}
</style></head><body>
<h1>Segna sull'immagine</h1>
<p>${esc(domanda || "Disegna con il dito o il mouse sul punto da cambiare. Ogni tratto diventa un segno numerato: aggiungi una nota se serve.")}</p>
<div class="stage" id="stage"><img id="img" src="${img}" alt="${esc(name)}"><canvas id="cv" aria-label="Area di disegno"></canvas></div>
<div class="tools"><button id="undo" type="button">Annulla l'ultimo</button><button id="clear" type="button">Cancella tutto</button></div>
<ol id="marks"></ol>
<div class="dock"><div><strong id="n">Nessun segno</strong><button class="copy" id="copy" type="button" disabled>Copia il prompt</button></div>
<textarea id="out" readonly aria-label="Prompt da incollare"></textarea></div>
<script>
{
const NAME = ${JSON.stringify(name).replace(/</g, "\\u003c")}, cv = document.getElementById("cv"), img = document.getElementById("img"), ctx = cv.getContext("2d");
const strokes = [], notes = [];
let cur = null;
const describe = ${describeStroke.toString()};
function size() { const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1; cv.width = r.width * d; cv.height = r.height * d; draw(); }
function draw() {
  ctx.clearRect(0, 0, cv.width, cv.height);
  const W = cv.width, H = cv.height, d = devicePixelRatio || 1;
  strokes.concat(cur ? [cur] : []).forEach((s, i) => {
    ctx.lineWidth = 5 * d; ctx.lineCap = ctx.lineJoin = "round"; ctx.strokeStyle = "#ff2e7e"; ctx.beginPath();
    s.forEach(([x, y], j) => j ? ctx.lineTo(x * W, y * H) : ctx.moveTo(x * W, y * H)); ctx.stroke();
    if (s !== cur) { const [x, y] = s[0]; ctx.fillStyle = "#ff2e7e"; ctx.beginPath(); ctx.arc(x * W, y * H, 12 * d, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = (13 * d) + "px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(i + 1, x * W, y * H); }
  });
}
const pt = e => { const r = cv.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
cv.addEventListener("pointerdown", e => { cv.setPointerCapture(e.pointerId); cur = [pt(e)]; draw(); });
cv.addEventListener("pointermove", e => { if (cur) { cur.push(pt(e)); draw(); } });
const end = () => { if (!cur) return; strokes.push(cur); notes.push(""); cur = null; render(); };
cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
document.getElementById("undo").onclick = () => { strokes.pop(); notes.pop(); render(); };
document.getElementById("clear").onclick = () => { strokes.length = notes.length = 0; render(); };
const out = document.getElementById("out"), copy = document.getElementById("copy"), list = document.getElementById("marks");
function prompt() {
  out.value = strokes.length ? [\`Segni sull'immagine «\${NAME}» (coordinate in % di larghezza e altezza, origine in alto a sinistra):\`,
    ...strokes.map((s, i) => \`\${i + 1}. \${describe(s)}\${notes[i].trim() ? " — " + notes[i].trim() : ""}\`),
    "Ripetimi a parole cosa hai capito che indico, poi procedi."].join("\\n") : "";
  document.getElementById("n").textContent = strokes.length ? strokes.length + (strokes.length === 1 ? " segno" : " segni") : "Nessun segno";
  copy.disabled = !strokes.length;
}
function render() {
  list.innerHTML = strokes.map((s, i) => \`<li><input data-i="\${i}" placeholder="Nota per il segno \${i + 1} (facoltativa)" aria-label="Nota per il segno \${i + 1}"></li>\`).join("");
  list.querySelectorAll("input").forEach(inp => { inp.value = notes[inp.dataset.i]; inp.oninput = () => { notes[inp.dataset.i] = inp.value; prompt(); }; });
  draw(); prompt();
}
copy.onclick = async () => { try { await navigator.clipboard.writeText(out.value); copy.textContent = "Copiato ✓"; } catch { out.select(); copy.textContent = "Selezionato: copia"; } setTimeout(() => copy.textContent = "Copia il prompt", 1800); };
new ResizeObserver(size).observe(cv); img.complete ? size() : img.addEventListener("load", size);
}
</script></body></html>`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const a = process.argv.slice(2), file = a.find(x => !x.startsWith("-") && a[a.indexOf(x) - 1] !== "-o" && a[a.indexOf(x) - 1] !== "--domanda");
  const val = k => (a.indexOf(k) >= 0 ? a[a.indexOf(k) + 1] : "");
  if (!file) { console.error("Uso: node tools/segna.mjs <immagine.png|jpg|webp|gif|svg> [-o pagina.html] [--domanda \"…\"]"); process.exit(1); }
  const outFile = val("-o") || file.replace(/\.[^.]+$/, "") + "-segna.html";
  try { fs.writeFileSync(outFile, segnaDaFile(file, val("--domanda"))); } catch (e) { console.error(e.message); process.exit(1); }
  console.log(`Pagina pronta: ${outFile} (aprila dal telefono o dal PC; pubblicala come artifact per vederla in remoto)`);
}
