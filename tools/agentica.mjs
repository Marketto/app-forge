// Soluzione agentica di un progetto: quanto costa in token e cosa si può migliorare (skill agentica).
// Misura ciò che entra in OGNI sessione (CLAUDE.md con i suoi @import, descrizioni di skill e agenti, anche del plugin
// app-forge se attivo) e controlla router, skill, agenti, percorsi, doppioni, mappa del codice, output dei test.
//   node tools/agentica.mjs misura|controlla --app <cartella> [--json]
// Token stimati (≈ 3,5 caratteri per token, italiano e codice): servono a confrontare prima/dopo, non come conto esatto.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkDocs } from "./docs-check.mjs";
import { execFileSync } from "node:child_process";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const tok = t => Math.round((t || "").length / 3.5);
export const SOGLIE = { sempre: 2500, sempreMax: 4000, descrizione: 350, corpo: 10000, sorgente: 60000 };
const BUILTIN = new Set(["Explore", "Plan", "general-purpose", "claude", "statusline-setup"]);
const SKIP = /(^|\/)(node_modules|vendor|dist|build|\.git|coverage|_site|target|\.gradle|Pods|docs|shots)(\/|$)/;

const leggi = f => { try { return fs.readFileSync(f, "utf8"); } catch { return null; } };

/** Frontmatter YAML semplice (chiave: valore su una riga, anche tra virgolette). */
export function frontmatter(md) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(md || "");
  const out = {};
  if (m) for (const l of m[1].split(/\r?\n/)) {
    const k = /^([\w-]+):\s*(.*)$/.exec(l);
    if (k) out[k[1]] = k[2].replace(/^["']|["']$/g, "").trim();
  }
  return { meta: out, corpo: m ? md.slice(m[0].length) : md || "" };
}

/** CLAUDE.md con gli @import (ricorsivi, una volta sola), come lo carica Claude Code. */
export function sempreCaricati(dir) {
  const visti = new Set(), voci = [];
  const carica = rel => {
    const f = path.resolve(dir, rel);
    if (visti.has(f)) return;
    const t = leggi(f);
    if (t == null) return;
    visti.add(f);
    voci.push({ file: path.relative(dir, f), testo: t });
    for (const [, p] of t.matchAll(/^@([^\s]+)\s*$/gm)) carica(path.join(path.dirname(path.relative(dir, f)), p));
  };
  carica("CLAUDE.md");
  return voci;
}

function cartella(dir, sub) {
  const d = path.join(dir, sub);
  return fs.existsSync(d) ? fs.readdirSync(d) : [];
}

/** Skill e agenti di una radice (.claude/skills/<nome>/SKILL.md, .claude/agents/<nome>.md). */
export function skillEAgenti(root) {
  const skill = cartella(root, ".claude/skills").map(n => {
    const t = leggi(path.join(root, ".claude/skills", n, "SKILL.md"));
    if (t == null) return null;
    const { meta, corpo } = frontmatter(t);
    const extra = cartella(root, `.claude/skills/${n}`).filter(f => f !== "SKILL.md");
    return { nome: meta.name || n, cartella: n, descrizione: meta.description || "", corpo: corpo.length, extra };
  }).filter(Boolean);
  const agenti = cartella(root, ".claude/agents").filter(f => f.endsWith(".md")).map(f => {
    const { meta, corpo } = frontmatter(leggi(path.join(root, ".claude/agents", f)));
    return { nome: meta.name || f.replace(/\.md$/, ""), descrizione: meta.description || "", model: meta.model || "", effort: meta.effort || "", tools: meta.tools || "", corpo: corpo.length };
  });
  return { skill, agenti };
}

/** Il plugin app-forge è attivo nel progetto? (allora le sue skill e i suoi agenti entrano in ogni sessione) */
export function pluginAttivo(dir) {
  try { return !!JSON.parse(leggi(path.join(dir, ".claude/settings.json")) || "{}").enabledPlugins?.["app-forge@app-forge"]; } catch { return false; }
}

/** Quanto entra in ogni sessione, in token stimati, voce per voce. */
export function misura(dir) {
  dir = path.resolve(dir);
  const sempre = sempreCaricati(dir).map(v => ({ file: v.file, token: tok(v.testo) }));
  const locali = skillEAgenti(dir);
  const plugin = pluginAttivo(dir) && path.resolve(dir) !== ROOT ? skillEAgenti(ROOT) : { skill: [], agenti: [] };
  const elenco = (xs, pref = "") => xs.map(x => ({ nome: pref + x.nome, token: tok(`- ${x.nome}: ${x.descrizione}`) }));
  const voci = [
    ...sempre,
    { file: ".claude/skills (descrizioni)", token: elenco(locali.skill).reduce((a, b) => a + b.token, 0) },
    { file: ".claude/agents (descrizioni)", token: elenco(locali.agenti).reduce((a, b) => a + b.token, 0) },
  ];
  if (plugin.skill.length) voci.push(
    { file: "plugin app-forge, skill (descrizioni)", token: elenco(plugin.skill, "app-forge:").reduce((a, b) => a + b.token, 0) },
    { file: "plugin app-forge, agenti (descrizioni)", token: elenco(plugin.agenti, "app-forge:").reduce((a, b) => a + b.token, 0) });
  return { totale: voci.reduce((a, b) => a + b.token, 0), voci, skill: locali.skill, agenti: locali.agenti, plugin };
}

/** File sorgente grandi (da leggere a pezzi, con una mappa). */
function sorgentiGrandi(dir, limite = SOGLIE.sorgente) {
  const out = [];
  const giro = rel => {
    for (const e of cartella(dir, rel)) {
      const r = rel ? `${rel}/${e}` : e;
      if (SKIP.test(r) || e.startsWith(".")) continue;
      const f = path.join(dir, r), s = fs.statSync(f);
      if (s.isDirectory()) giro(r);
      else if (/\.(m?js|ts|tsx|jsx|py|rs|kt|swift|html|css)$/.test(e) && s.size > limite && !/\.min\./.test(e)) out.push({ file: r, kb: Math.round(s.size / 1024) });
    }
  };
  giro("");
  return out.sort((a, b) => b.kb - a.kb);
}

/** Righe lunghe ripetute in più documenti per gli agenti (una sola fonte, poi un rimando). */
export function doppioni(testi, min = 70) {
  const dove = new Map();
  for (const [file, t] of Object.entries(testi)) for (let l of t.split("\n")) {
    l = l.trim().replace(/^[-*>|#\s\d.]+/, "");
    if (l.length < min || /^[|:\-\s]+$/.test(l)) continue;
    if (!dove.has(l)) dove.set(l, new Set());
    dove.get(l).add(file);
  }
  return [...dove].filter(([, f]) => f.size > 1).map(([riga, f]) => ({ riga, file: [...f] }));
}

/** Nomi di skill e agenti nelle colonne «Skill»/«Agente» del router (anche come percorso .claude/skills/<nome>/SKILL.md). */
export function nomiRouter(md) {
  const righe = md.split("\n").filter(l => /^\s*\|/.test(l));
  const testa = righe.findIndex(l => /skill|agent/i.test(l));
  if (testa < 0) return null;
  const celle = l => l.trim().replace(/^\||\|$/g, "").split("|");
  const col = celle(righe[testa]).map((c, i) => /skill|agent/i.test(c) ? i : -1).filter(i => i >= 0);
  const nomi = new Set();
  for (const l of righe.slice(testa + 1)) for (const i of col) {
    const c = celle(l)[i] || "";
    for (const [, n] of c.matchAll(/\.claude\/(?:skills|agents)\/([\w-]+)/g)) nomi.add(n);
    for (const [, n] of c.matchAll(/`([\w:-]+)`/g)) nomi.add(n.replace(/^app-forge:/, ""));
  }
  return [...nomi];
}

/** Controlli: [{livello:"⚠️"|"❔", cosa, correzione}]. ⚠️ = spreca token o porta l'agente fuori strada; ❔ = da valutare. */
export function controlla(dir) {
  dir = path.resolve(dir);
  const out = [], add = (livello, cosa, correzione) => out.push({ livello, cosa, correzione });
  const m = misura(dir), sempre = sempreCaricati(dir);
  const testoSempre = sempre.map(v => v.testo).join("\n");
  const agentsMd = leggi(path.join(dir, "AGENTS.md"));

  if (!sempre.length && !agentsMd) { add("⚠️", "nessuna guida per agenti (CLAUDE.md o AGENTS.md)", "crea AGENTS.md (regole, router, mappa, comandi) e CLAUDE.md con @AGENTS.md (skill agentica)"); return out; }
  if (!sempre.length) add("⚠️", "AGENTS.md c'è ma Claude Code non lo carica", "crea CLAUDE.md con la riga @AGENTS.md");
  if (!agentsMd) add("❔", "solo CLAUDE.md: Codex, Cursor, Copilot e Gemini non trovano le istruzioni", "sposta le regole comuni in AGENTS.md e lascia in CLAUDE.md @AGENTS.md più le note solo per Claude Code");

  const big = [...m.voci].sort((a, b) => b.token - a.token)[0];
  if (m.totale > SOGLIE.sempreMax) add("⚠️", `in ogni sessione entrano ≈${m.totale} token (soglia ${SOGLIE.sempreMax}); la voce più grande: ${big.file} ≈${big.token}`, "porta i dettagli nelle skill o in docs/ (letti solo quando servono) e lascia nella guida regole, router, mappa e comandi");
  else if (m.totale > SOGLIE.sempre) add("❔", `in ogni sessione entrano ≈${m.totale} token (consigliati ≤ ${SOGLIE.sempre}); la voce più grande: ${big.file} ≈${big.token}`, "valuta cosa spostare nelle skill o in docs/");

  const router = nomiRouter(testoSempre || agentsMd || "");
  const noti = new Set([...m.skill.map(s => s.nome), ...m.skill.map(s => s.cartella), ...m.agenti.map(a => a.nome),
    ...m.plugin.skill.map(s => s.nome), ...m.plugin.agenti.map(a => a.nome), ...BUILTIN]);
  if (router == null) add("⚠️", "manca il router (tabella richiesta → skill/agente)", "aggiungi in AGENTS.md la tabella «Se la richiesta parla di… | Skill | Agente | Modello · effort»: l'agente sceglie senza leggere tutte le skill");
  else {
    for (const n of router) if (!noti.has(n) && /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(n)) add("⚠️", `il router cita «${n}», che non esiste tra skill e agenti`, "correggi il nome o crea la skill/l'agente");
    const citati = new Set(router);
    const orfani = [...m.skill.map(s => s.nome), ...m.agenti.map(a => a.nome)].filter(n => !citati.has(n) && !testoSempre.includes(n));
    if (orfani.length) add("❔", `skill o agenti non citati dal router: ${orfani.join(", ")}`, "aggiungili a una riga del router o toglili se non servono");
  }

  const nomiPlugin = new Set(m.plugin.skill.map(s => s.nome));
  const doppie = m.skill.filter(s => nomiPlugin.has(s.nome));
  if (doppie.length) add("⚠️", `${doppie.length} skill sono anche nel plugin app-forge attivo (${doppie.map(s => s.nome).join(", ")}): le descrizioni entrano due volte, ≈${doppie.reduce((a, s) => a + tok(s.descrizione), 0)} token a sessione, e l'agente può seguire la copia vecchia`, "tieni la copia locale solo se l'app la cambia; altrimenti usa quella del plugin (gli altri agenti la leggono dal link nel router)");
  for (const s of m.skill) {
    if (!s.descrizione) add("⚠️", `skill «${s.cartella}» senza description`, "aggiungi nel frontmatter description: cosa fa e quando usarla, in una frase");
    else {
      if (s.descrizione.length > SOGLIE.descrizione) add("❔", `skill «${s.nome}»: description di ${s.descrizione.length} caratteri (entra in ogni sessione)`, `accorciala sotto ${SOGLIE.descrizione}: cosa fa + quando usarla; i dettagli nel corpo`);
    }
    if (s.corpo > SOGLIE.corpo && !s.extra.length) add("❔", `skill «${s.nome}»: ${Math.round(s.corpo / 1000)} KB di istruzioni lette tutte insieme`, "sposta tabelle ed esempi in file accanto (letti solo se servono) e lascia i passi");
  }
  for (const a of m.agenti) {
    if (!a.descrizione) add("⚠️", `agente «${a.nome}» senza description`, "aggiungi cosa fa e quando delegargli il lavoro");
    if (/opus/.test(a.model) && /collaud|tester|qa-|rilascio|release|runner/i.test(a.nome)) add("❔", `agente «${a.nome}» su opus per un lavoro ripetitivo`, "prova haiku o sonnet e misura (decisione 0004)");
  }

  const senzaQuando = m.skill.filter(s => s.descrizione && !/\b(usa|usala|usalo|use|quando|when|per «|prima di|dopo|before|after)/i.test(s.descrizione));
  if (senzaQuando.length) add("❔", `skill la cui description non dice quando usarle: ${senzaQuando.map(s => s.nome).join(", ")}`, "aggiungi «Usala per…» con le frasi tipiche della richiesta: è ciò che fa scegliere la skill giusta");
  const senzaModello = m.agenti.filter(a => !a.model);
  if (senzaModello.length) add("❔", `agenti senza model: ${senzaModello.map(a => a.nome).join(", ")}`, "scegli il modello adatto: haiku per controlli e comandi fissi, sonnet per scrivere, opus per architettura e verifiche severe");

  const docs = checkDocs(dir);
  for (const b of docs.slice(0, 8)) add("⚠️", `documenti: ${b}`, "correggi il percorso o il comando (l'agente lo cercherebbe a vuoto)");
  if (docs.length > 8) add("⚠️", `documenti: altri ${docs.length - 8} percorsi o comandi sbagliati`, "node tools/docs-check.mjs (app-forge) per l'elenco");

  const testi = Object.fromEntries(sempre.map(v => [v.file, v.testo]));
  for (const s of m.skill) testi[`skill ${s.nome}`] = leggi(path.join(dir, ".claude/skills", s.cartella, "SKILL.md"));
  const dop = doppioni(testi).filter(d => d.file.some(f => sempre.some(v => v.file === f)));
  if (dop.length) add("❔", `${dop.length} righe ripetute tra la guida e altre parti (es. «${dop[0].riga.slice(0, 70)}…» in ${dop[0].file.join(", ")})`, "tieni il testo in un posto solo e negli altri un rimando");

  const grandi = sorgentiGrandi(dir);
  const mappa = /mappa|map\b|repo-map|architettura|architecture|struttura|structure/i.test(testoSempre + (agentsMd || "")) || ["docs/MAPPA.md", "docs/STRUTTURA.md", "docs/repo-map.md"].some(f => fs.existsSync(path.join(dir, f)));
  if (grandi.length && !mappa) add("⚠️", `file grandi senza mappa: ${grandi.slice(0, 3).map(g => `${g.file} (${g.kb} KB)`).join(", ")}`, "aggiungi una mappa file → funzioni (docs/MAPPA.md, generata se si può) e la regola «grep -n, poi leggi solo le righe utili»");
  else if (grandi.length && !/grep|offset|righe utili|solo (quella|le righe)/i.test(testoSempre + (agentsMd || ""))) add("❔", `file grandi (${grandi[0].file}, ${grandi[0].kb} KB): la guida non dice di leggerli a pezzi`, "aggiungi «cerca con grep -n e leggi solo la sezione che serve»");

  const pkg = (() => { try { return JSON.parse(leggi(path.join(dir, "package.json")) || "null"); } catch { return null; } })();
  const test = pkg?.scripts?.test || "";
  if (/node --test(?![^&]*--test-reporter=(?!spec))/.test(test)) add("❔", "npm test con l'output completo di node --test (una riga per test)", "usa tools/test-reporter.mjs di app-forge: una riga se tutto passa, solo gli errori se no");

  // Pulizia: chi crea file temporanei (report, schermate, prove, copie in /tmp) li cancella a fine attività.
  const PULIZIA = /cancell|rimuov|elimin|delet|clean|pulisc|pulizia|rmSync|rm -rf|unlink/i;
  const CREA = /\/tmp\/|mkdtemp|tmpdir|file temporane|cartell[ae] temporane|temporary (file|dir|folder)|screenshot|--shots|shots\/|--out |report\.(md|html|json|txt)|rapporto\.(md|html|json|txt)/i;
  const testoTutto = testoSempre + (agentsMd || "");
  if (!/(temporane|temporary|\/tmp|report|rapport)[^\n]{0,120}(cancell|rimuov|elimin|delet|clean|pulisc)|(cancell|rimuov|elimin|delet|clean|pulisc)[^\n]{0,120}(temporane|temporary|\/tmp|report|rapport)/i.test(testoTutto))
    add("❔", "la guida non dice chi cancella i file temporanei (report, schermate, prove)", "aggiungi la regola: chi crea file temporanei li cancella a fine attività, quando non servono più (tranne archivi voluti, es. docs/proposte/)");
  const sporchi = [];
  for (const s of m.skill) { const t = leggi(path.join(dir, ".claude/skills", s.cartella, "SKILL.md")) || ""; if (CREA.test(t) && !PULIZIA.test(t)) sporchi.push(`skill ${s.nome}`); }
  for (const a of m.agenti) { const t = leggi(path.join(dir, ".claude/agents", `${a.nome}.md`)) || ""; if (CREA.test(t) && !PULIZIA.test(t)) sporchi.push(`agente ${a.nome}`); }
  for (const c of cartella(dir, ".claude/commands")) { const t = leggi(path.join(dir, ".claude/commands", c)) || ""; if (CREA.test(t) && !PULIZIA.test(t)) sporchi.push(`comando ${c.replace(/\.md$/, "")}`); }
  if (sporchi.length) add("❔", `creano report, schermate o file temporanei senza dire di cancellarli: ${sporchi.join(", ")}`, "aggiungi a fine passi «Pulizia: cancella ciò che hai creato e non serve più»");
  const testFiles = cartella(dir, "tests").filter(f => /\.m?[jt]s$/.test(f));
  // Un test è a posto se cancella in after/afterAll/afterEach/finally, o se ha almeno tante cancellazioni quante creazioni.
  const perdono = testFiles.filter(f => {
    const t = leggi(path.join(dir, "tests", f)) || "";
    if (/(after(All|Each)?|finally)\b[\s\S]{0,300}?(rmSync|\brm\(|_rm\(|rimraf|rmdirSync)/.test(t)) return false;
    return (t.match(/mkdtemp\w*\(/g) || []).length > (t.match(/rmSync\(|\brm\(|rimraf\(|rmdirSync\(/g) || []).length;
  });
  if (perdono.length) add("❔", `test che creano cartelle temporanee senza cancellarle: ${perdono.join(", ")}`, "fs.rmSync(dir, { recursive: true, force: true }) alla fine del test (o in test.after)");
  try {
    const nuovi = execFileSync("git", ["-C", dir, "status", "--porcelain", "--untracked-files=all"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
      .split("\n").filter(l => l.startsWith("??")).map(l => l.slice(3)).filter(f => /(^|\/)(report|rapporto|tmp|temp|shots|foglio|prova)[\w.-]*|\.log$/i.test(f));
    if (nuovi.length) add("⚠️", `file di lavoro rimasti nel repo, non tracciati: ${nuovi.slice(0, 5).join(", ")}${nuovi.length > 5 ? "…" : ""}`, "cancellali se non servono più (o mettili in .gitignore se sono uscite volute)");
  } catch { /* non è un repo git */ }

  // R22 nella guida delle app con interfaccia web: chi scrive codice nuovo non deve usare alert/confirm/prompt.
  const web = ["index.html", "app/index.html", "public/index.html", "src/index.html"].some(f => fs.existsSync(path.join(dir, f)));
  if (web && !/alert|confirm\(|finestr|R22|native dialog|browser dialog/i.test(testoTutto))
    add("❔", "la guida non dice di usare solo le finestre dell'app (niente alert/confirm/prompt del browser, R22)", "aggiungi la regola nella guida con il nome del componente dell'app da usare per avvisi, conferme e domande");

  let settings = {};
  try { settings = JSON.parse(leggi(path.join(dir, ".claude/settings.json")) || "{}"); } catch { /* niente */ }
  const deny = (settings.permissions?.deny || []).join(" ");
  for (const d of ["vendor", "dist", "node_modules"]) if (fs.existsSync(path.join(dir, d)) && fs.statSync(path.join(dir, d)).isDirectory() && !deny.includes(`Read(${d}`) && !deny.includes(`Read(./${d}`) && (d !== "dist" && d !== "node_modules" || cartella(dir, d).length))
    if (d === "vendor") add("❔", `cartella ${d}/ leggibile dagli agenti`, `aggiungi "Read(${d}/**)" a permissions.deny in .claude/settings.json (librerie copiate: non vanno lette)`);
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [cmd, ...a] = process.argv.slice(2);
  const opt = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
  const dir = opt("--app") || ".";
  if (cmd === "misura") {
    const m = misura(dir);
    if (a.includes("--json")) console.log(JSON.stringify({ totale: m.totale, voci: m.voci }));
    else {
      for (const v of m.voci.filter(v => v.token)) console.log(`${String(v.token).padStart(6)}  ${v.file}`);
      console.log(`${String(m.totale).padStart(6)}  token stimati in ogni sessione (consigliati ≤ ${SOGLIE.sempre})`);
    }
  } else if (cmd === "controlla") {
    const r = controlla(dir);
    if (a.includes("--json")) console.log(JSON.stringify(r));
    else {
      for (const x of r) console.log(`${x.livello} ${x.cosa}\n   → ${x.correzione}`);
      console.log(r.length ? `Agentica: ${r.filter(x => x.livello === "⚠️").length} da correggere, ${r.filter(x => x.livello === "❔").length} da valutare` : "Agentica OK");
    }
    process.exit(r.some(x => x.livello === "⚠️") ? 1 : 0);
  } else {
    console.log("uso: node tools/agentica.mjs misura|controlla --app <cartella> [--json]");
    process.exit(2);
  }
}
