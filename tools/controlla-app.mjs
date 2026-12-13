#!/usr/bin/env node
// Controlla un'app rispetto alle regole comuni R00–R22 (.claude/skills/regole-app/SKILL.md) e stampa cosa manca.
//   node tools/controlla-app.mjs [cartella] [--json] [--tutto]   (di base solo ⚠️ e ❔: costa meno token)
// Controllo veloce sui file, senza browser: ✅ ok · ⚠️ manca · ❔ da verificare a mano · ➖ non serve per quest'app.
// È il punto di partenza delle skill migliora-app, verifica e revisione: ogni ⚠️ va confermato leggendo il codice.
import { leggiApp, testiLegali, rileva, controlla as controllaLegale } from "./legale.mjs";
import fs from "node:fs";
import { appProfilo } from "./profilo.mjs";
import { trova as trovaFinestre } from "./finestre.mjs";
import { controlla as barraBasso } from "./barra-basso.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKIP = new Set(["node_modules", "vendor", "dist", "build", ".git", "_site", "coverage", ".next", "target", "Pods", "DerivedData"]);
import { LINGUE as LINGUE_MAP } from "../template/pwa-statica/js/i18n.js";
export const LINGUE = Object.keys(LINGUE_MAP); // fonte unica: LINGUE del modello (R08)
const catalogo = () => appProfilo(); // facoltativo: senza profilo è vuoto
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function controlla(dir) {
  dir = path.resolve(dir);
  const files = [];
  (function walk(d, depth) {
    if (depth > 7) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (SKIP.has(e.name)) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p, depth + 1); else files.push(path.relative(dir, p));
    }
  })(dir, 0);
  const cache = new Map();
  const text = f => {
    if (!cache.has(f)) { let t = ""; try { const p = path.join(dir, f); if (fs.statSync(p).size < 512 * 1024) t = fs.readFileSync(p, "utf8"); } catch {} cache.set(f, t); }
    return cache.get(f);
  };
  const has = re => files.filter(f => re.test(f));
  const notTool = f => !/^(tools|tests?|scripts|\.claude|\.github|docs)\//.test(f);
  const code = has(/\.(js|mjs|jsx|ts|tsx|vue|svelte|html)$/).filter(notTool);
  const css = has(/\.(css|scss)$/);
  const any = (list, re) => list.some(f => re.test(text(f)));
  const pkg = files.includes("package.json") ? (() => { try { return JSON.parse(text("package.json")); } catch { return {}; } })() : {};
  const scripts = Object.entries(pkg.scripts || {}).map(([k, v]) => `${k} ${v}`);
  const out = [];
  const add = (ok, regola, cosa, dettaglio = "") => out.push({ ok, regola, cosa, dettaglio });
  const NA = "na";

  const vite = has(/^vite\.config\./);
  const vitePwa = any(vite, /VitePWA|vite-plugin-pwa/);
  const native = files.includes("Package.swift") || has(/Cargo\.toml$|\.xcodeproj\//).length > 0;
  const manifest = has(/manifest\.(webmanifest|json)$/).filter(f => !/package|tsconfig|i18n|locales|\.claude/.test(f));
  const manText = manifest.map(text).join("\n") + vite.map(text).join("\n");

  // R01–R02 Mascotte
  const known = catalogo().find(a => a.id.toLowerCase() === path.basename(dir).toLowerCase())?.mascotte?.nome;
  const knownRe = known && known !== "—" ? "|(^|/)" + reEsc(known.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()) + "[^/]*\\.(js|ts|tsx|mjs|svg|py)$" : "";
  const mascot = has(new RegExp(`mascot|mascotte${knownRe}`, "i")).filter(f => !/\.claude|\.md$/.test(f));
  const noMascot = any(has(/config\.(js|ts|json)$/), /["']?mascot["']?\s*:\s*false/);
  if (noMascot) add(NA, 1, "Mascotte", "scelta: senza mascotte");
  else {
    add(mascot.length > 0, 1, "Mascotte da una fonte unica", mascot.find(f => /(^|\/)mascot\.(m?js|ts)$/.test(f)) || mascot[0] || "nessun file mascot*");
    add(any([...css, ...code], /@keyframes[^{]*(blink|breath|respir|ciglia|idle|bob|float)|animation:[^;]*(blink|breath|respir|idle)/i), 1, "Mascotte animata (respiro, ciglia…)", "");
    { const g = any(mascot, /Gradient/); add(g, 1, "Mascotte curata (volumi e riflessi con gradienti)", g ? "" : "solo colori piatti: aggiungi luce, ombra e riflessi"); }
    add(any(css, /cubic-bezier/), 1, "Animazioni fluide (easing morbidi, parti secondarie sfalsate)", "");
    { const k = any(mascot, /buildMascot/) && any(mascot, /data-mood/); add(k, 1, "Mascotte col kit (stati con data-mood, versione mini)", k ? "" : "porta js/mascot-kit.js dal modello (skill porta-funzione)"); }
    add(any(code, /pointermove|mousemove|deviceorientation/) && mascot.length > 0, 2, "Mascotte interattiva (occhi che seguono, reazioni al tocco)", "");
    const locs = has(/(^|\/)(locales|i18n|lang|lingue)\/(it|en)\.(json|js|ts)$/);
    add(any(locs, /(cheer|motiv|incoragg|mascot)[^"']*["']\s*:\s*["'][^"']*\|/i) || any(code, /cheer|motivat|incoragg/i), 2, "Frasi di incoraggiamento della mascotte", "");
  }

  // R03 Icone in font
  const fontIcons = has(/\.(woff2?|ttf)$/).filter(f => /icon|glyph|ic[-_]/i.test(f));
  add(fontIcons.length > 0 || any(css, /@font-face[^}]*icon/i), 3, "Icone in font", fontIcons[0] || "nessun font di icone");
  add(any(code, /aria-hidden=["']true["']/), 3, "Icone nascoste ai lettori di schermo (aria-hidden)", "");

  // R04–R06 Icona, installazione, aggiornamenti
  add(/maskable/.test(manText), 4, "Icona maskable", "");
  add((manifest.length > 0 || vitePwa) && /192/.test(manText) && /512/.test(manText), 5, "Manifest con icone 192 e 512", manifest[0] || (vitePwa ? "vite-plugin-pwa" : "manca"));
  add(any(code, /beforeinstallprompt/), 5, "Pulsante Installa", "");
  add(any(code, /navigator\.standalone|install\.ios|Add to Home Screen|schermata Home/i) || any(has(/(locales|i18n|lang)\/(it|en)\.json$/), /Home/), 5, "Indicazioni per iPhone/iPad", "");
  const sw = has(/(^|\/)(sw|service-worker)\.(js|ts)$/);
  add(sw.length > 0 || vitePwa || native, 6, "Funziona offline (service worker)", sw[0] || (vitePwa ? "vite-plugin-pwa" : native ? "app nativa" : "manca"));
  add(any([...code, ...vite], /updatefound|controllerchange|skipWaiting|autoUpdate|registerSW|onNeedRefresh/) || native, 6, "Aggiornamenti automatici", "");
  const ver = has(/(^|\/)version\.(js|ts|json)$/);
  add(ver.length > 0 || !!pkg.version, 6, "Versione in un posto solo", ver[0] || (pkg.version ? `package.json ${pkg.version}` : "manca"));

  // R07 Versione e Condividi
  // Se mostrarli e dove lo sceglie il proprietario (CONFIG.version / CONFIG.share): con «no» non servono.
  const cfgTxt = has(/(^|\/)config\.(js|ts|json)$/).map(text).join("\n");
  const scelta = k => (new RegExp(`["']?${k}["']?\\s*:\\s*["'](alto|mascotte|impostazioni|no)["']`).exec(cfgTxt) || [])[1];
  if (scelta("version") === "no") add(NA, 7, "Versione", "scelta: non mostrarla");
  else add(any(code, /APP_VERSION|__APP_VERSION__|VITE_APP_VERSION|appVersion|version\.js/), 7, "Versione visibile nell'app", scelta("version") ? `posto: ${scelta("version")}` : "");
  if (scelta("share") === "no") add(NA, 7, "Condividi", "scelta: non mostrarlo");
  else add(any(code, /navigator\.share/), 7, "Pulsante Condividi (navigator.share)", scelta("share") ? `posto: ${scelta("share")}` : "");

  // R08 Lingue
  const LANG = /(^|\/)[a-z]{2,3}([-_][A-Za-z]{2,4})?\.(json|js|ts)$/;
  const byDir = {};
  for (const f of files) if (LANG.test(f) && !/test|legal|vendor|tesseract|audio|\.claude/i.test(f)) (byDir[path.dirname(f)] ||= []).push(path.basename(f));
  // Prima le cartelle con un nome da traduzioni (locales, i18n…), poi la più numerosa: file come js/ads.js o js/app.js
  // hanno nomi di 3 lettere ma non sono lingue.
  const named = d => /(^|\/)(locales|i18n|lang|lingue|translations)$/.test(d);
  const [locDir, langs = []] = Object.entries(byDir).sort((a, b) => (named(a[0]) - named(b[0])) || (a[1].length - b[1].length)).pop() || [];
  if (locDir && (langs.length >= 5 || /(^|\/)(locales|i18n|lang|lingue|translations)$/.test(locDir))) {
    const codes = langs.map(l => l.split(".")[0].toLowerCase().split(/[-_]/)[0]);
    const missing = LINGUE.filter(c => !codes.includes(c));
    add(missing.length === 0, 8, "Tutte le 42 lingue", missing.length ? `${langs.length} in ${locDir}; mancano ${missing.length}: ${missing.slice(0, 12).join(" ")}${missing.length > 12 ? " …" : ""}` : `${langs.length} in ${locDir}`);
    const ref = langs.find(l => l === "en.json") || langs.find(l => l === "it.json");
    if (ref) {
      const flat = (o, p = "") => Object.entries(o || {}).flatMap(([k, v]) => v && typeof v === "object" ? flat(v, p + k + ".") : [p + k]);
      const parse = f => { try { return JSON.parse(text(f)); } catch { return {}; } };
      const keys = flat(parse(`${locDir}/${ref}`));
      const gaps = langs.filter(l => l.endsWith(".json")).map(l => { const have = new Set(flat(parse(`${locDir}/${l}`))); return [l, keys.filter(k => !have.has(k)).length]; }).filter(([, n]) => n);
      add(gaps.length === 0, 8, "Chiavi allineate a " + ref, gaps.length ? gaps.slice(0, 5).map(([l, n]) => `${l}: −${n}`).join(", ") + (gaps.length > 5 ? ` … (+${gaps.length - 5})` : "") : "tutte");
    }
  } else {
    const single = has(/(^|\/)(locales|i18n|translations|strings)\.(js|ts|json)$/)[0];
    add(null, 8, "Tutte le 42 lingue", single ? `tutte in un file (${single}): contale leggendolo` : "non trovate: forse non tradotta, controlla");
  }
  add(any(code, /["']rtl["']|\.dir\s*=|\brtl\b/i), 8, "Arabo da destra a sinistra (rtl)", "");
  add(has(/i18n[-_]?check|check[-_]?i18n/i).length > 0 || scripts.some(s => /i18n/.test(s)), 8, "Controllo automatico traduzioni", "");

  // R09–R12 Accessibilità, temi, layout, semplicità
  add(any([...css, ...code], /prefers-reduced-motion|reducedMotion/), 9, "Riduci movimento", "");
  add(any(code, /aria-label/), 9, "Pulsanti con aria-label", "");
  add(has(/ui[-_]?audit|a11y|axe/i).length > 0 || "axe-core" in (pkg.devDependencies || {}), 9, "Controllo automatico accessibilità (axe)", "");
  add(any([...css, ...code], /prefers-color-scheme:\s*dark|data-theme=["']?dark|\.dark\b|theme.*dark/i), 10, "Tema scuro", "");
  add(any([...css, ...code], /prefers-contrast|data-theme=["']?contrast|high-?contrast|alto contrasto/i), 10, "Tema ad alto contrasto", "");
  add(any([...css, ...code], /data-theme=["']?cb|daltoni|colou?r-?blind|okabe|deuteran|protan/i), 10, "Tema per daltonici", "");
  let fixed = 0;
  for (const f of css) for (const line of text(f).split("\n")) if (/#[0-9a-f]{3,8}\b|rgb\(/i.test(line) && !/^\s*--|\[data-theme|:root/.test(line)) fixed++;
  add(fixed <= 10, 10, "Colori solo da variabili", `${fixed} righe CSS con colori fissi fuori dalle variabili`);
  add(any(has(/\.html$/), /name=["']viewport["']/) || native, 11, "Viewport per telefoni", "");
  add(has(/ui[-_]?audit|e2e|layout[-_]?check/i).filter(f => /\.(m?js|ts)$/.test(f)).length > 0, 11, "Controllo automatico layout (overflow, sovrapposizioni)", "");
  { const b = barraBasso(dir); if (b.barre.length) add(!b.problemi.length, 11, "Barra in basso attaccata al bordo, niente sotto (né versione né link)", b.problemi.map(p => `${p.file}:${p.riga} ${p.barra} → ${p.cosa}`).join("; ")); }

  // R21 Aggiornamenti in pagina e tastiera
  if (!native) {
    add(any(has(/\.html$/), /name=["']viewport["'][^>]*interactive-widget=resizes-content/), 21, "Pagina che si accorcia con la tastiera del telefono", "nel meta viewport: interactive-widget=resizes-content");
    // Ricarica della pagina fuori dall'aggiornamento di versione (service worker), o pagina rifatta da capo a ogni azione.
    const reload = code.filter(f => !/update|sw\b|service-?worker|version/i.test(f)).filter(f => /location\.reload\(/.test(text(f)));
    if (reload.length) add(null, 21, "Ricarica della pagina dopo un'azione sui dati", `location.reload() in ${reload.join(", ")}: deve servire solo per una versione nuova (R06)`);
    const rifatta = code.filter(f => /\b(main|body|app|root|content)\w*\.(innerHTML|outerHTML)\s*=|(\$|querySelector|getElementById)\(\s*["'`](#?main|#app|#root|body)["'`]\)\.innerHTML\s*=/i.test(text(f)));
    if (rifatta.length) add(null, 21, "Schermata ricostruita da capo a ogni azione", `${rifatta.join(", ")}: aggiorna solo le parti toccate (js/lista.js del modello), scorrimento e focus restano`);
    const autofocus = code.filter(f => /showModal\(\)[\s\S]{0,200}(input|textarea)[^\n]{0,80}\.focus\(/.test(text(f)));
    if (autofocus.length) add(null, 21, "Focus automatico su un campo all'apertura dei dialoghi", `${autofocus.join(", ")}: sui touch apre la tastiera da sola (focusDialogo in js/tastiera.js)`);
  }
  // R22 Finestre dell'app, mai alert/confirm/prompt del browser (tools/finestre.mjs)
  if (!native || code.some(f => /\.(m?js|ts|tsx|jsx|html)$/.test(f))) {
    const fin = trovaFinestre(dir);
    add(!fin.length, 22, "Finestre dell'app, mai alert/confirm/prompt del browser", fin.length ? `${fin.slice(0, 3).map(x => `${x.file}:${x.riga} ${x.funzione}()`).join(", ")}${fin.length > 3 ? ` e altre ${fin.length - 3}` : ""} → avvisa/conferma/chiedi di js/finestra.js del modello` : "");
  }
  add(null, 12, "Semplice e intuitiva", "da valutare guardando l'app: un'azione principale per schermata, max 5 schede");

  // R13–R15 Wizard, legale, statistiche
  const tour = has(/tour|wizard|onboard|coach/i).filter(f => !/\.claude|\.md$|test/.test(f));
  add(tour.length > 0, 13, "Wizard con focus sugli elementi", tour[0] || "");
  add(tour.some(f => /seen|version|\bv:/.test(text(f))), 13, "Wizard una volta e solo novità dopo aggiornamento", "");
  const spot = tour.filter(f => /getBoundingClientRect/.test(text(f)));
  if (spot.length) add(spot.some(f => /requestAnimationFrame|ResizeObserver/.test(text(f))), 13, "Riquadro del wizard che segue l'elemento", spot.some(f => /requestAnimationFrame|ResizeObserver/.test(text(f))) ? "" : `${spot[0]}: posizione calcolata una volta, può sfalsarsi → porta place/topBars/track da js/tour.js del modello`);
  const legal = has(/legal|privacy|terms|condizioni/i).filter(f => !/\.claude|privacy[-_]?check|test/.test(f));
  add(legal.length > 0, 14, "Privacy e condizioni d'uso", legal[0] || "");
  add(legal.some(f => /disclaimer|responsabilit|liability|garanzi/i.test(text(f))), 14, "Scarico di responsabilità", "");
  add(any(code, /POLICY_VERSION|policyVersion|legal.*version|accepted/i), 14, "Accettazione con versione del testo", "");
  // Contenuto dei testi legali rispetto a ciò che fa l'app (GDPR art. 13, condizioni, IA, cloud, minori…): tools/legale.mjs.
  if (legal.length) {
    // Il modello (ancora con __NOME__) ha le parti […] da adattare di proposito.
    const fl = leggiApp(dir), modello = legal.some(f => text(f).includes("__NOME__"));
    const r = controllaLegale(testiLegali(fl), rileva(fl), fl).filter(x => x.livello === "⚠️" && !(modello && /non ancora adattate/.test(x.cosa)));
    const cosa = [...new Set(r.map(x => x.cosa))];
    add(!cosa.length, 14, "Testi legali completi (GDPR art. 13, condizioni, funzioni dell'app)", cosa.length ? `${cosa.length} mancanze, es. ${cosa.slice(0, 2).join("; ")} — skill legale (npx github:Marketto/app-forge legale controlla)` : "");
  }
  // Pubblicità (skill pubblicita): solo se c'è; la privacy deve dirlo (cookie di terze parti, come disattivarli).
  if (any(code, /\bca-pub-\d{10,}/)) {
    const okAds = legal.some(f => /adsense|adssettings/i.test(text(f)));
    add(okAds, 14, "Privacy che parla della pubblicità AdSense", okAds ? "" : "aggiungi il paragrafo AdSense (skill pubblicita, npx github:Marketto/app-forge annunci applica)");
    const rev = any(code, /showRevocationMessage/);
    add(rev, 15, "Revoca del consenso alla pubblicità («Impostazioni privacy e cookie»)", rev ? "" : "pulsante nelle Impostazioni che chiama googlefc.showRevocationMessage (skill pubblicita)");
  }
  const stats = any(code, /goatcounter|plausible|umami|simpleanalytics/i);
  add(stats, 15, "Statistiche anonime d'uso", "");
  if (stats) add(any(code, /consent|consenso|setConsent/i), 15, "Statistiche solo con consenso", "");

  // R16–R18 Facoltative
  const audio = any(code, /AudioContext|new Audio\(|\.mp3|\.ogg|<audio/);
  if (audio) add(any(code, /music|musica|aria-pressed|mute/i), 16, "Interruttore della musica", "");
  else add(NA, 16, "Musica", "l'app non ha audio (chiedi se la vuole)");
  const heavy = any(code, /tesseract|pdf\.?js|pdfjs|ffmpeg|\bocr\b|OffscreenCanvas|\.wasm/i);
  const worker = any(code, /new Worker\(|new SharedWorker\(|\?worker/);
  if (heavy || worker) {
    add(worker, 17, "Elaborazioni in un Web Worker", worker ? "" : "l'app elabora file ma non usa Worker");
    const alive = any(code, /mediaSession|humWav|Sfondo\.|sfondo\.js|background\.js/);
    add(alive, 17, "Continua con app nascosta o schermo spento (tono muto + riquadro del lettore)", alive ? "" : "porta js/background.js dal modello");
  }
  else add(NA, 17, "Lavoro in background", "nessuna elaborazione pesante trovata");
  // Indirizzi e SDK dei servizi cloud, non la sola parola (es. in un commento) né Google Fonts.
  const CLOUD = /dropboxapi\.com|dropbox\.com\/oauth2|\bnew Dropbox\(|googleapis\.com\/(drive|upload\/drive)|accounts\.google\.com|apis\.google\.com\/js|gsi\/client|drive\.google\.com/i;
  const sync = any(code, CLOUD) || any(code, /PROPFIND|new RemoteStorage|remoteStorage\.(access|connect)/);
  add(sync ? true : null, 18, "Salvataggio/condivisione dati", sync ? "cloud presente" : "solo locale: chiedi se serve Dropbox, Google Drive o WebDAV");
  if (any(code, CLOUD)) {
    const ico = has(/(^|\/)(cloud-icon|backup-icon|app-icon-iso)[^/]*\.(svg|png)$/).filter(f => !/^docs\//.test(f)).length > 0; // non le anteprime delle proposte
    add(ico || null, 18, "Icona per la registrazione presso il servizio cloud", ico ? "" : "se il proprietario la vuole: skill icona-cloud");
  }
  add(any(code, /export|esporta/i) && any(code, /import\b(?!\s*[{*\w"'])|importa|readAsText|showOpenFilePicker/i), 18, "Esporta e importa da file", "");

  // R19 Codice
  add(has(/(^|\/)(tests?|__tests__)\/|\.test\.|\.spec\./).length > 0, 19, "Test della logica", scripts.find(s => s.startsWith("test ")) || "");
  add(has(/(^|\/)(logic|core|domain|lib)\//).filter(notTool).length > 0, 19, "Logica separata dalla UI", "");
  const big = code.filter(f => text(f).split("\n").length > 800);
  add(big.length === 0, 19, "Moduli piccoli (< 800 righe)", big.slice(0, 4).map(f => `${f} (${text(f).split("\n").length})`).join(", "));

  // R20 Repo e consegna
  add(has(/privacy[-_]?check|secrets?[-_]?check/i).length > 0 || scripts.some(s => /secret|privacy/.test(s)), 20, "Controllo dati sensibili", "");
  add(!has(/(^|\/)\.env($|\.)/).filter(f => !/example|sample/.test(f)).length, 20, "Nessun file .env nel repo", "");
  const wf = has(/^\.github\/workflows\/.+\.ya?ml$/);
  add(wf.some(f => /deploy-pages|pages/.test(text(f))) || native, 20, "Deploy su GitHub Pages", wf.find(f => /deploy-pages|pages/.test(text(f))) || "");
  add(files.includes("LICENSE") || files.includes("LICENSE.md"), 20, "LICENSE", "");
  let hooks = false;
  try { hooks = !!JSON.parse(text(".claude/settings.json")).hooks?.PreToolUse; } catch {}
  add(files.includes(".githooks/pre-commit") || hooks ? true : null, 20, "Controlli automatici (hook di Claude Code o git)", files.includes(".githooks/pre-commit") || hooks ? "" : "porta tools/hooks/ e .githooks/ dal modello (skill porta-funzione)");
  // R14: ciò che non è creato per l'app va con la sua licenza
  const third = has(/^vendor\/|^assets\/.+\.(mp3|ogg|wav|m4a|ttf|otf|woff2?)$|^fonts\/(?!app-icons).+\.(ttf|otf|woff2?)$/);
  if (third.length) add(files.includes("docs/LICENZE.md"), 14, "Licenze di font, suoni e librerie di terzi (docs/LICENZE.md)", third.slice(0, 3).join(", "));
  // Documenti di lavoro per gli agenti
  add(files.includes("docs/MAPPA.md") ? true : null, null, "Mappa del codice per risparmiare token (docs/MAPPA.md)", files.includes("docs/MAPPA.md") ? "" : "tools/mappa.mjs del modello");
  add(scripts.some(s => /docs-check/.test(s)) ? true : null, null, "Percorsi dei documenti verificati (docs-check)", "");

  // R00: le scelte grafiche passano dalla pagina di proposte (archivio in docs/proposte/)
  add(has(/^docs\/proposte\/.+\.(html|json)$/).length > 0 ? true : null, 0, "Scelte grafiche con la pagina di proposte", has(/^docs\/proposte\/.+\.(html|json)$/).length ? "" : "nessuna pagina in docs/proposte/: normale se non ci sono ancora state scelte grafiche");
  // Agenti
  add(files.includes("AGENTS.md") || files.includes("CLAUDE.md"), null, "Guida per agenti (AGENTS.md o CLAUDE.md)", "");
  let plugin = false;
  try { plugin = !!JSON.parse(text(".claude/settings.json")).enabledPlugins?.["app-forge@app-forge"]; } catch {}
  add(plugin, null, "Plugin app-forge attivo", plugin ? "" : "npx github:Marketto/app-forge attiva-plugin");

  return { dir, app: path.basename(dir), stack: vitePwa || vite.length ? "Vite" : native ? "nativa" : "senza build", controlli: out };
}

/** Solo ciò che chiede lavoro: ⚠️ (manca) e ❔ (da verificare a mano), più il conteggio. */
export function problemi(r) {
  const ko = r.controlli.filter(c => c.ok === false), known = r.controlli.filter(c => c.ok === true || c.ok === false);
  return { app: r.app, stack: r.stack, ok: `${known.length - ko.length}/${known.length}`, controlli: r.controlli.filter(c => c.ok === false || c.ok === null) };
}

export function formatta(r, { tutto = false } = {}) {
  const ko = r.controlli.filter(c => c.ok === false), known = r.controlli.filter(c => c.ok === true || c.ok === false);
  const icon = c => (c.ok === true ? "✅" : c.ok === false ? "⚠️ " : c.ok === null ? "❔" : "➖");
  const righe = tutto ? r.controlli : problemi(r).controlli;
  return [`# ${r.app} (${r.stack}) — ${known.length - ko.length}/${known.length} ok${tutto ? "" : " (qui solo ⚠️ e ❔; tutto con --tutto)"}`, "",
    ...righe.map(c => `${icon(c)} ${c.regola != null ? `R${String(c.regola).padStart(2, "0")} ` : ""}${c.cosa}${c.dettaglio ? ` — ${c.dettaglio}` : ""}`),
    "", "✅ ok · ⚠️ manca · ❔ da verificare a mano · ➖ non serve. Controllo veloce sui file: conferma ogni ⚠️ leggendo il codice."].join("\n");
}

if (process.argv[1]?.endsWith("controlla-app.mjs")) {
  const args = process.argv.slice(2);
  const r = controlla(args.find(a => !a.startsWith("--")) || ".");
  const tutto = args.includes("--tutto");
  console.log(args.includes("--json") ? JSON.stringify(tutto ? r : problemi(r), null, 2) : formatta(r, { tutto }));
}
