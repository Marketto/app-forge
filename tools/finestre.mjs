// R22 Finestre del browser (alert, confirm, prompt) nel codice di un'app: dove sono e cosa dicono.
//   node tools/finestre.mjs --app <dir> [--json]     elenco file:riga, tipo e testo; esce con 1 se ne trova
//   node tools/finestre.mjs rapporto --app <dir> [--app <dir>…] --out <file.html>   rapporto interattivo per più app
//     (da correggere: finestre del browser; da valutare: finestre di sistema delle app native, <dialog> senza titolo)
// Usato da controlla-app (R22), da agentica e dai rapporti. Le app native usano i componenti del sistema: qui si
// guarda solo il codice web (anche l'interfaccia web delle app desktop).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const SKIP = /^(node_modules|vendor|dist|build|coverage|_site|target|\.git|\.claude|docs|tests?|__tests__|tools|scripts|archivio|intermediates)$/;
const EXT = /\.(m?js|cjs|ts|tsx|jsx|vue|svelte|html)$/;
const TIPO = { alert: "avviso", confirm: "conferma", prompt: "domanda" };
// alert( / confirm( / prompt( come funzione globale o di window/self/globalThis; non metodi (deferred.prompt()).
const RE = /(^|[^\w.$])(?:(?:window|self|globalThis)\.)?(alert|confirm|prompt)\s*\(/g;

/** Toglie i commenti di riga e le stringhe dei test, lasciando il testo per l'anteprima. */
const senzaCommenti = l => l.replace(/^\s*\/\/.*$|\s\/\/\s.*$/, "");

export function trova(dir) {
  dir = path.resolve(dir);
  const out = [];
  const giro = rel => {
    let es = [];
    try { es = fs.readdirSync(path.join(dir, rel), { withFileTypes: true }); } catch { return; }
    for (const e of es) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) { if (!SKIP.test(e.name) && !e.name.startsWith(".")) giro(r); continue; }
      if (!EXT.test(e.name) || /\.(test|spec|min)\./.test(e.name) || /\.d\.ts$/.test(e.name)) continue;
      const testo = fs.readFileSync(path.join(dir, r), "utf8"), righe = testo.split("\n");
      // Funzioni dell'app con lo stesso nome (function confirm…, const confirm =, import { confirm }): non sono del browser.
      const locali = new Set(["alert", "confirm", "prompt"].filter(n => new RegExp(`\\bfunction\\s+${n}\\b|\\b(const|let|var)\\s+${n}\\b|import\\s*\\{[^}]*\\b${n}\\b[^}]*\\}\\s*from`).test(testo)));
      let blocco = false;
      righe.forEach((riga, i) => {
        // Commenti a blocco /* … */ e righe di commento.
        const inizio = blocco;
        if (/\/\*/.test(riga) && !/\*\//.test(riga.slice(riga.indexOf("/*")))) blocco = true;
        if (blocco && /\*\//.test(riga)) blocco = false;
        if (inizio || /^\s*(\*|\/\*)/.test(riga)) return;
        const l = senzaCommenti(riga);
        if (l.length > 2000) return; // righe minificate
        // Definizioni di metodo o di tipo: confirm(ok) { … }, prompt(): Promise<void>;
        if (/^\s*(async\s+)?(alert|confirm|prompt)\s*\([^)]*\)\s*(:|\{)/.test(l)) return;
        for (const m of l.matchAll(RE)) {
          if (locali.has(m[2])) continue;
          if (/function\s+$|=>\s*$/.test(l.slice(0, m.index + m[1].length))) continue;
          const dopo = l.slice(m.index + m[0].length);
          out.push({ file: r, riga: i + 1, tipo: TIPO[m[2]], funzione: m[2], testo: anteprima(dopo, righe.slice(i + 1, i + 3).join(" ")) });
        }
      });
    }
  };
  giro("");
  return out;
}

// Finestre di sistema delle app native: ammesse se lo stile del sistema è una scelta dell'app (R22), da valutare.
const NATIVI = [
  [/\.swift$/, /\.(alert|confirmationDialog)\s*\(|\bNSAlert\s*\(|\bUIAlertController\s*\(/, "Apple (SwiftUI/AppKit/UIKit)"],
  [/\.(kt|java)$/, /\b(AlertDialog\.Builder|MaterialAlertDialogBuilder)\s*\(/, "Android"],
  [/\.rs$/, /\bMessageBoxW\s*\(|\bNSAlert\b[^;]*::|"(zenity|kdialog|qarma|yad)"|\bdialog::(message|ask|confirm)\b|\brfd::MessageDialog/, "desktop (Win32, zenity/kdialog, NSAlert, Tauri)"],
  [/\.(m?js|ts|tsx)$/, /from\s+["']@tauri-apps\/[\w/-]*dialog["']/, "Tauri"],
];
const SKIP_NATIVI = /^(node_modules|vendor|dist|build|target|\.git|\.gradle|Pods|DerivedData|tests?|Tests|androidTest|docs|tools|scripts)$/;

/** Finestre di sistema nel codice nativo: [{file, riga, piattaforma, testo}]. */
export function trovaNativi(dir) {
  dir = path.resolve(dir);
  const out = [];
  const giro = rel => {
    let es = [];
    try { es = fs.readdirSync(path.join(dir, rel), { withFileTypes: true }); } catch { return; }
    for (const e of es) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) { if (!SKIP_NATIVI.test(e.name) && !e.name.startsWith(".")) giro(r); continue; }
      const regola = NATIVI.find(([ext]) => ext.test(e.name));
      if (!regola || /test/i.test(e.name)) continue;
      fs.readFileSync(path.join(dir, r), "utf8").split("\n").forEach((riga, i) => {
        if (/^\s*(\/\/|\*|\/\*|#)/.test(riga)) return;
        if (regola[1].test(riga)) out.push({ file: r, riga: i + 1, piattaforma: regola[2], testo: riga.trim().slice(0, 140) });
      });
    }
  };
  giro("");
  return out;
}

/** Argomento della chiamata, accorciato: una stringa, una chiave di traduzione t("…") o l'espressione. */
function anteprima(dopo, seguito) {
  const s = `${dopo} ${seguito}`.trim();
  let prof = 1, i = 0;
  for (; i < s.length && prof; i++) { if (s[i] === "(") prof++; else if (s[i] === ")") prof--; }
  const arg = s.slice(0, Math.max(0, i - 1)).replace(/\s+/g, " ").trim();
  return arg.length > 140 ? `${arg.slice(0, 137)}…` : arg;
}

/** Finestre dell'app (<dialog>, role="dialog") senza titolo collegato per i lettori di schermo: da controllare. */
const ROLE = /role\s*=\s*\{?\s*["'`](alert)?dialog["'`]/;
const ETICHETTA = /aria-labelledby|aria-label\b|ariaLabel|ariaLabelledBy|aria-labelledBy/;

/**
 * Finestre senza titolo in un file. Per un tag (<dialog …> o <x … role="dialog">) guarda il tag di apertura
 * stesso: aria-label, oppure aria-labelledby con un id che esiste nel file (un valore calcolato, es. {titleId},
 * vale come presente; `altrove` = testo degli altri file, dove il titolo può essere creato). Per le finestre create da JavaScript (createElement, setAttribute("role", …), role: …)
 * cerca l'etichetta nelle righe vicine.
 */
export function senzaTitoloIn(testo, altrove = "") {
  const out = [], righe = testo.split("\n");
  const rigaDi = i => testo.slice(0, i).split("\n").length;
  const commento = n => /^\s*(\/\/|\*)/.test(righe[n - 1] || "") || (righe[n - 1] || "").length > 2000;
  // 1. tag
  const tag = /<([a-zA-Z][\w.-]*)\b/g;
  for (let m; (m = tag.exec(testo));) {
    let j = m.index + m[0].length, prof = 0, q = null;
    for (; j < testo.length && j < m.index + 3000; j++) {
      const c = testo[j];
      if (q) { if (c === q) q = null; continue; }
      if (c === '"' || c === "'" || c === "`") q = c;
      else if (c === "{") prof++;
      else if (c === "}") prof--;
      else if (c === ">" && prof <= 0) break;
    }
    const apertura = testo.slice(m.index, j + 1);
    if (!(m[1].toLowerCase() === "dialog" || ROLE.test(apertura))) continue;
    const n = rigaDi(m.index);
    if (commento(n)) continue;
    const lab = /aria-labelledby\s*=\s*(["'])([^"']*)\1/i.exec(apertura);
    let ok = /aria-label\s*=|ariaLabel\s*=|aria-labelledby\s*=\s*\{/i.test(apertura);
    if (lab) ok = lab[2].split(/\s+/).filter(Boolean).every(id => id.includes("${") || new RegExp(`id\\s*[=:]\\s*["'\`]${id.replace(/[.*+?^$()|[\]\\]/g, "\\$&")}["'\`]`).test(testo + "\n" + altrove));
    if (!ok) out.push({ riga: n, testo: righe[n - 1].trim().slice(0, 140) });
  }
  // 2. finestre create da JavaScript
  righe.forEach((riga, i) => {
    if (commento(i + 1)) return;
    const m = /(?:([\w$]+)\s*=\s*[\w$.]*createElement\(\s*["']dialog["']\s*\))|(?:([\w$]+)\.setAttribute\(\s*["']role["']\s*,\s*["'](?:alert)?dialog["'])|(role:\s*["'](?:alert)?dialog["'])/.exec(riga);
    if (!m) return;
    const vicino = righe.slice(Math.max(0, i - 3), i + 8).join("\n");
    // con il nome della variabile, l'etichetta deve essere sua (non di un pulsante lì vicino)
    const v = (m[1] || m[2] || "").replace(/\$/g, "\\$");
    const ok = v ? new RegExp(`\\b${v}\\.(setAttribute\\(\\s*["']aria-label(ledby)?["']|ariaLabel(ledBy)?\\s*=)`).test(vicino) : ETICHETTA.test(vicino);
    if (!ok) out.push({ riga: i + 1, testo: riga.trim().slice(0, 140) });
  });
  return out.sort((a, b) => a.riga - b.riga);
}

export function dialoghiSenzaTitolo(dir) {
  dir = path.resolve(dir);
  const out = [];
  const giro = rel => {
    let es = [];
    try { es = fs.readdirSync(path.join(dir, rel), { withFileTypes: true }); } catch { return; }
    for (const e of es) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) { if (!SKIP.test(e.name) && !e.name.startsWith(".")) giro(r); continue; }
      if (!EXT.test(e.name) || /\.(test|spec|min)\./.test(e.name)) continue;
      file.push([r, fs.readFileSync(path.join(dir, r), "utf8")]);
    }
  };
  const file = [];
  giro("");
  const tutto = file.map(f => f[1]).join("\n");
  for (const [r, testo] of file) for (const x of senzaTitoloIn(testo, tutto)) out.push({ file: r, ...x });
  return out;
}

/** Indirizzo GitHub del repo (per i link alle righe), se si ricava dal remote. */
function github(dir) {
  try {
    const u = execFileSync("git", ["-C", dir, "remote", "get-url", "origin"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    const m = /github\.com[/:]([^/]+)\/([^/]+?)(\.git)?$/.exec(u) || /\/git\/([^/]+)\/([^/]+?)(\.git)?$/.exec(u);
    const ramo = execFileSync("git", ["-C", dir, "rev-parse", "--abbrev-ref", "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    return m ? `https://github.com/${m[1]}/${m[2]}/blob/${ramo || "main"}` : null;
  } catch { return null; }
}

const CORREZIONE = {
  avviso: "messaggio in pagina (toast) o avvisa() con lo stile dell'app",
  conferma: "conferma() con lo stile dell'app: pulsante col nome dell'azione, focus su «Annulla» se non si annulla",
  domanda: "chiedi() con lo stile dell'app: campo con etichetta, Esc = annulla",
};

/** Dati del rapporto per più app: [{ nome, dir, link, browser, nativi, senzaTitolo }]. */
export function analizza(dirs) {
  return dirs.map(d => {
    const dir = path.resolve(d);
    return { nome: nomeApp(dir), dir: path.basename(dir), link: github(dir), browser: trova(dir).map(x => ({ ...x, correzione: CORREZIONE[x.tipo] })), nativi: trovaNativi(dir), senzaTitolo: dialoghiSenzaTitolo(dir) };
  });
}

/** Nome dell'app: manifest (anche in app/ o public/), poi configurazione di Vite, poi titolo del README, poi la cartella. */
function nomeApp(dir) {
  for (const f of ["manifest.webmanifest", "app/manifest.webmanifest", "public/manifest.webmanifest", "manifest.json", "public/manifest.json"]) {
    try { const n = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")).name; if (n) return n; } catch { /* prossimo */ }
  }
  for (const f of ["vite.config.ts", "vite.config.js", "vite.config.mjs"]) {
    try { const m = /manifest:\s*\{[\s\S]*?\bname:\s*["'`]([^"'`]+)/.exec(fs.readFileSync(path.join(dir, f), "utf8")); if (m) return m[1]; } catch { /* prossimo */ }
  }
  try { const m = /^#\s+(.+)$/m.exec(fs.readFileSync(path.join(dir, "README.md"), "utf8")); if (m) return m[1].replace(/[—–-].*$/, "").replace(/[*_`]/g, "").trim(); } catch { /* cartella */ }
  return path.basename(dir);
}

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** Pagina HTML interattiva: elenco app, voci da correggere e da valutare, scelta a caselle e prompt di risposta. */
export function rapportoHTML(dati, { titolo = "Finestre e messaggi da correggere (R22)", data = new Date().toISOString().slice(0, 10) } = {}) {
  const voce = (app, x, livello, cosa, dettaglio, id) => `<li class="voce ${livello}" data-livello="${livello}">
      <label><input type="checkbox" data-id="${esc(id)}" data-app="${esc(app.nome)}" data-riga="${esc(`${x.file}:${x.riga} ${cosa}`)}" ${livello === "corr" ? "checked" : ""}>
      <span class="dove">${app.link ? `<a href="${esc(`${app.link}/${x.file}#L${x.riga}`)}" target="_blank" rel="noopener">${esc(x.file)}:${x.riga}</a>` : `${esc(x.file)}:${x.riga}`}</span>
      <span class="cosa">${esc(cosa)}</span></label>${dettaglio ? `<div class="det">${dettaglio}</div>` : ""}</li>`;
  let n = 0;
  const sezioni = dati.map(app => {
    const corr = app.browser.map(x => voce(app, x, "corr", `${x.funzione}() — ${x.tipo}`, `<code>${esc(x.testo || "—")}</code><br>→ ${esc(x.correzione)}`, `b${n++}`));
    const val = [
      ...app.senzaTitolo.map(x => voce(app, x, "val", "finestra dell'app senza titolo collegato (aria-labelledby)", `<code>${esc(x.testo)}</code>`, `t${n++}`)),
      ...app.nativi.map(x => voce(app, x, "val", `finestra di sistema · ${x.piattaforma}`, `<code>${esc(x.testo)}</code><br>→ va bene se lo stile del sistema è voluto; altrimenti un componente dell'app`, `n${n++}`)),
    ];
    const stato = corr.length ? `<b class="pill corr">${corr.length} da correggere</b>` : `<b class="pill ok">nessuna finestra del browser</b>`;
    return `<details class="app" ${corr.length ? "open" : ""} data-corr="${corr.length}" data-val="${val.length}"><summary><span class="nome">${esc(app.nome)}</span> ${stato}${val.length ? ` <b class="pill val">${val.length} da valutare</b>` : ""}</summary>
      ${corr.length ? `<h3>Da correggere</h3><ul>${corr.join("")}</ul>` : ""}${val.length ? `<h3>Da valutare</h3><ul>${val.join("")}</ul>` : ""}${!corr.length && !val.length ? `<p class="muto">Niente da segnalare.</p>` : ""}</details>`;
  }).join("");
  const tot = dati.reduce((a, x) => a + x.browser.length, 0), totVal = dati.reduce((a, x) => a + x.nativi.length + x.senzaTitolo.length, 0);
  return `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titolo)}</title>
<style>
:root{--bg:#fff8fb;--card:#fff;--ink:#3a2e4a;--mut:#6a5d7a;--line:#f0dce6;--acc:#c2416b;--corr:#b3261e;--val:#8a5a00;--ok:#2f7d4f}
@media (prefers-color-scheme:dark){:root{--bg:#1d1a2b;--card:#2b2540;--ink:#f6eefc;--mut:#c9bddc;--line:#3d3456;--acc:#ff9cbd;--corr:#ff9b8f;--val:#f3c46b;--ok:#7ad3a0}}
*{box-sizing:border-box}body{margin:0;font:16px/1.45 system-ui,sans-serif;background:var(--bg);color:var(--ink)}
main{max-width:860px;margin:0 auto;padding:16px}h1{font-size:1.35rem;margin:.2em 0}.muto{color:var(--mut)}
.filtri{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.filtri button{min-height:44px;padding:0 14px;border-radius:999px;border:2px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-weight:600;cursor:pointer}
.filtri button[aria-pressed=true]{border-color:var(--acc);color:var(--acc)}
.app{background:var(--card);border:2px solid var(--line);border-radius:16px;margin:10px 0;padding:4px 14px}
summary{cursor:pointer;min-height:44px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-weight:700}.nome{font-size:1.1rem}
.pill{font-size:.8rem;padding:2px 10px;border-radius:999px;border:2px solid currentColor}.pill.corr{color:var(--corr)}.pill.val{color:var(--val)}.pill.ok{color:var(--ok)}
h3{font-size:.95rem;margin:12px 0 4px;color:var(--mut)}ul{list-style:none;padding:0;margin:0}
.voce{border-top:1px solid var(--line);padding:8px 0}.voce label{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:baseline;cursor:pointer}
.voce input{width:22px;height:22px;accent-color:var(--acc)}.dove a{color:var(--acc)}.cosa{font-weight:600}.corr .cosa{color:var(--corr)}.val .cosa{color:var(--val)}
.det{margin:4px 0 0 32px;color:var(--mut);font-size:.92rem;overflow-wrap:anywhere}code{font-size:.88em}
.risposta{border-top:2px solid var(--line);margin-top:16px;padding:10px 0}
textarea{width:100%;min-height:110px;border-radius:12px;border:2px solid var(--line);background:var(--card);color:var(--ink);font:14px/1.4 ui-monospace,monospace;padding:8px}
.copia{min-height:44px;padding:0 18px;border-radius:999px;border:0;background:var(--acc);color:var(--bg);font:inherit;font-weight:700;cursor:pointer;margin-top:6px}
</style></head><body><main>
<h1>${esc(titolo)}</h1>
<p class="muto">${esc(data)} · ${dati.length} app · <b>${tot}</b> finestre del browser da correggere · ${totVal} da valutare. Regola R22: avvisi, conferme e domande con le finestre dell'app, mai <code>alert()</code>, <code>confirm()</code>, <code>prompt()</code>.</p>
<div class="filtri" role="group" aria-label="Filtro">
<button type="button" data-f="tutte" aria-pressed="true">Tutte le app</button><button type="button" data-f="corr" aria-pressed="false">Solo da correggere</button><button type="button" data-f="val" aria-pressed="false">Anche da valutare</button></div>
${sezioni}
<section class="risposta" aria-labelledby="rispT"><h2 id="rispT" style="font-size:1rem;margin:4px 0">Prompt di risposta (spunta cosa correggere)</h2>
<textarea id="prompt" readonly aria-labelledby="rispT"></textarea><button class="copia" type="button" id="copia">Copia</button> <span id="esito" class="muto" role="status"></span></section>
</main><script>
const caselle=[...document.querySelectorAll('input[type=checkbox]')];
function aggiorna(){const s=caselle.filter(c=>c.checked);const per={};for(const c of s)(per[c.dataset.app]||=[]).push(c.dataset.riga);
const righe=Object.entries(per).map(([a,v])=>'- '+a+':\\n'+v.map(x=>'  - '+x).join('\\n'));
document.getElementById('prompt').value=righe.length?'Correggi secondo R22 (finestre dell\\'app al posto di quelle del browser), su ogni app con le sue regole e un test:\\n'+righe.join('\\n'):'Nessuna correzione scelta.';}
caselle.forEach(c=>c.addEventListener('change',aggiorna));aggiorna();
document.querySelectorAll('.filtri button').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.filtri button').forEach(x=>x.setAttribute('aria-pressed',x===b));
const f=b.dataset.f;document.querySelectorAll('.app').forEach(a=>{a.hidden=f==='corr'?!+a.dataset.corr:f==='val'?!(+a.dataset.corr||+a.dataset.val):false;});
document.querySelectorAll('.voce.val').forEach(v=>v.hidden=f==='corr');}));
document.getElementById('copia').addEventListener('click',async()=>{const t=document.getElementById('prompt');try{await navigator.clipboard.writeText(t.value);}catch{t.select();document.execCommand('copy');}document.getElementById('esito').textContent='Copiato';});
</script></body></html>`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv[2] === "rapporto") {
    const a = process.argv.slice(3), dirs = [], o = a.indexOf("--out");
    a.forEach((v, i) => { if (a[i - 1] === "--app") dirs.push(v); });
    const out = o >= 0 ? a[o + 1] : "finestre-rapporto.html";
    const dati = analizza(dirs);
    fs.writeFileSync(out, rapportoHTML(dati));
    for (const d of dati) console.log(`${d.nome}: ${d.browser.length} da correggere, ${d.nativi.length + d.senzaTitolo.length} da valutare`);
    console.log(`Rapporto: ${out}`);
    process.exit(0);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1] && process.argv[2] !== "rapporto") {
  const a = process.argv.slice(2), i = a.indexOf("--app"), dir = i >= 0 ? a[i + 1] : ".";
  const r = trova(dir);
  if (a.includes("--json")) console.log(JSON.stringify(r));
  else {
    for (const x of r) console.log(`${x.file}:${x.riga}  ${x.funzione}() — ${x.tipo}: ${x.testo}`);
    console.log(r.length ? `R22: ${r.length} finestre del browser da sostituire con quelle dell'app (avvisa/conferma/chiedi di js/finestra.js)` : "R22 OK: nessuna finestra del browser");
  }
  process.exit(r.length ? 1 : 0);
}
