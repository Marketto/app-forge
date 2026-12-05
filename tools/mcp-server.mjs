#!/usr/bin/env node
// Server MCP di app-forge (stdio, senza dipendenze). Lo usano il plugin e qualsiasi client MCP.
//   node tools/mcp-server.mjs        oppure   npx github:Marketto/app-forge mcp
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import readline from "node:readline";
import { spawnSync } from "node:child_process";
import { controlla } from "./controlla-app.mjs";
import { attivaPlugin } from "./attiva-plugin.mjs";
import { creaPagina, stiliApp, incorporaImmagini } from "./proposte.mjs";
import { iconaCloud } from "./icona-cloud.mjs";
import { creaSegna } from "./segna.mjs";
import { checkDocs } from "./docs-check.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const catalog = () => JSON.parse(read("catalog/apps.json"));

const TOOLS = [
  {
    name: "elenco_app",
    description: "Elenco delle app di Marketto nel catalogo: nome, url, repo, descrizione, mascotte, stack, stato.",
    inputSchema: { type: "object", properties: {} },
    run: () => JSON.stringify(catalog().apps.map(({ screenshot, iconaManuale, ...a }) => a), null, 2),
  },
  {
    name: "mascotte_usate",
    description: "Animali delle mascotte già usati. Una nuova app deve sceglierne uno diverso.",
    inputSchema: { type: "object", properties: {} },
    run: () => catalog().apps.map(a => `${a.mascotte.animale}: ${a.mascotte.nome} (${a.nome})`).join("\n"),
  },
  {
    name: "regole",
    description: "Regole comuni delle app di Marketto (PWA offline, mascotte, i18n, accessibilità, privacy, rilascio) con esempi.",
    inputSchema: { type: "object", properties: {} },
    run: () => read(".claude/skills/regole-app/SKILL.md") + "\n\n" + read("docs/CONVENZIONI.md"),
  },
  {
    name: "da_dove_copiare",
    description: "Tabella: per ogni funzione già fatta (sync cloud, OCR, tour, export Excel…) da quale app e file copiarla.",
    inputSchema: { type: "object", properties: {} },
    run: () => read("docs/APP.md"),
  },
  {
    name: "nuova_app",
    description: "Crea lo scheletro di una nuova app (PWA senza build con mascotte, lingue, tema, test, deploy, agenti) nella cartella indicata.",
    inputSchema: {
      type: "object",
      required: ["id", "nome", "colore", "dest"],
      properties: {
        id: { type: "string", description: "nome del repo: minuscole, numeri, trattini" },
        nome: { type: "string" },
        mascotte: { type: "string", description: "nome della mascotte" },
        animale: { type: "string", description: "animale non ancora usato (vedi mascotte_usate)" },
        colore: { type: "string", description: "colore principale #rrggbb" },
        categoria: { type: "string" },
        descrizione: { type: "string", description: "una riga" },
        dest: { type: "string", description: "cartella di destinazione (assoluta), vuota o inesistente; la cartella che la contiene deve esistere" },
        senza_mascotte: { type: "boolean", description: "R01: app senza mascotte (mascotte e animale allora non servono)" },
        musica: { type: "boolean", description: "R16: musica di sottofondo con interruttore" },
        background: { type: "boolean", description: "R17: elaborazioni lunghe che continuano con l'app nascosta o lo schermo spento" },
        sync: { type: "array", items: { enum: ["dropbox", "gdrive", "webdav"] }, description: "R18: salvataggio cloud facoltativo" },
        goatcounter: { type: "string", description: "R15: codice del sito GoatCounter per le statistiche anonime" },
      },
    },
    run: a => {
      if (!fs.existsSync(path.dirname(path.resolve(a.dest)))) throw new Error(`La cartella ${path.dirname(path.resolve(a.dest))} non esiste.`);
      if (!a.senza_mascotte && (!a.mascotte || !a.animale)) throw new Error("Servono mascotte e animale (oppure senza_mascotte: true).");
      const args = ["--id", a.id, "--nome", a.nome, "--colore", a.colore, "--dest", a.dest, "--prova"];
      if (a.senza_mascotte) args.push("--senza-mascotte"); else args.push("--mascotte", a.mascotte, "--animale", a.animale);
      if (a.musica) args.push("--musica");
      if (a.background) args.push("--background");
      if (a.sync?.length) args.push("--sync", a.sync.join(","));
      if (a.goatcounter) args.push("--goatcounter", a.goatcounter);
      if (a.categoria) args.push("--categoria", a.categoria);
      if (a.descrizione) args.push("--descrizione", a.descrizione);
      const r = spawnSync(process.execPath, [path.join(ROOT, "tools/nuova-app.mjs"), ...args], { encoding: "utf8", cwd: path.dirname(path.resolve(a.dest)) });
      if (r.error || r.status !== 0) throw new Error(r.error?.message || r.stderr || r.stdout || "nuova-app non riuscito");
      return r.stdout + "\nPer il catalogo: aggiungi l'app in app-forge con la skill `catalogo`.";
    },
  },
];

TOOLS.push(
  {
    name: "proposte",
    description: "R00: crea la pagina HTML delle proposte (prima/dopo, varianti, scelta in un solo gruppo per domanda, prompt di risposta automatico). Da usare per ogni alternativa grafica (palette, mascotte, icone, varianti UI). Formato della spec: skill proposte di app-forge.",
    inputSchema: { type: "object", required: ["spec", "dest"], properties: {
      spec: { type: "object", description: "spec delle proposte: {id, titolo, app, contesto, gruppi?, proposte:[{id, titolo, descrizione, prima?, dopo|varianti, gruppo?, facoltativa?}]}" },
      dest: { type: "string", description: "file HTML da scrivere (percorso assoluto)" },
      app: { type: "string", description: "cartella dell'app (facoltativa): incorpora i suoi stili e il font di icone" },
      base: { type: "string", description: "cartella da cui leggere le immagini locali di img e src (default: quella di dest)" },
    } },
    run: a => {
      for (const k of ["dest", "base"]) if (a[k] && !path.isAbsolute(a[k])) throw new Error(`${k}: serve un percorso assoluto`);
      const dest = path.resolve(a.dest);
      const noStyle = a.app && !fs.existsSync(path.join(a.app, "css/style.css"));
      const html = creaPagina(incorporaImmagini(a.spec, path.resolve(a.base || path.dirname(dest))), { appCss: noStyle ? "" : stiliApp(a.app) });
      fs.writeFileSync(dest, html);
      return `Pagina scritta in ${dest} (${Math.round(html.length / 1024)} KB).${noStyle ? ` Attenzione: ${a.app} non ha css/style.css, la pagina usa gli stili predefiniti.` : ""} Aprila o pubblicala e aspetta il prompt di risposta.`;
    },
  },
  {
    name: "controlla_app",
    description: "Controllo veloce di un'app rispetto alle regole R00–R20. Per ogni controllo ok: true (fatto), false (manca), null (da verificare a mano), \"na\" (non serve per quest'app).",
    inputSchema: { type: "object", required: ["cartella"], properties: { cartella: { type: "string", description: "percorso assoluto del repo dell'app" } } },
    run: a => JSON.stringify(controlla(a.cartella), null, 2),
  },
  {
    name: "segna",
    description: "Skill segna-punto: pagina HTML per far indicare al proprietario un punto disegnando su un'immagine (telefono o PC). Genera da sola un prompt con le zone in % da incollare.",
    inputSchema: { type: "object", required: ["immagine", "dest"], properties: {
      immagine: { type: "string", description: "percorso assoluto dell'immagine (png, jpg, webp)" },
      dest: { type: "string", description: "percorso assoluto della pagina da scrivere (.html)" },
      domanda: { type: "string", description: "cosa chiedere di indicare (facoltativo)" },
    } },
    run: a => {
      for (const k of ["immagine", "dest"]) if (!path.isAbsolute(a[k])) throw new Error(`${k}: serve un percorso assoluto`);
      const ext = path.extname(a.immagine).slice(1).toLowerCase(), mime = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" }[ext];
      if (!mime || !fs.existsSync(a.immagine)) throw new Error("immagine: serve un file png, jpg o webp esistente");
      fs.writeFileSync(a.dest, creaSegna({ img: `data:${mime};base64,${fs.readFileSync(a.immagine).toString("base64")}`, name: path.basename(a.immagine), domanda: a.domanda || "" }));
      return `Pagina scritta: ${a.dest}. Pubblicala o aprila: i segni diventano un prompt da incollare.`;
    },
  },
  {
    name: "controlla_documenti",
    description: "Percorsi scritti tra apici inversi nei documenti per gli agenti (AGENTS.md, CLAUDE.md, docs/) che non esistono più.",
    inputSchema: { type: "object", required: ["cartella"], properties: { cartella: { type: "string", description: "percorso assoluto del repo" } } },
    run: a => { const b = checkDocs(a.cartella); return b.length ? b.join("\n") : "Documenti OK"; },
  },
  {
    name: "icona_cloud",
    description: "R18, skill icona-cloud: icona per registrare l'app presso un servizio cloud (Dropbox 64 e 256 px, Google 120 px). Solo se l'app ha la condivisione cloud e il proprietario la chiede. Prima varianti=true (colori proposti dai colori dell'app e della mascotte) → pagina «proposte» (R00) → poi scatola e sfondo scelti.",
    inputSchema: { type: "object", required: ["simbolo", "dest"], properties: {
      app: { type: "string", description: "percorso assoluto dell'app: mascotte e colori letti da soli (app fatte dal modello)" },
      mascotte: { type: "string", description: "percorso assoluto dell'SVG della mascotte (app non fatte dal modello)" },
      colori: { type: "string", description: "colori dell'app, es. \"#c2416b,#3d6fb6\" (app non fatte dal modello)" },
      simbolo: { type: "string", description: "nome di un'icona del font di app-forge o percorso assoluto di un .svg che ricorda l'app" },
      pieno: { type: "boolean", description: "simbolo pieno (loghi) invece che a tratto" },
      varianti: { type: "boolean", description: "scrive le anteprime A, B, C in dest per la pagina di proposte" },
      scatola: { type: "string", description: "colore della scatola scelto #rrggbb (senza varianti)" },
      sfondo: { type: "string", description: "colore dello sfondo scelto #rrggbb (senza varianti)" },
      dest: { type: "string", description: "cartella di uscita, percorso assoluto (anteprime: <app>/docs/proposte/<data>-icona; scelta: <app>/branding)" },
    } },
    run: a => {
      for (const k of ["app", "dest", "mascotte", "simbolo"]) if (a[k] && (k !== "simbolo" || /[\\/.]/.test(a[k])) && !path.isAbsolute(a[k])) throw new Error(`${k}: serve un percorso assoluto`);
      return iconaCloud(a);
    },
  },
  {
    name: "attiva_plugin",
    description: "Attiva il plugin app-forge di Claude Code in un repo esistente (.claude/settings.json), senza toccare le altre impostazioni.",
    inputSchema: { type: "object", required: ["cartella"], properties: { cartella: { type: "string", description: "percorso assoluto del repo" } } },
    run: a => attivaPlugin(a.cartella),
  },
);

const PROMPTS = [
  {
    name: "crea_app",
    description: "Avvia la creazione di una nuova app con le regole di app-forge.",
    arguments: [{ name: "idea", description: "cosa deve fare l'app", required: true }],
    text: ({ idea }) => `Voglio una nuova app: ${idea}
Usa gli strumenti di app-forge: leggi «regole», «da_dove_copiare» e «mascotte_usate».
Proponimi un piano breve (cosa fa, dati, schermate, stack) e chiedimi a scelta se voglio una mascotte.
Le 3 mascotte (animali non usati) e ogni alternativa grafica mettile in una pagina con lo strumento «proposte» (R00) e aspetta il prompt di risposta.
Poi crea lo scheletro con «nuova_app».`,
  },
  {
    name: "migliora_app",
    description: "Propone e applica miglioramenti a un'app esistente secondo le regole di app-forge.",
    arguments: [{ name: "cartella", description: "percorso del repo dell'app", required: true }],
    text: ({ cartella }) => `Migliora l'app in ${cartella} con app-forge.
1. Leggi CLAUDE.md/AGENTS.md dell'app: le sue regole vincono su quelle comuni.
2. Usa «controlla_app» e «regole»; conferma ogni punto nel codice.
3. Proponimi al massimo 7 miglioramenti in ordine di importanza (privacy, offline, accessibilità, lingue, test, stile, tour), con lavoro stimato e da dove copiarli («da_dove_copiare»).
4. Le alternative grafiche (palette, mascotte, icone, varianti) solo con lo strumento «proposte» (R00).
5. Aspetta la mia scelta, poi un miglioramento alla volta, con test e un commit ciascuno.`,
  },
];

const SUPPORTED = ["2025-06-18", "2025-03-26", "2024-11-05"];
const send = msg => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...msg }) + "\n");

async function handle(req) {
  const { id, method, params = {} } = req;
  switch (method) {
    case "initialize":
      return { protocolVersion: SUPPORTED.includes(params.protocolVersion) ? params.protocolVersion : SUPPORTED[0], capabilities: { tools: {}, prompts: {} },
        serverInfo: { name: "app-forge", version: JSON.parse(read(".claude-plugin/plugin.json")).version } };
    case "ping": return {};
    case "tools/list": return { tools: TOOLS.map(({ run, ...t }) => t) };
    case "tools/call": {
      const tool = TOOLS.find(t => t.name === params.name);
      if (!tool) throw Object.assign(new Error(`Strumento sconosciuto: ${params.name}`), { code: -32602 });
      try { return { content: [{ type: "text", text: await tool.run(params.arguments || {}) }] }; }
      catch (e) { return { content: [{ type: "text", text: String(e.message || e) }], isError: true }; }
    }
    case "prompts/list": return { prompts: PROMPTS.map(({ text, ...p }) => p) };
    case "prompts/get": {
      const p = PROMPTS.find(x => x.name === params.name);
      if (!p) throw Object.assign(new Error(`Prompt sconosciuto: ${params.name}`), { code: -32602 });
      return { messages: [{ role: "user", content: { type: "text", text: p.text(params.arguments || {}) } }] };
    }
    default: throw Object.assign(new Error(`Metodo non gestito: ${method}`), { code: -32601 });
  }
}

readline.createInterface({ input: process.stdin }).on("line", async line => {
  if (!line.trim()) return;
  let req;
  try { req = JSON.parse(line); } catch { return send({ id: null, error: { code: -32700, message: "JSON non valido" } }); }
  if (Array.isArray(req)) return send({ id: null, error: { code: -32600, message: "Richieste in blocco non supportate" } });
  if (req.id === undefined) return; // notifiche (es. notifications/initialized)
  try { send({ id: req.id, result: await handle(req) }); }
  catch (e) { send({ id: req.id, error: { code: e.code || -32603, message: e.message } }); }
});
