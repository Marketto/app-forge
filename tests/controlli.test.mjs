// Strumenti dei controlli automatici, dei documenti e dell'interazione (modello e app-forge).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkCommit } from "../template/pwa-statica/tools/commit-policy.mjs";
import { scanText, hash } from "../tools/privacy-check.mjs";
import { candidates, checkDocs, commands } from "../tools/docs-check.mjs";
import { describeStroke, creaSegna } from "../tools/segna.mjs";
import { mergeLang } from "../template/pwa-statica/tools/i18n-merge.mjs";
import { describe, buildMap } from "../template/pwa-statica/tools/mappa.mjs";
import { words, gitCalls, commitInfo } from "../template/pwa-statica/tools/hooks/before-commit.mjs";
import { execFileSync } from "node:child_process";

test("firme dei commit: senza regola tutto va; con la regola autore noreply e righe di firma controllate", () => {
  const msg = "Fix\n\nCo-Authored-By: X <noreply@anthropic.com>", personal = "a" + "@" + "gmail.com";
  assert.deepEqual(checkCommit({ email: personal, message: msg }, null), []);
  const nessuna = { autore: "noreply", firme: "nessuna" };
  assert.equal(checkCommit({ email: personal, message: "ok" }, nessuna).length, 1);
  assert.equal(checkCommit({ email: "utente@users.noreply.github.com", message: msg }, nessuna).length, 1);
  assert.equal(checkCommit({ email: "utente@users.noreply.github.com", message: "Fix\n\nAssisted-by: Claude" }, { autore: "noreply", firme: "assisted-by" }).length, 0);
  assert.equal(checkCommit({ email: "utente@users.noreply.github.com", message: msg }, { autore: "noreply", firme: "assisted-by" }).length, 1);
  assert.equal(checkCommit({ email: "utente@users.noreply.github.com", message: msg }, { autore: "noreply", firme: "co-autore" }).length, 0);
});

test("privacy: segreti, email e termini protetti (solo impronte, parole intere)", () => {
  // Valori finti composti a runtime: scritti per intero bloccherebbero il controllo su questo stesso file.
  const tok = "ghp" + "_" + "abcdefghijklmnopqrstuvwxyz123456";
  assert.equal(scanText("token " + tok)[0].what, "token GitHub");
  assert.equal(scanText("-----BEGIN RSA " + "PRIVATE KEY-----")[0].what, "chiave privata");
  assert.equal(scanText("IBAN " + ["IT60", "X054", "2811", "1010", "0000", "0123", "456"].join(" "))[0].what, "IBAN");
  assert.deepEqual(scanText("git clone git@github.com:utente/x.git, icon@2x.png"), []);
  assert.equal(scanText("cf " + "rssmra" + "85t10a562s")[0].what, "codice fiscale");             // anche minuscolo
  assert.equal(scanText("k=" + "sk-" + "proj-" + "a".repeat(40))[0].what, "chiave API");
  assert.equal(scanText("scrivi a Mario" + "@" + "Gmail.COM")[0].what, "email");
  assert.deepEqual(scanText("scrivi a utente@users.noreply.github.com"), []);
  assert.equal(scanText("Ciao D'Angelo", new Set([hash("D'Angelo")]))[0].what, "termine protetto");
  const terms = new Set([hash("Mario  Rossi")]);
  assert.equal(scanText("Ciao mario rossi!", terms)[0].what, "termine protetto");
  assert.deepEqual(scanText("Ciao mariorossi", terms), []);
});

test("documenti: percorsi candidati e percorsi sbagliati", () => {
  assert.deepEqual(candidates("Vedi `tools/x.mjs:12`, `npm test`, `/plugin`, `docs/A.md#sez`, `<id>.png`, `README.md`, `node tools/c.mjs --check`, `tools/a.mjs:`\n```\n`dentro/codice.js`\n```\n~~~\n`tilde/x.js`\n~~~"), ["tools/x.mjs", "docs/A.md", "README.md", "tools/c.mjs", "tools/a.mjs"]);
  assert.equal(fs.readFileSync("template/pwa-statica/tools/docs-check.mjs", "utf8"), fs.readFileSync("tools/docs-check.mjs", "utf8"), "copia identica nel modello");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "af-docs-"));
  fs.mkdirSync(path.join(dir, "tools"));
  fs.writeFileSync(path.join(dir, "tools/ok.mjs"), "");
  fs.writeFileSync(path.join(dir, "AGENTS.md"), "`tools/ok.mjs` `tools/via.mjs` `altro/x.js`");
  assert.deepEqual(checkDocs(dir), ["AGENTS.md: `tools/via.mjs` non esiste"]); // `altro/` non è di questo repo: ignorato
  fs.writeFileSync(path.join(dir, "tools/docs-check.ignore"), "tools/via.mjs # creato più tardi\n");
  assert.deepEqual(checkDocs(dir), []);
  fs.mkdirSync(path.join(dir, "public"));
  fs.writeFileSync(path.join(dir, "AGENTS.md"), "`public/data/places` `public/manca.js`");
  fs.writeFileSync(path.join(dir, ".gitignore"), "# build\npublic/data/\n");
  assert.deepEqual(checkDocs(dir), ["AGENTS.md: `public/manca.js` non esiste"], "ciò che è in .gitignore è generato: si può citare");
  fs.writeFileSync(path.join(dir, "AGENTS.md"), "`connector/x.local` `tools/list` `tools/call`");
  fs.writeFileSync(path.join(dir, ".gitignore"), "*.local\n");
  assert.deepEqual(checkDocs(dir), [], "glob di .gitignore e metodi MCP non sono file mancanti");
  fs.rmSync(dir, { recursive: true, force: true });
});

test("segna: tratto e punto diventano zone in %", () => {
  assert.equal(describeStroke([[0.1, 0.2], [0.3, 0.25]]), "zona x 10–30%, y 20–25% (centro 20%, 23%)");
  assert.equal(describeStroke([[0.5, 0.5], [0.51, 0.505]]), "punto a x 51%, y 50%");
  const html = creaSegna({ img: "data:image/png;base64,AA==", name: "a<b>.png" });
  assert.match(html, /^<!DOCTYPE html>/);
  assert.doesNotMatch(html, /alt="a<b>/);
  assert.doesNotMatch(creaSegna({ img: "", name: "<!--<script>.png" }), /const NAME = "<!--/); // il nome non chiude lo script
});

test("lingue a patch: chiavi nell'ordine di en", () => {
  assert.deepEqual(Object.keys(mergeLang({ b: "2" }, { a: "1", z: "9" }, { a: "", b: "" })), ["a", "b", "z"]);
});

test("mappa del codice: descrizione ed esportazioni; quella del modello è aggiornata", () => {
  assert.deepEqual(describe("// Fa una cosa\nexport function uno() {}\nexport const DUE = 2;\nexport async function tre() {}"), { first: "Fa una cosa", names: ["uno", "DUE", "tre"] });
  assert.equal(buildMap("template/pwa-statica"), fs.readFileSync("template/pwa-statica/docs/MAPPA.md", "utf8"));
});

test("documenti di lavoro e hook nel modello", () => {
  for (const f of ["docs/CASISTICA.md", "docs/COMPLETATE.md", "docs/LICENZE.md", "docs/decisioni/README.md", ".githooks/pre-commit", ".githooks/commit-msg", "tools/hooks/after-edit.mjs", "tools/hooks/before-commit.mjs", "tests/version.test.mjs"])
    assert.ok(fs.existsSync(path.join("template/pwa-statica", f)), f);
  assert.ok(fs.statSync("template/pwa-statica/.githooks/pre-commit").mode & 0o100, "hook git eseguibile");
});

test("nuova-app: firme, sostegno, hook, comandi e mappa", async () => {
  const { execFileSync } = await import("node:child_process");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "af-new-"));
  const dest = path.join(dir, "app");
  execFileSync("node", ["tools/nuova-app.mjs", "--id", "prova-x", "--nome", "Prova", "--mascotte", "Momo", "--animale", "ornitorinco", "--colore", "#ffd6a5",
    "--firma", "noreply-assisted", "--sostegno", "https://ko-fi.com/esempio", "--versione", "mascotte", "--prova", "--dest", dest], { stdio: "pipe" });
  const cfg = fs.readFileSync(path.join(dest, "js/config.js"), "utf8");
  assert.match(cfg, /"version": "mascotte"/); assert.match(cfg, /"share": "alto"/, "R07: Condividi in alto se non scelto");
  assert.doesNotMatch(fs.readFileSync(path.join(dest, "index.html"), "utf8"), /<footer/, "R07/R11: niente piè di pagina");
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dest, "tools/commit-policy.json"), "utf8")), { autore: "noreply", firme: "assisted-by" });
  assert.match(fs.readFileSync(path.join(dest, "js/config.js"), "utf8"), /"url": "https:\/\/ko-fi\.com\/esempio"/);
  const s = JSON.parse(fs.readFileSync(path.join(dest, ".claude/settings.json"), "utf8"));
  assert.ok(s.hooks.PreToolUse && s.hooks.PostToolUse);
  assert.ok(!fs.existsSync(path.join(dest, ".claude/commands")), "comandi dal plugin");
  assert.match(fs.readFileSync(path.join(dest, ".gitignore"), "utf8"), /node_modules/); // npm scarta i .gitignore: nel modello è «gitignore»
  assert.ok(!fs.existsSync(path.join(dest, "gitignore")));
  assert.ok(s.hooks.SessionStart);
  assert.ok(!fs.existsSync(path.join(dest, ".claude/agents/revisore-correttezza.md")));
  assert.equal(execFileSync("node", ["tools/mappa.mjs", "--check"], { cwd: dest, encoding: "utf8" }).trim(), "Mappa OK");
  assert.throws(() => execFileSync("node", ["tools/nuova-app.mjs", "--id", "y", "--nome", "Y", "--mascotte", "M", "--animale", "tapiro", "--colore", "#ffd6a5", "--firma", "boh", "--prova", "--dest", path.join(dir, "y")], { stdio: "pipe" }));
  assert.throws(() => execFileSync("node", ["tools/nuova-app.mjs", "--id", "z", "--nome", "Z", "--mascotte", "M", "--animale", "tapiro", "--colore", "#ffd6a5", "--versione", "piede", "--prova", "--dest", path.join(dir, "z")], { stdio: "pipe" }), "posto non valido");
  assert.throws(() => execFileSync("node", ["tools/nuova-app.mjs", "--id", "w", "--nome", "W", "--mascotte", "M", "--animale", "tapiro", "--colore", "#ffd6a5", "--senza-mascotte", "--condividi", "mascotte", "--prova", "--dest", path.join(dir, "w")], { stdio: "pipe" }), "pressione lunga senza mascotte");
  fs.rmSync(dir, { recursive: true, force: true });
});

test("hook prima del commit: parole, sottocomando vero, cartella, messaggio e autore", () => {
  assert.deepEqual(words(`git commit -m "a b" -m 'c' && echo x`), ["git", "commit", "-m", "a b", "-m", "c", "&", "&", "echo", "x"]);
  const c = gitCalls(`cd sub && git -C ../altro -c user.email=x@example.com commit -am "Fix" -m "Co-Authored-By: X <x@example.org>" --author "T <t@users.noreply.github.com>"`, "/r");
  assert.equal(c.length, 1);
  assert.equal(c[0].sub, "commit");
  assert.equal(c[0].cwd, "/r/altro");
  assert.deepEqual(c[0].conf, ["user.email=x@example.com"]);
  const info = commitInfo(c[0]);
  assert.match(info.message, /^Fix\n\nCo-Authored-By/);
  assert.equal(info.author, "t@users.noreply.github.com");
  assert.deepEqual(gitCalls("git stash push && git log --grep commit", "/r").map(x => x.sub), ["stash", "log"]); // non sono commit né push
  assert.equal(gitCalls("(cd sub && git commit -m x)", "/r")[0].cwd, "/r/sub");
});

test("privacy --staged: nomi con accenti e simboli letti, mai eseguiti", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "af-pv-"));
  execFileSync("git", ["init", "-q"], { cwd: dir });
  fs.writeFileSync(path.join(dir, "è x$(touch PWNED).txt"), "k=" + "ghp_" + "a".repeat(30));
  execFileSync("git", ["add", "-A"], { cwd: dir });
  let out = "";
  try { execFileSync("node", [path.resolve("tools/privacy-check.mjs"), "--staged"], { cwd: dir, stdio: "pipe" }); } catch (e) { out = String(e.stdout); }
  assert.match(out, /è x\$\(touch PWNED\)\.txt: token GitHub/); // letto davvero, con il suo nome
  assert.ok(!fs.existsSync(path.join(dir, "PWNED")));
  fs.rmSync(dir, { recursive: true, force: true });
});

test("lingue --todo: lo stdout è una patch valida anche quando mancano chiavi", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "af-i18n-"));
  fs.cpSync("template/pwa-statica/locales", path.join(dir, "locales"), { recursive: true });
  fs.cpSync("template/pwa-statica/js", path.join(dir, "js"), { recursive: true });
  fs.mkdirSync(path.join(dir, "tools"));
  for (const f of ["i18n-check.mjs", "i18n-merge.mjs"]) fs.copyFileSync(`template/pwa-statica/tools/${f}`, path.join(dir, "tools", f));
  const it = JSON.parse(fs.readFileSync(path.join(dir, "locales/it.json"), "utf8"));
  delete it["ui.close"];
  fs.writeFileSync(path.join(dir, "locales/it.json"), JSON.stringify(it));
  const todo = JSON.parse(execFileSync("node", ["tools/i18n-check.mjs", "--todo"], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
  assert.equal(Object.keys(todo.it).join(), "ui.close");
  assert.ok(todo._tutte.includes("de") && Object.keys(todo._en).length > 10 && !todo.de, "lingue assenti: inglese una volta sola");
  fs.writeFileSync(path.join(dir, "p.json"), JSON.stringify({ it: { "ui.close": "Chiudi" } }));
  execFileSync("node", ["tools/i18n-merge.mjs", "p.json"], { cwd: dir, stdio: "pipe" });
  assert.equal(execFileSync("node", ["tools/i18n-check.mjs"], { cwd: dir, encoding: "utf8" }).trim(), "Traduzioni OK (2/42 lingue)");
  fs.rmSync(dir, { recursive: true, force: true });
});

test("hook prima del commit, come lo lancia Claude Code: segreto in stage, comandi su più righe, variabili, -m attaccato", () => {
  const hook = path.resolve("template/pwa-statica/tools/hooks/before-commit.mjs");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "af-hook-"));
  fs.mkdirSync(path.join(dir, "tools"));
  fs.copyFileSync("tools/privacy-check.mjs", path.join(dir, "tools/privacy-check.mjs"));
  fs.writeFileSync(path.join(dir, "tools/commit-policy.json"), JSON.stringify({ autore: "noreply", firme: "nessuna" }));
  execFileSync("git", ["init", "-q"], { cwd: dir });
  execFileSync("git", ["config", "user.email", "M@users.noreply.github.com"], { cwd: dir });
  execFileSync("git", ["config", "user.name", "M"], { cwd: dir });
  const call = (command, cwd = dir, env = {}) => { try { execFileSync("node", [hook], { input: JSON.stringify({ cwd, tool_input: { command } }), stdio: "pipe", env: { ...process.env, ...env } }); return 0; } catch (e) { return e.status; } };
  assert.equal(call("git add -A && git commit -m ok"), 0);
  fs.writeFileSync(path.join(dir, "leak.txt"), "k=" + "sk-ant-" + "a".repeat(30));
  assert.equal(call("git add -A\ngit commit -m x"), 2, "a capo = nuovo comando");
  assert.equal(call('cd "$PROVA_DIR" && git add -A && git commit -m x', "/", { PROVA_DIR: dir }), 2, "variabili espanse");
  fs.rmSync(path.join(dir, "leak.txt"));
  assert.equal(call('git add -A && git commit -m"Co-Authored-By: X <x@example.org>"'), 2, "-m attaccato letto");
  assert.equal(call("GIT_AUTHOR_EMAIL=" + "me" + "@" + "gmail.com git commit -m ok"), 2, "variabile d'autore letta");
  assert.equal(call('cd "/non/esiste" && git commit -m ok'), 2, "cartella sconosciuta: si blocca");
  assert.equal(call("git stash push && git log"), 0);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("lingue: una lingua uguale all'inglese non passa", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "af-i18n2-"));
  fs.cpSync("template/pwa-statica/locales", path.join(dir, "locales"), { recursive: true });
  fs.cpSync("template/pwa-statica/js", path.join(dir, "js"), { recursive: true });
  fs.mkdirSync(path.join(dir, "tools"));
  fs.copyFileSync("template/pwa-statica/tools/i18n-check.mjs", path.join(dir, "tools/i18n-check.mjs"));
  fs.copyFileSync(path.join(dir, "locales/en.json"), path.join(dir, "locales/de.json"));
  assert.throws(() => execFileSync("node", ["tools/i18n-check.mjs"], { cwd: dir, stdio: "pipe" }), e => /uguali all'inglese/.test(String(e.stdout)));
  fs.rmSync(dir, { recursive: true, force: true });
});

test("i18n-check --todo vede i testi inglesi cambiati (--da)", async () => {
  const { spawnSync } = await import("node:child_process");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "af-i18n-"));
  for (const d of ["tools", "js", "locales"]) fs.mkdirSync(path.join(dir, d));
  fs.copyFileSync("template/pwa-statica/tools/i18n-check.mjs", path.join(dir, "tools/i18n-check.mjs"));
  fs.copyFileSync("template/pwa-statica/js/i18n.js", path.join(dir, "js/i18n.js"));
  const w = (l, o) => fs.writeFileSync(path.join(dir, `locales/${l}.json`), JSON.stringify(o));
  w("en", { "a.b": "Old text", "c.d": "Same" }); w("it", { "a.b": "Vecchio", "c.d": "Uguale" }); w("de", { "a.b": "Alt", "c.d": "Gleich" });
  const git = (...a) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...a], { cwd: dir });
  git("init", "-q"); git("add", "-A"); git("commit", "-qm", "base");
  w("en", { "a.b": "New text", "c.d": "Same" });
  const r = spawnSync("node", ["tools/i18n-check.mjs", "--todo"], { cwd: dir, encoding: "utf8" });
  const patch = JSON.parse(r.stdout);
  assert.deepEqual(patch.de, { "a.b": "New text" }, "de deve ritradurre a.b");
  assert.equal(patch.it, undefined, "it si scrive a mano insieme a en");
  assert.match(r.stderr, /cambiati da HEAD: a\.b/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("docs-check vede gli strumenti e gli script npm anche nei blocchi di codice", () => {
  const md = "Testo `npm run mappa`.\n```bash\nnode ${CLAUDE_PLUGIN_ROOT}/tools/proposte.mjs x.json\nnode tools/inesistente.mjs\nnpm run nonce\n```\n";
  const { tools, scripts } = commands(md);
  assert.deepEqual(tools, ["tools/proposte.mjs", "tools/inesistente.mjs"]);
  assert.deepEqual(scripts, ["mappa", "nonce"]);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "af-docs-"));
  fs.mkdirSync(path.join(dir, "tools"));
  fs.writeFileSync(path.join(dir, "tools/proposte.mjs"), "");
  fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ scripts: { mappa: "x" } }));
  fs.writeFileSync(path.join(dir, "AGENTS.md"), md);
  const bad = checkDocs(dir);
  assert.ok(bad.some(b => /inesistente\.mjs`: lo strumento non esiste/.test(b)), bad.join("\n"));
  assert.ok(bad.some(b => /npm run nonce`: script inesistente/.test(b)));
  assert.ok(!bad.some(b => /mappa|proposte\.mjs/.test(b)));
  fs.rmSync(dir, { recursive: true, force: true });
});
