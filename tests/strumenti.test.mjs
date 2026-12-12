import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const run = (args, cwd = process.cwd()) => spawnSync("node", args, { cwd, encoding: "utf8" });

test("nuova-app senza profilo: chiede --autore e lo scrive in licenza, testi legali e config", t => {
  const vuoto = fs.mkdtempSync(path.join(os.tmpdir(), "af-noprof-")), dest = path.join(vuoto, "app");
  t.after(() => fs.rmSync(vuoto, { recursive: true, force: true })); // anche se il test fallisce
  const env = { ...process.env, APP_FORGE_PROFILO: vuoto, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };
  const args = ["tools/nuova-app.mjs", "--id", "prova-gen", "--nome", "Prova", "--senza-mascotte", "--colore", "#cce5ff", "--dest", dest];
  assert.notEqual(spawnSync("node", [path.resolve(args[0]), ...args.slice(1)], { encoding: "utf8", env, cwd: vuoto }).status, 0, "senza profilo né --autore si ferma");
  const ok = spawnSync("node", [path.resolve(args[0]), ...args.slice(1), "--autore", "Esempio"], { encoding: "utf8", env, cwd: vuoto });
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(fs.readFileSync(path.join(dest, "LICENSE"), "utf8"), /Copyright \(c\) \d{4} Esempio/);
  assert.match(fs.readFileSync(path.join(dest, "locales/legal/it.json"), "utf8"), /sviluppata da Esempio/);
  assert.match(fs.readFileSync(path.join(dest, "js/config.js"), "utf8"), /"repo": "Esempio\/prova-gen"/);
  assert.ok(!fs.existsSync(path.join(vuoto, "apps.json")), "niente catalogo senza profilo");
});

test("il catalogo del profilo ha id unici e animali delle mascotte annotati", () => {
  const { apps } = JSON.parse(fs.readFileSync("profilo/apps.json", "utf8"));
  assert.equal(new Set(apps.map(a => a.id)).size, apps.length);
  for (const a of apps) assert.ok(a.mascotte?.animale, `${a.id} senza mascotte.animale`);
});

test("nuova-app: scelte senza mascotte, con musica e cloud finiscono in js/config.js", () => {
  const dest = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "af-scelte-")), "app");
  const r = run(["tools/nuova-app.mjs", "--id", "senza-m", "--nome", "Senza", "--senza-mascotte", "--musica", "--sync", "dropbox,webdav", "--colore", "#cce5ff", "--prova", "--dest", dest]);
  assert.equal(r.status, 0, r.stderr);
  const cfg = fs.readFileSync(path.join(dest, "js/config.js"), "utf8");
  assert.match(cfg, /"mascot": false/); assert.match(cfg, /"music": true/); assert.match(cfg, /"dropbox",\s*"webdav"/);
  assert.match(fs.readFileSync(path.join(dest, "docs/TODO.md"), "utf8"), /Salvataggio cloud/);
  const bad = run(["tools/nuova-app.mjs", "--id", "x2", "--nome", "X", "--senza-mascotte", "--sync", "ftp", "--colore", "#cce5ff", "--prova", "--dest", dest + "2"]);
  assert.notEqual(bad.status, 0);
  assert.ok(!fs.existsSync(dest + "2"), "con scelte sbagliate non deve creare file");
  fs.rmSync(path.dirname(dest), { recursive: true, force: true });
});

test("privacy-check del modello è identico a quello di app-forge", () => {
  assert.equal(fs.readFileSync("template/pwa-statica/tools/privacy-check.mjs", "utf8"), fs.readFileSync("tools/privacy-check.mjs", "utf8"));
});

test("le copie locali di skill e agenti nelle app non dipendono dal plugin", () => {
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), "af-copie-"));
  const r = run(["tools/nuova-app.mjs", "--id", "copie-prova", "--nome", "C", "--mascotte", "M", "--animale", "copie-animale", "--colore", "#ffd6a5", "--prova", "--dest", dest]);
  assert.equal(r.status, 0, r.stderr);
  const left = spawnSync("grep", ["-rl", "CLAUDE_PLUGIN_ROOT", path.join(dest, ".claude")], { encoding: "utf8" }).stdout.trim();
  assert.equal(left, "", "riferimenti al plugin rimasti: " + left);
  assert.ok(!fs.existsSync(path.join(dest, ".claude/agents/revisore.md")));
  fs.rmSync(dest, { recursive: true, force: true });
});

test("nuova-app rifiuta un animale già usato", () => {
  const r = run(["tools/nuova-app.mjs", "--id", "x-prova", "--nome", "X", "--mascotte", "Y", "--animale", "Capibara", "--colore", "#ffd6a5", "--prova",
    "--dest", path.join(os.tmpdir(), "af-rifiuto")]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /già usato/);
});

test("nuova-app crea un'app che passa i suoi test", () => {
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), "af-app-"));
  const r = run(["tools/nuova-app.mjs", "--id", "volpe-prova", "--nome", "Volpe Prova", "--mascotte", "Kitsu", "--animale", "volpe-prova",
    "--colore", "#ffd6a5", "--descrizione", "App di prova.", "--prova", "--dest", dest]);
  assert.equal(r.status, 0, r.stderr);
  const left = spawnSync("grep", ["-rlE", "__(ID|NOME|MASCOTTE|ANIMALE|COLORE|DESCRIZIONE|ANNO|REPO)__", dest], { encoding: "utf8" }).stdout.trim();
  assert.equal(left, "", "segnaposto non sostituiti");
  // NODE_TEST_CONTEXT va tolto: ereditato da questo test farebbe uscire con 0 anche i test falliti dell'app.
  const env = { ...process.env }; delete env.NODE_TEST_CONTEXT;
  const t = spawnSync("node", ["--test", "--test-reporter=./tools/test-reporter.mjs", ...fs.readdirSync(path.join(dest, "tests")).map(f => "tests/" + f)], { cwd: dest, encoding: "utf8", env });
  assert.equal(t.status, 0, t.stdout + t.stderr);
  assert.ok(!fs.existsSync(path.join(dest, ".claude/skills")), "skill e agenti arrivano dal plugin: niente copie doppie");
  assert.match(fs.readFileSync(path.join(dest, "AGENTS.md"), "utf8"), /raw\.githubusercontent\.com\/Marketto\/app-forge\/main\/\.claude\/skills/);
  const cfg = fs.readFileSync(path.join(dest, "js/config.js"), "utf8");
  assert.match(cfg, /"mascot": true/);
  for (const f of ["tools/legal-check.mjs", "tools/ui-audit.mjs", "fonts/app-icons.woff2", "locales/legal/en.json"]) assert.ok(fs.existsSync(path.join(dest, f)), f);
  const legal = spawnSync("node", ["tools/legal-check.mjs"], { cwd: dest, encoding: "utf8" });
  assert.equal(legal.status, 0, legal.stdout);
  fs.rmSync(dest, { recursive: true, force: true });
});

test("icona-cloud: varianti dai colori dell'app e della mascotte, poi l'icona scelta", async () => {
  const { iconaCloud } = await import("../tools/icona-cloud.mjs");
  const fs = await import("node:fs"), os = await import("node:os"), path = await import("node:path");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "af-ico-"));
  const m = path.join(dir, "m.svg");
  fs.writeFileSync(m, '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#ffd6a5" stroke="#4a3550"/><circle cx="30" cy="60" r="6" fill="#ff9fb8"/></svg>');
  const v = await iconaCloud({ mascotte: m, colori: "#c2416b,#3d6fb6", simbolo: "share", varianti: true, dest: path.join(dir, "v") });
  assert.match(v, /A: --scatola "#[0-9a-f]{6}" --sfondo "#[0-9a-f]{6}"/);
  assert.doesNotMatch(v, /--scatola "#ffd6a5"/);                       // mai il colore della mascotte
  assert.ok(fs.existsSync(path.join(dir, "v/A/cloud-icon.svg")));
  const msg = await iconaCloud({ mascotte: m, scatola: "#c2416b", sfondo: "#cfe3ff", simbolo: "share", dest: dir });
  assert.match(msg, /cloud-icon/);
  let sharpOk = true; try { await import("sharp"); } catch { sharpOk = false; }
  for (const s of [64, 120, 256]) assert.equal(fs.existsSync(path.join(dir, `cloud-icon-${s}.png`)), sharpOk);
  assert.match(await iconaCloud({ scatola: "#c2416b", sfondo: "#c84a70", simbolo: "share", dest: dir }), /distinguono poco/);
  await assert.rejects(() => iconaCloud({ scatola: "#c2416b", sfondo: "#cfe3ff", simbolo: "toString", dest: dir }), /sconosciuto/);
  await assert.rejects(() => iconaCloud({ simbolo: "share", dest: dir }), /varianti/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("il reporter compatto dei test del modello è identico a quello di app-forge", () => {
  assert.equal(fs.readFileSync("template/pwa-statica/tools/test-reporter.mjs", "utf8"), fs.readFileSync("tools/test-reporter.mjs", "utf8"));
});

test("regole: solo quelle chieste, con il metodo e la riga di CONVENZIONI", async () => {
  const { regole, codice } = await import("../tools/regole.mjs");
  assert.equal(codice("8"), "R08"); assert.equal(codice("r14"), "R14"); assert.equal(codice("x"), null);
  const r = regole(["R08", "14"]);
  assert.match(r, /## Metodo/); assert.match(r, /\*\*R08 Multilingua/); assert.match(r, /\*\*R14 /); assert.match(r, /Dove: \| R08/);
  assert.doesNotMatch(r, /\*\*R01 /);
  assert.ok(r.length < regole().length / 4, "molto più corto di tutte le regole");
  assert.match(regole(["R99"]), /R99: regola inesistente/);
});

test("controlla-app: di base solo ⚠️ e ❔, con --tutto anche gli ✅", async () => {
  const { controlla, problemi, formatta } = await import("../tools/controlla-app.mjs");
  const r = controlla("template/pwa-statica"), p = problemi(r);
  assert.ok(p.controlli.every(c => c.ok === false || c.ok === null));
  assert.equal(p.controlli.length, r.controlli.filter(c => c.ok === false || c.ok === null).length);
  assert.match(p.ok, /^\d+\/\d+$/);
  assert.doesNotMatch(formatta(r), /^✅ R\d/m);
  assert.match(formatta(r, { tutto: true }), /^✅ R\d/m);
});

test("plugin-versione: blocca i cambi senza versione nuova", async () => {
  const { controlla, sali } = await import("../tools/plugin-versione.mjs");
  assert.equal(sali("0.14.2", "patch"), "0.14.3"); assert.equal(sali("0.14.2", "minor"), "0.15.0"); assert.equal(sali("0.14.2", "major"), "1.0.0");
  assert.equal(controlla({ version: "1.0.0", saved: { version: "1.0.0", impronta: "a" }, now: "a" }), null);
  assert.match(controlla({ version: "1.0.0", saved: { version: "1.0.0", impronta: "a" }, now: "b" }), /senza alzare la versione/);
  assert.match(controlla({ version: "1.1.0", saved: { version: "1.0.0", impronta: "a" }, now: "b" }), /impronta da aggiornare/);
  assert.match(controlla({ version: "1.1.0", saved: { version: "1.0.0", impronta: "a" }, now: "a" }), /a mano/);
  assert.match(controlla({ version: "1.0.0", saved: null, now: "a" }), /manca/);
});

test("MCP nuova_app ha tutte le opzioni di nuova-app.mjs", () => {
  const src = fs.readFileSync("tools/nuova-app.mjs", "utf8"), mcp = fs.readFileSync("tools/mcp-server.mjs", "utf8");
  const opts = new Set([...src.matchAll(/opt(?:\.([a-z]+)|\["([a-z-]+)"\])/g)].map(m => m[1] || m[2]));
  const skip = new Set(["prova", "catalogo", "dest"]); // l'MCP non scrive mai nel catalogo (sempre --prova); dest è obbligatorio
  for (const o of opts) if (!skip.has(o)) assert.ok(mcp.includes(`"--${o}"`), `--${o} manca nello strumento MCP nuova_app`);
  assert.ok(opts.has("firma") && opts.has("sostegno"));
});

test("reporter compatto: nessun fallimento sparisce (suite, hook, import rotto, diff)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "af-rep-"));
  fs.writeFileSync(path.join(dir, "a.test.mjs"), `import { describe, test, before } from "node:test"; import assert from "node:assert/strict";
test("passa", () => {});
test("diff", () => assert.deepEqual({ a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7 }, { a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 8 }));
describe("suite rotta", () => { throw new Error("corpo rotto"); });
describe("hook", () => { before(() => { throw new Error("hook rotto"); }); test("dentro", () => {}); });
test("todo", { todo: true }, () => { throw new Error("x"); });`);
  fs.writeFileSync(path.join(dir, "b.test.mjs"), `import { x } from "./manca.mjs";`);
  const env = { ...process.env }; delete env.NODE_TEST_CONTEXT;
  const r = spawnSync("node", ["--test", `--test-reporter=${path.resolve("tools/test-reporter.mjs")}`, "a.test.mjs", "b.test.mjs"], { cwd: dir, encoding: "utf8", env });
  assert.equal(r.status, 1);
  for (const re of [/-\s+g: 8/, /corpo rotto/, /hook rotto/, /Cannot find module/, /Test: 1 ok, 1 saltati, \d+ falliti/]) assert.match(r.stdout, re);
  assert.doesNotMatch(r.stdout, /✗ todo/, "un todo non è un fallimento");
  fs.rmSync(dir, { recursive: true, force: true });
});

test("plugin-versione: l'impronta non dipende dal fine riga", async () => {
  const { impronta } = await import("../tools/plugin-versione.mjs");
  const f = ".claude/commands/bug.md", orig = fs.readFileSync(f, "utf8"), a = impronta();
  try { fs.writeFileSync(f, orig.replace(/\n/g, "\r\n")); assert.equal(impronta(), a, "CRLF"); fs.writeFileSync(f, orig + "x"); assert.notEqual(impronta(), a, "contenuto cambiato"); }
  finally { fs.writeFileSync(f, orig); }
});

test("nuova-app --licenza: polyform-nc con avviso e contatto, MIT di base, valori sbagliati rifiutati", () => {
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), "af-lic-"));
  const r = run(["tools/nuova-app.mjs", "--id", "lic-prova", "--nome", "Lic Prova", "--senza-mascotte", "--colore", "#cce5ff", "--licenza", "polyform-nc", "--prova", "--dest", dest]);
  assert.equal(r.status, 0, r.stderr);
  const lic = fs.readFileSync(path.join(dest, "LICENSE"), "utf8");
  assert.match(lic, /^Required Notice: Copyright \(c\) \d{4} \w+/);
  assert.match(lic, /Required Notice: .*commercial use needs a separate license.*\/lic-prova\/issues/);
  assert.match(lic, /# PolyForm Noncommercial License 1\.0\.0/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dest, "package.json"), "utf8")).license, "PolyForm-Noncommercial-1.0.0");
  const mit = dest + "-mit";
  assert.equal(run(["tools/nuova-app.mjs", "--id", "lic-mit", "--nome", "M", "--senza-mascotte", "--colore", "#cce5ff", "--prova", "--dest", mit]).status, 0);
  assert.match(fs.readFileSync(path.join(mit, "LICENSE"), "utf8"), /^MIT License/);
  assert.notEqual(run(["tools/nuova-app.mjs", "--id", "lic-x", "--nome", "X", "--senza-mascotte", "--colore", "#cce5ff", "--licenza", "gpl", "--prova", "--dest", dest + "-x"]).status, 0);
  for (const d of [dest, mit]) fs.rmSync(d, { recursive: true, force: true });
});

test("LICENSE di app-forge: PolyForm Noncommercial con avviso, coerente con package.json e plugin", () => {
  const lic = fs.readFileSync("LICENSE", "utf8");
  assert.match(lic, /^Required Notice: Copyright \(c\) 2026 Marketto/);
  assert.ok(lic.endsWith(fs.readFileSync("tools/licenze/PolyForm-Noncommercial-1.0.0.md", "utf8")), "testo ufficiale intero");
  for (const f of ["package.json", ".claude-plugin/plugin.json"]) assert.equal(JSON.parse(fs.readFileSync(f, "utf8")).license, "PolyForm-Noncommercial-1.0.0", f);
});
