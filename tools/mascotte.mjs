// Mascotte, personaggi e icone di un'app: cosa c'è, cosa non va, foglio da guardare (skill verifica-mascotte).
//   node tools/mascotte.mjs criteri                       criteri R01–R04 (fonte unica per verifiche e proposte)
//   (--sorgenti a,b: file della mascotte che il nome non fa trovare, es. app/app.js)
//   node tools/mascotte.mjs profilo   --app <dir> [--json] sorgenti di mascotte/personaggi, icone, manifest, Android
//   node tools/mascotte.mjs controlla --app <dir> [--json] manifest, icone mancanti, versioni ritagliate fuori dal cerchio,
//                                                          icona più vecchia della mascotte, controlli del kit
//   node tools/mascotte.mjs foglio    --app <dir> --out <file.png>   icone come le mostra il telefono (quadrato, cerchio,
//                                                          48 px, chiaro e scuro) da guardare o mettere nella pagina di proposte
// Il cerchio si misura sul contorno scuro della mascotte (R01: contorno morbido scuro): funziona anche con lo sfondo pieno.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SKIP = /(^|\/)(node_modules|vendor|dist|build|\.git|coverage|_site|target|\.gradle|Pods|docs|shots|tests?|intermediates)(\/|$)/;

/** Criteri delle mascotte e delle icone che le mostrano (R01–R04 e scelte del proprietario). */
export const CRITERI = [
  ["originale", "Non ricorda personaggi, mascotte di marchi o loghi esistenti (sagoma, colori, accessori tipici)."],
  ["kawaii", "Kawaii giapponese anni '90/2000: testa grande e corpo piccolo, occhioni lucidi con due riflessi, guance rosa, pastello."],
  ["contorno", "Contorno morbido scuro, tinta scura del corpo, mai nero puro; uno stile solo (sfumato o a bande) su tutte le parti."],
  ["leggibile", "Si riconosce a 48 px e come silhouette (orecchie, coda, ciuffo)."],
  ["viso-libero", "Nessun oggetto sopra occhi, naso o bocca: davanti alla pancia solo sotto il viso, altrimenti di lato in una mano."],
  ["calza", "Ciò che indossa (cappello, casco) è poco più largo della parte che copre, la avvolge e non la attraversa."],
  ["accessorio", "L'accessorio, se c'è, dice cosa fa l'app; semplice, con 2–3 dettagli di colore."],
  ["icona-proporzioni", "Icona: mascotte ~82% dell'altezza, centrata sugli occhi se è di fronte, sfondo che la esalta (contorno/sfondo ≥ 3:1)."],
  ["icona-cerchio", "Versioni ritagliate: tutto (orecchie, accessorio) nel cerchio sicuro, con margine; maskable 80%, adattiva Android 66 dp su 108."],
  ["icona-allineata", "Icona, favicon e icone degli store mostrano la mascotte attuale, generate dalla sua fonte unica (mai ritoccate a mano)."],
  ["viva", "Animata e interattiva: respira, sbatte le ciglia, segue il dito, reagisce a tocco, carezza e abbraccio; ferma con «riduci movimento»."],
  ["frasi", "Frasi brevi, gentili, motivazionali, mai giudicanti, nel carattere della mascotte, in tutte le lingue."],
  ["personaggi", "Gli altri personaggi dell'app seguono gli stessi criteri e lo stesso stile della mascotte."],
];

const leggi = f => { try { return fs.readFileSync(f, "utf8"); } catch { return null; } };

function giro(dir, ok, rel = "", out = []) {
  let es = [];
  try { es = fs.readdirSync(path.join(dir, rel), { withFileTypes: true }); } catch { return out; }
  for (const e of es) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.name.startsWith(".") || SKIP.test(r)) continue;
    if (e.isDirectory()) giro(dir, ok, r, out);
    else if (ok(r)) out.push(r);
  }
  return out;
}

/** Icone dichiarate nei manifest (anche in vite.config: VitePWA) con dimensione e scopo. */
function iconeManifest(dir) {
  const out = [];
  for (const m of giro(dir, r => /(^|\/)(manifest\.(webmanifest|json)|site\.webmanifest)$/.test(r) && !/android|ios|apps\//.test(r))) {
    try {
      const j = JSON.parse(leggi(path.join(dir, m)));
      for (const i of j.icons || []) out.push({ manifest: m, src: i.src, sizes: i.sizes || "", purpose: i.purpose || "any", file: risolvi(dir, m, i.src) });
    } catch { /* non è un manifest */ }
  }
  for (const v of giro(dir, r => /^vite\.config\.[mc]?[jt]s$/.test(r))) {
    const t = leggi(path.join(dir, v));
    for (const [, src, sizes, purpose] of t.matchAll(/src:\s*["']([^"']+)["'][^}]*?sizes:\s*["']([^"']+)["'](?:[^}]*?purpose:\s*["']([^"']+)["'])?/g))
      out.push({ manifest: v, src, sizes, purpose: purpose || "any", file: risolvi(dir, "public/x", src) });
  }
  return out;
}

function risolvi(dir, manifest, src) {
  const s = src.replace(/^\.?\//, "").replace(/[?#].*$/, "");
  for (const base of [path.dirname(manifest), "public", "app", "."]) {
    const f = path.join(base, s);
    if (fs.existsSync(path.join(dir, f))) return f;
  }
  return null;
}

/** Nome e animale della mascotte dal catalogo di app-forge, se l'app c'è (cartella = id o nome del repo). */
function mascotteCatalogo(dir) {
  try {
    const cat = JSON.parse(leggi(path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), "catalog/apps.json")));
    const base = path.basename(path.resolve(dir)).toLowerCase();
    const a = (Array.isArray(cat) ? cat : cat.apps || []).find(x => [x.id, x.repo?.split("/")[1]].some(v => v?.toLowerCase() === base));
    // Il nome della mascotte vale solo se non è dentro il nome dell'app (Suri in SuriClean prenderebbe tutto).
    return a?.mascotte ? [a.mascotte.nome, a.mascotte.animale].filter(v => v && v.length > 2 && !`${a.id} ${a.nome}`.toLowerCase().includes(v.toLowerCase())).map(v => v.toLowerCase()) : [];
  } catch { return []; }
}

/** Icone citate da index.html (rel="icon", rel="apple-touch-icon"). */
function linkIcone(dir) {
  const out = [];
  for (const base of [".", "public", "app"]) {
    const t = leggi(path.join(dir, base, "index.html"));
    if (!t) continue;
    for (const [, href] of t.matchAll(/<link[^>]+rel="(?:shortcut )?(?:icon|apple-touch-icon)"[^>]*href="([^"]+)"/g)) {
      const f = path.join(base, href.replace(/^\.?\//, "").replace(/[?#].*$/, ""));
      if (fs.existsSync(path.join(dir, f))) out.push(path.normalize(f));
    }
  }
  return out;
}

/** Cosa c'è: sorgenti di mascotte e personaggi, icone del manifest, favicon, Android, iOS. */
export function profilo(dir, extra = []) {
  dir = path.resolve(dir);
  // Nomi da cercare: parole comuni più nome e animale della mascotte nel catalogo di app-forge (Suri, Otto, gufo…).
  const parole = ["mascot", "mascotte", "character", "personagg", "sprite", ...mascotteCatalogo(dir)];
  const re = new RegExp(`(${parole.map(p => p.replace(/\W/g, "")).filter(Boolean).join("|")})`, "i");
  const sorgenti = giro(dir, r => re.test(path.basename(r)) && /\.(m?js|ts|tsx|jsx|svg|py|json|kt|swift)$/.test(r) && !/\.(test|spec)\./.test(r) && !/(^|\/)(locales?|i18n|lang)\//.test(r));
  sorgenti.push(...extra.filter(f => fs.existsSync(path.join(dir, f)) && !sorgenti.includes(f)));
  const manifest = iconeManifest(dir);
  const favicon = [...new Set([...giro(dir, r => /(^|\/)(favicon[\w-]*\.(svg|ico|png)|apple-touch-icon[\w-]*\.png)$/.test(r)), ...linkIcone(dir)])];
  const android = giro(dir, r => /res\/mipmap-xxxhdpi\/ic_launcher(_foreground|_round)?\.(png|webp)$/.test(r));
  const ios = giro(dir, r => /AppIcon\.appiconset\/[^/]+\.png$/.test(r)).slice(0, 3);
  return { sorgenti, manifest, favicon, android, ios };
}

function ultimoCommit(dir, files) {
  if (!files.length) return 0;
  try { return +execFileSync("git", ["-C", dir, "log", "-1", "--format=%ct", "--", ...files], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim() || 0; } catch { return 0; }
}

/** Misura nel browser quanto si allarga il contorno scuro della mascotte, in frazioni del lato (raggio dal centro). */
export async function misuraContorni(dir, files) {
  if (!files.length) return {};
  let chromium;
  try { ({ chromium } = await import("playwright")); } catch { return null; }
  const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const p = await b.newPage();
  const out = {};
  for (const f of files) {
    const data = fs.readFileSync(path.join(dir, f)).toString("base64");
    const tipo = f.endsWith(".svg") ? "image/svg+xml" : f.endsWith(".webp") ? "image/webp" : "image/png";
    out[f] = await p.evaluate(async src => {
      const img = new Image(); img.src = src; await img.decode();
      const N = 256, c = document.createElement("canvas"); c.width = c.height = N;
      const g = c.getContext("2d"); g.drawImage(img, 0, 0, N, N);
      const d = g.getImageData(0, 0, N, N).data, r = [];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const i = (y * N + x) * 4, a = d[i + 3];
        if (a < 128) continue;
        const L = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
        if (L < 0.3) r.push(Math.hypot(x + 0.5 - N / 2, y + 0.5 - N / 2) / N);
      }
      const ang = [[2, 2], [N - 3, 2], [2, N - 3], [N - 3, N - 3]].map(([x, y]) => { const i = (y * N + x) * 4; return (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; });
      if (r.length < 30 || ang.some(L => L < 0.35)) return null; // niente contorno scuro o sfondo scuro: si guarda il foglio
      r.sort((a, b) => a - b);
      return +r[Math.floor(r.length * 0.995)].toFixed(3);
    }, `data:${tipo};base64,${data}`);
  }
  await b.close();
  return out;
}

/** Controlli: [{livello, cosa, correzione}]. */
export async function controlla(dir, { misura = true, sorgenti = [] } = {}) {
  dir = path.resolve(dir);
  const pr = profilo(dir, sorgenti), out = [], add = (livello, cosa, correzione) => out.push({ livello, cosa, correzione });
  const pwa = fs.existsSync(path.join(dir, "index.html")) || pr.manifest.length;
  if (pwa && !pr.manifest.length && fs.existsSync(path.join(dir, "index.html"))) add("⚠️", "nessun manifest con icone", "aggiungi manifest.webmanifest con icone 192, 512 e maskable (R05)");
  if (pr.manifest.length) {
    const ha = (s, p) => pr.manifest.some(i => i.sizes.split(" ").includes(s) && (!p || i.purpose.split(" ").includes(p)));
    for (const s of ["192x192", "512x512"]) if (!ha(s)) add("⚠️", `manifest senza icona ${s}`, "rigenera le icone (npm run icons) e dichiarale nel manifest");
    if (!pr.manifest.some(i => i.purpose.split(" ").includes("maskable"))) add("⚠️", "manifest senza icona maskable: Android ritaglia l'icona normale e può tagliare la mascotte", "aggiungi maskable-512.png (purpose maskable) con la mascotte nel cerchio sicuro");
    if (pr.manifest.some(i => /any/.test(i.purpose) && /maskable/.test(i.purpose))) add("❔", "la stessa immagine fa da icona e da maskable («any maskable»): o è piccola nel quadrato o si taglia nel cerchio", "due immagini: icona normale e maskable");
    for (const i of pr.manifest) if (!i.file) add("⚠️", `${i.manifest}: icona ${i.src} non trovata`, "correggi il percorso o rigenera l'icona");
  }
  if (pwa && !pr.favicon.length) add("❔", "nessuna favicon", "favicon.svg dalla versione mini della mascotte");

  if (misura) {
    const mask = [...new Set(pr.manifest.filter(i => i.file && /maskable/.test(i.purpose)).map(i => i.file))];
    const fg = pr.android.filter(f => /_foreground/.test(f));
    const r = await misuraContorni(dir, [...mask, ...fg]);
    if (r == null) add("❔", "Playwright non disponibile: cerchio non misurato", "npm install in app-forge (o CHROMIUM_PATH) e ripeti, oppure guarda il foglio");
    else for (const [f, v] of Object.entries(r)) {
      if (v == null) { add("❔", `${f}: contorno scuro non trovato, cerchio non misurato`, "guarda il foglio"); continue; }
      const [sicuro, visibile, nome] = fg.includes(f) ? [33 / 108, 36 / 108, "adattiva Android (66 dp su 108)"] : [0.39, 0.4, "maskable (cerchio dell'80%)"];
      if (v > visibile) add("⚠️", `${f}: la mascotte esce dal cerchio ${nome}: larga ${Math.round(v * 200)}% del lato, il cerchio ne mostra ${Math.round(visibile * 200)}%: il telefono la taglia`, "rigenera con app-forge (adatta con maskable/adattiva, R04) o rimpicciolisci la mascotte in quella versione");
      else if (v > sicuro) add("❔", `${f}: la mascotte sfiora il bordo del cerchio ${nome} (larga ${Math.round(v * 200)}% del lato, zona sicura ${Math.round(sicuro * 200)}%)`, "lascia un po' di margine: rigenera con la regola del cerchio (R04)");
    }
  }

  const icone = [...pr.manifest.map(i => i.file).filter(Boolean), ...pr.favicon, ...pr.android];
  const tS = ultimoCommit(dir, pr.sorgenti), tI = ultimoCommit(dir, icone);
  if (tS && tI && tS - tI > 86400) add("❔", `la mascotte è cambiata ${Math.round((tS - tI) / 86400)} giorni dopo l'ultima icona`, "se l'icona mostra la mascotte, rigenerala dalla fonte (npm run icons o il generatore dell'app)");
  if (!pr.sorgenti.length) add("❔", "nessun file di mascotte o personaggi trovato dal nome", "indica la fonte con --sorgenti <file,…> (es. app/app.js, scripts/make-icon.py)");

  if (fs.existsSync(path.join(dir, "tools/mascotte-check.mjs")) && fs.existsSync(path.join(dir, "js/mascot.js"))) {
    try { execFileSync("node", ["tools/mascotte-check.mjs"], { cwd: dir, encoding: "utf8", stdio: "pipe" }); }
    catch (e) { for (const l of String(e.stdout).split("\n").filter(l => /^Mascotte: (?!\d+ problemi)/.test(l))) add("⚠️", l.replace(/^Mascotte: /, "kit: "), "correggi SPEC/COLORS in js/mascot.js (skill mascotte-e-icone)"); }
  }
  return out;
}

/** Foglio PNG: ogni icona nel quadrato arrotondato, nel cerchio come la ritaglia il telefono e a 48 px, su chiaro e scuro. */
export async function foglio(dir, out) {
  dir = path.resolve(dir);
  const pr = profilo(dir);
  const voci = [];
  const vista = (f, tipo) => ({ f, tipo, src: `data:${f.endsWith(".svg") ? "image/svg+xml" : "image/png"};base64,${fs.readFileSync(path.join(dir, f)).toString("base64")}` });
  const visti = new Set();
  for (const i of pr.manifest) if (i.file && !visti.has(i.file)) { visti.add(i.file); voci.push(vista(i.file, /maskable/.test(i.purpose) ? "maskable" : "icona")); }
  for (const f of pr.android.filter(f => /_foreground/.test(f))) voci.push(vista(f, "adattiva"));
  for (const f of pr.favicon.filter(f => /\.(svg|png)$/.test(f)).slice(0, 2)) voci.push(vista(f, "favicon"));
  if (!voci.length) throw new Error("nessuna icona trovata");
  const cella = v => {
    // maskable: il telefono può mostrare solo il cerchio dell'80%; adattiva: i 72 dp centrali su 108, a cerchio.
    const zoom = v.tipo === "maskable" ? 1.25 : v.tipo === "adattiva" ? 1.5 : 1;
    const tondo = v.tipo === "maskable" || v.tipo === "adattiva";
    const img = (px, r) => `<div style="width:${px}px;height:${px}px;border-radius:${r};overflow:hidden;display:inline-block;margin:6px;vertical-align:middle;background:#ddd"><img src="${v.src}" style="width:${px * zoom}px;height:${px * zoom}px;margin:${-px * (zoom - 1) / 2}px"></div>`;
    return `<div class="c"><b>${v.f}</b><br>${img(144, tondo ? "50%" : "22%")}${tondo ? img(144, "30%") : ""}${img(48, tondo ? "50%" : "22%")}${img(32, tondo ? "50%" : "22%")}</div>`;
  };
  const html = `<html><body style="margin:0;font:13px system-ui"><style>.c{display:inline-block;padding:10px;margin:6px;border-radius:12px}</style>
    ${["#f4f4f6", "#1d1b22"].map(bg => `<div style="background:${bg};color:${bg === "#1d1b22" ? "#eee" : "#222"};padding:8px">${voci.map(cella).join("")}</div>`).join("")}</body></html>`;
  const { chromium } = await import("playwright");
  const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const p = await b.newPage({ viewport: { width: 1200, height: 400 } });
  await p.setContent(html);
  await p.waitForLoadState("networkidle");
  await p.screenshot({ path: out, fullPage: true });
  await b.close();
  return { out, voci: voci.map(v => `${v.tipo}: ${v.f}`) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [cmd, ...a] = process.argv.slice(2);
  const opt = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
  const dir = opt("--app") || ".", json = a.includes("--json"), sorgenti = (opt("--sorgenti") || "").split(",").filter(Boolean);
  if (cmd === "criteri") console.log(json ? JSON.stringify(CRITERI) : CRITERI.map(([k, t], i) => `${i + 1}. ${k}: ${t}`).join("\n"));
  else if (cmd === "profilo") {
    const p = profilo(dir, sorgenti);
    if (json) console.log(JSON.stringify(p));
    else {
      console.log(`Sorgenti di mascotte e personaggi (${p.sorgenti.length}):\n  ${p.sorgenti.slice(0, 20).join("\n  ") || "—"}`);
      console.log(`Icone nei manifest:\n  ${p.manifest.map(i => `${i.src} ${i.sizes} ${i.purpose}${i.file ? "" : " (manca)"}`).join("\n  ") || "—"}`);
      console.log(`Favicon e Apple: ${p.favicon.join(", ") || "—"}\nAndroid: ${p.android.join(", ") || "—"}\niOS: ${p.ios.length ? p.ios.join(", ") + "…" : "—"}`);
    }
  } else if (cmd === "controlla") {
    const r = await controlla(dir, { sorgenti });
    if (json) console.log(JSON.stringify(r));
    else {
      for (const x of r) console.log(`${x.livello} ${x.cosa}\n   → ${x.correzione}`);
      console.log(r.length ? `Mascotte e icone: ${r.filter(x => x.livello === "⚠️").length} da correggere, ${r.filter(x => x.livello === "❔").length} da valutare` : "Mascotte e icone OK");
    }
    process.exit(r.some(x => x.livello === "⚠️") ? 1 : 0);
  } else if (cmd === "foglio") {
    const r = await foglio(dir, path.resolve(opt("--out") || "mascotte-foglio.png"));
    console.log(`Foglio: ${r.out}\n  ${r.voci.join("\n  ")}`);
  } else {
    console.log("uso: node tools/mascotte.mjs criteri | profilo|controlla --app <dir> [--json] | foglio --app <dir> --out <file.png>");
    process.exit(2);
  }
}
