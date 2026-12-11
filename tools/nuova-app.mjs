// Crea una nuova app dal modello template/pwa-statica e, se c'è il profilo del proprietario, la aggiunge al suo catalogo.
// npm run nuova-app -- --id volpe-note --nome "Volpe Note" --mascotte Kitsu --animale volpe \
//   --colore "#ffd6a5" --categoria Casa --descrizione "Note veloci offline." [--dest ../volpe-note] [--prova]
// --prova: crea i file ma non tocca il catalogo del profilo (automatico fuori dal repo app-forge o senza profilo).
// --autore <utente GitHub>: autore di repo, licenza, testi legali e commit (di base quello del profilo, poi git config user.name).
// Scelte (R01, R16, R17, R18, R15): --senza-mascotte  --musica  --background  --sync dropbox,gdrive,webdav  --goatcounter <codice>
// Facoltative, da chiedere: --firma noreply|noreply-assisted|noreply-coautore (regola sulle firme dei commit, R20)
//                           --sostegno https://… (link «Sostieni il progetto»)  --pubblicita (voce in TODO: skill pubblicita)
//                           --licenza mit|polyform-nc (mit = uso libero; polyform-nc = gratis solo non commerciale)
import fs from "node:fs";
import { LICENZE, polyformNC } from "./licenze.mjs";
import { profilo, haProfilo, fileProfilo } from "./profilo.mjs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const opt = {};
for (let i = 0; i < argv.length; i++) {
  if (!argv[i].startsWith("--")) continue;
  const k = argv[i].slice(2);
  opt[k] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
}

const noMascot = !!opt["senza-mascotte"];
if (noMascot) { opt.mascotte ||= opt.nome; opt.animale ||= "—"; }
for (const k of ["autore", "sync", "goatcounter", "firma", "sostegno", "licenza", "nome", "mascotte", "animale", "colore", "descrizione", "categoria", "dest", "id"]) {
  if (opt[k] === true) { console.error(`--${k}: manca il valore`); process.exit(1); }
}
// I testi finiscono in JSON, HTML e nelle frasi di t() (dove «|» separa le varianti): niente caratteri che li rompono.
for (const k of ["nome", "mascotte", "animale", "descrizione", "categoria"]) {
  if (opt[k] && /["\\<>|`]/.test(opt[k])) { console.error(`--${k}: non usare " \\ < > | \``); process.exit(1); }
}
const need = ["id", "nome", "mascotte", "animale", "colore"];
const missing = need.filter(k => !opt[k]);
if (missing.length) { console.error(`Mancano: ${missing.map(k => "--" + k).join(", ")}`); process.exit(1); }
if (!/^[a-z0-9][a-z0-9-]*$/.test(opt.id)) { console.error("--id: solo minuscole, numeri e trattini"); process.exit(1); }
if (!/^#[0-9a-f]{6}$/i.test(opt.colore)) { console.error("--colore: formato #rrggbb"); process.exit(1); }

const catPath = fileProfilo("apps.json");
const cat = profilo();
const gitUtente = () => { try { return execFileSync("git", ["config", "user.name"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; } };
const autore = String(opt.autore || cat.autore || gitUtente()).trim();
if (!/^[A-Za-z0-9-]+$/.test(autore)) { console.error("--autore: il tuo nome utente GitHub (serve per repo, licenza, testi legali e commit)"); process.exit(1); }
const norm = s => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim();
const used = !noMascot && cat.apps.find(a => a.mascotte && norm(a.mascotte.animale) === norm(opt.animale));
if (used) { console.error(`L'animale «${opt.animale}» è già usato da ${used.nome}. Scegline un altro.`); process.exit(1); }
if (cat.apps.some(a => a.id.toLowerCase() === opt.id.toLowerCase())) { console.error(`Esiste già un'app con id «${opt.id}».`); process.exit(1); }

const rel = path.relative(ROOT, path.resolve(process.cwd()));
const inForge = !rel.startsWith("..") && !path.isAbsolute(rel) && fs.existsSync(path.join(ROOT, ".git"));
if ((!inForge && !opt.catalogo) || !haProfilo()) opt.prova = true; // copia del plugin o di npx, o nessun profilo: niente catalogo
// Scelte fatte con il proprietario (controllate prima di creare qualsiasi file)
const sync = typeof opt.sync === "string" ? opt.sync.split(",").map(x => x.trim()).filter(Boolean) : [];
const bad = sync.filter(x => !["dropbox", "gdrive", "webdav"].includes(x));
if (bad.length) { console.error(`--sync: valori ammessi dropbox, gdrive, webdav (non ${bad.join(", ")})`); process.exit(1); }
const FIRME = { noreply: "nessuna", "noreply-assisted": "assisted-by", "noreply-coautore": "co-autore" };
if (opt.licenza !== undefined && !LICENZE[opt.licenza]) { console.error(`--licenza: ${Object.keys(LICENZE).join(", ")}`); process.exit(1); }
if (opt.firma !== undefined && !FIRME[opt.firma]) { console.error(`--firma: ${Object.keys(FIRME).join(", ")}`); process.exit(1); }
if (opt.sostegno !== undefined && !/^https:\/\/\S+$/.test(String(opt.sostegno))) { console.error("--sostegno: un indirizzo https://…"); process.exit(1); }
if (opt.goatcounter !== undefined && !/^[a-z0-9-]+$/.test(String(opt.goatcounter))) { console.error("--goatcounter: solo minuscole, numeri e trattini (il codice del sito GoatCounter)"); process.exit(1); }
const dest = path.resolve(opt.dest || (inForge ? path.join(ROOT, "..", opt.id) : opt.id));
if (fs.existsSync(dest) && fs.readdirSync(dest).filter(f => f !== ".git").length) { console.error(`${dest} non è vuota.`); process.exit(1); }

const desc = opt.descrizione || `${opt.nome}, con ${opt.mascotte}.`;
const vars = {
  __ID__: opt.id, __NOME__: opt.nome, __MASCOTTE__: opt.mascotte, __ANIMALE__: opt.animale,
  __COLORE__: opt.colore, __DESCRIZIONE__: desc, __ANNO__: String(new Date().getFullYear()), __REPO__: `${autore}/${opt.id}`, __AUTORE__: autore, __LICENZA__: opt.licenza === "polyform-nc" ? "PolyForm Noncommercial 1.0.0" : "MIT",
};
const fill = s => s.replace(/__(ID|NOME|MASCOTTE|ANIMALE|COLORE|DESCRIZIONE|ANNO|REPO|LICENZA|AUTORE)__/g, m => vars[m]);

function copy(src, dst) {
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) { fs.mkdirSync(d, { recursive: true }); copy(s, d); }
    else if (/\.(png|jpe?g|webp|woff2?|ico)$/i.test(e.name)) fs.copyFileSync(s, d);
    else fs.writeFileSync(d, fill(fs.readFileSync(s, "utf8")), { mode: fs.statSync(s).mode }); // i hook git restano eseguibili
  }
}
fs.mkdirSync(dest, { recursive: true });
// npm scarta i .gitignore quando impacchetta (npx github:…): nel modello si chiama «gitignore» e qui diventa .gitignore.
copy(path.join(ROOT, "template/pwa-statica"), dest);
if (fs.existsSync(path.join(dest, "gitignore"))) fs.renameSync(path.join(dest, "gitignore"), path.join(dest, ".gitignore"));

// Scelte → js/config.js
fs.writeFileSync(path.join(dest, "js/config.js"), `// Scelte fatte alla creazione dell'app (tools/nuova-app.mjs). Cambiale qui, non sparse nel codice.
export const CONFIG = ${JSON.stringify({ id: opt.id, mascot: !noMascot, music: !!opt.musica, background: !!opt.background, goatcounter: typeof opt.goatcounter === "string" ? opt.goatcounter : "", sync, repo: vars.__REPO__, support: opt.sostegno ? { type: "donazione", url: opt.sostegno } : null, ads: null }, null, 2)};
`);
if (sync.length) fs.appendFileSync(path.join(dest, "docs/TODO.md"), `- [ ] Salvataggio cloud (${sync.join(", ")}): porta una sync già fatta (\`js/sync/\`, vedi il profilo) con la skill porta-funzione e citala nella privacy (R18, R14).${sync.some(s => s !== "webdav") ? " Chiedi al proprietario se vuole l'icona per registrare l'app presso il servizio (skill icona-cloud): si fa solo se la vuole." : ""}\n`);
if (noMascot) fs.rmSync(path.join(dest, "tests/mascot.test.mjs"), { force: true }); // il simbolo dell'app non ha stati né occhi
if (opt.pubblicita) fs.appendFileSync(path.join(dest, "docs/TODO.md"), "- [ ] Pubblicità Google AdSense, dopo la prima versione funzionante: skill pubblicita (punti con mockup nella pagina di proposte, poi `annunci applica`).\n");
if (noMascot) fs.appendFileSync(path.join(dest, "docs/TODO.md"), "- [ ] Senza mascotte: disegna in `js/mascot.js` il simbolo dell'app (usato per le icone) e togli i passi del wizard sulla mascotte.\n");

// Agenti e skill comuni (non quelli che servono solo ad app-forge).
const claudeSrc = path.join(ROOT, ".claude");
for (const sub of ["agents", "skills"]) fs.mkdirSync(path.join(dest, ".claude", sub), { recursive: true });
// Copie locali (servono anche agli agenti diversi da Claude): i rimandi ad app-forge diventano comandi npx e link.
const local = t => t
  .replace(/node \$\{CLAUDE_PLUGIN_ROOT\}\/tools\/controlla-app\.mjs \.?/g, "npx -y github:Marketto/app-forge controlla")
  .replace(/node \$\{CLAUDE_PLUGIN_ROOT\}\/tools\/proposte\.mjs/g, "npx -y github:Marketto/app-forge proposte")
  .replace(/^> \*\*Percorsi\*\*.*$/gm, "> Fa parte delle regole comuni di [app-forge](https://github.com/Marketto/app-forge): `docs/CONVENZIONI.md` e il profilo (`profilo/`) sono in quel repo; `docs/REQUISITI.md` e `docs/proposte/` sono di quest'app.")
  .replace(/ \(`?\$\{CLAUDE_PLUGIN_ROOT\}`? se usi il plugin\)/g, " di [app-forge](https://github.com/Marketto/app-forge)")
  .replace(/\$\{CLAUDE_PLUGIN_ROOT\}\/?/g, "https://github.com/Marketto/app-forge/blob/main/");
const PLUGIN_ONLY = ["revisore.md", "revisore-correttezza.md"]; // i revisori arrivano dal plugin
for (const f of fs.readdirSync(path.join(claudeSrc, "agents")).filter(f => !PLUGIN_ONLY.includes(f)))
  fs.writeFileSync(path.join(dest, ".claude/agents", f), local(fs.readFileSync(path.join(claudeSrc, "agents", f), "utf8")));
const cloud = sync.some(s => s !== "webdav"); // servizi che chiedono l'icona dell'app (Dropbox, Google Drive)
for (const s of ["regole-app", "proposte", "mascotte-e-icone", ...(cloud ? ["icona-cloud"] : []), "traduzioni", "verifica", "rilascio", "indaga-bug", "dottore-app", "verifica-testi", "segna-punto"]) {
  fs.mkdirSync(path.join(dest, ".claude/skills", s), { recursive: true });
  fs.writeFileSync(path.join(dest, ".claude/skills", s, "SKILL.md"), local(fs.readFileSync(path.join(claudeSrc, "skills", s, "SKILL.md"), "utf8")));
}
// Comandi rapidi (/funzione, /traduci, /verifica, /bug) e regola sulle firme dei commit, se scelta.
fs.mkdirSync(path.join(dest, ".claude/commands"), { recursive: true });
for (const f of fs.readdirSync(path.join(claudeSrc, "commands"))) fs.writeFileSync(path.join(dest, ".claude/commands", f), local(fs.readFileSync(path.join(claudeSrc, "commands", f), "utf8")));
// Licenza: il modello ha la MIT; con polyform-nc l'app è gratis solo per uso non commerciale (contatto: issue del repo).
if (opt.licenza === "polyform-nc") {
  fs.writeFileSync(path.join(dest, "LICENSE"), polyformNC({ anno: new Date().getFullYear(), autore, progetto: opt.nome, contatto: `https://github.com/${autore}/${opt.id}/issues` }));
  const pkgFile = path.join(dest, "package.json"), pkg = JSON.parse(fs.readFileSync(pkgFile, "utf8"));
  pkg.license = LICENZE[opt.licenza];
  fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2) + "\n");
}
if (opt.firma) fs.writeFileSync(path.join(dest, "tools/commit-policy.json"), JSON.stringify({ autore: "noreply", firme: FIRME[opt.firma] }, null, 2) + "\n");
fs.writeFileSync(path.join(dest, ".claude/settings.json"), JSON.stringify({
  model: "sonnet",
  // Il plugin app-forge viene proposto a chi apre il repo (anche nelle sessioni cloud).
  extraKnownMarketplaces: { "app-forge": { source: { source: "github", repo: "Marketto/app-forge" } } },
  enabledPlugins: { "app-forge@app-forge": true },
  permissions: {
    allow: ["Bash(node --test:*)", "Bash(node tools/:*)", "Bash(npm test:*)", "Bash(git status:*)", "Bash(git diff:*)"],
    deny: ["Read(vendor/**)", "Read(./.env*)", "Read(./config.local.js)", "Bash(git push --force*)", "Bash(git push -f*)"],
  },
  // Controlli automatici: dopo ogni modifica (lingue, legali, documenti, mappa) e prima di commit/push (dati sensibili, firme).
  hooks: {
    // Gli hook git (.githooks/) valgono anche nelle sessioni senza npm install (es. cloud).
    SessionStart: [{ matcher: "startup", hooks: [{ type: "command", command: "git config core.hooksPath .githooks 2>/dev/null || true" }] }],
    PostToolUse: [{ matcher: "Edit|Write", hooks: [{ type: "command", command: 'node "$CLAUDE_PROJECT_DIR/tools/hooks/after-edit.mjs"' }] }],
    PreToolUse: [{ matcher: "Bash", hooks: [{ type: "command", command: 'node "$CLAUDE_PROJECT_DIR/tools/hooks/before-commit.mjs"' }] }],
  },
}, null, 2) + "\n");
// La mappa del codice segue i file appena scritti (config.js è cambiato).
{
  const { buildMap } = await import(pathToFileURL(path.join(dest, "tools/mappa.mjs")).href);
  fs.writeFileSync(path.join(dest, "docs/MAPPA.md"), buildMap(dest));
}

if (!opt.prova) {
  cat.apps.push({
    id: opt.id, nome: opt.nome, repo: `${autore}/${opt.id}`, url: `https://${autore.toLowerCase()}.github.io/${opt.id}/`,
    descrizione: desc, categoria: opt.categoria || "Strumenti",
    mascotte: noMascot ? { nome: "—", animale: "nessuna" } : { nome: opt.mascotte, animale: opt.animale },
    piattaforme: ["Web"], stack: "PWA, JavaScript senza build", colore: opt.colore, stato: "in sviluppo",
  });
  fs.writeFileSync(catPath, JSON.stringify(cat, null, 2) + "\n");
}

console.log(`Creata in ${dest}${opt.prova ? "" : " e aggiunta al catalogo (stato: in sviluppo)"}.
Prossimi passi:
  cd ${path.relative(process.cwd(), dest) || "."} && git init -b main && npm install && npm run icons && npm test   (npm install attiva anche i controlli git in .githooks/)${opt.firma ? `
  git config user.name ${autore} && git config user.email ${autore}@users.noreply.github.com   (regola sulle firme: autore e committer noreply)` : ""}
  Prima del push: traduci in tutte le 42 lingue (skill traduzioni) e adatta i testi legali (niente parti tra [parentesi]),
  altrimenti il primo deploy si ferma: node tools/i18n-check.mjs --tutte && node tools/legal-check.mjs --tutte
  git remote add origin https://github.com/${autore}/${opt.id}.git && git add -A && git commit -m "Prima versione" && git push -u origin main
  Su GitHub: Settings → Pages → Source: GitHub Actions.`);
