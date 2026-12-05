// Strumenti dei controlli automatici, dei documenti e dell'interazione (modello e app-forge).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkCommit } from "../template/pwa-statica/tools/commit-policy.mjs";
import { scanText, hash } from "../tools/privacy-check.mjs";
import { candidates, checkDocs } from "../tools/docs-check.mjs";
import { describeStroke, creaSegna } from "../tools/segna.mjs";
import { mergeLang } from "../template/pwa-statica/tools/i18n-merge.mjs";
import { describe, buildMap } from "../template/pwa-statica/tools/mappa.mjs";

test("firme dei commit: senza regola tutto va; con la regola autore noreply e righe di firma controllate", () => {
  const msg = "Fix\n\nCo-Authored-By: X <noreply@anthropic.com>";
  assert.deepEqual(checkCommit({ email: "a@gmail.com", message: msg }, null), []);
  const nessuna = { autore: "noreply", firme: "nessuna" };
  assert.equal(checkCommit({ email: "a@gmail.com", message: "ok" }, nessuna).length, 1);
  assert.equal(checkCommit({ email: "Marketto@users.noreply.github.com", message: msg }, nessuna).length, 1);
  assert.equal(checkCommit({ email: "Marketto@users.noreply.github.com", message: "Fix\n\nAssisted-by: Claude" }, { autore: "noreply", firme: "assisted-by" }).length, 0);
  assert.equal(checkCommit({ email: "Marketto@users.noreply.github.com", message: msg }, { autore: "noreply", firme: "assisted-by" }).length, 1);
  assert.equal(checkCommit({ email: "Marketto@users.noreply.github.com", message: msg }, { autore: "noreply", firme: "co-autore" }).length, 0);
});

test("privacy: segreti, email e termini protetti (solo impronte, parole intere)", () => {
  assert.equal(scanText("token ghp_abcdefghijklmnopqrstuvwxyz123456")[0].what, "token GitHub");
  assert.equal(scanText("-----BEGIN RSA PRIVATE KEY-----")[0].what, "chiave privata");
  assert.deepEqual(scanText("scrivi a Marketto@users.noreply.github.com"), []);
  const terms = new Set([hash("Mario  Rossi")]);
  assert.equal(scanText("Ciao mario rossi!", terms)[0].what, "termine protetto");
  assert.deepEqual(scanText("Ciao mariorossi", terms), []);
});

test("documenti: percorsi candidati e percorsi sbagliati", () => {
  assert.deepEqual(candidates("Vedi `tools/x.mjs:12`, `npm test`, `/plugin`, `docs/A.md#sez`, `<id>.png`, `README.md`\n```\n`dentro/codice.js`\n```"), ["tools/x.mjs", "docs/A.md", "README.md"]);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "af-docs-"));
  fs.mkdirSync(path.join(dir, "tools"));
  fs.writeFileSync(path.join(dir, "tools/ok.mjs"), "");
  fs.writeFileSync(path.join(dir, "AGENTS.md"), "`tools/ok.mjs` `tools/via.mjs` `altro/x.js`");
  assert.deepEqual(checkDocs(dir), ["AGENTS.md: `tools/via.mjs` non esiste"]); // `altro/` non è di questo repo: ignorato
  fs.writeFileSync(path.join(dir, "tools/docs-check.ignore"), "tools/via.mjs # creato più tardi\n");
  assert.deepEqual(checkDocs(dir), []);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("segna: tratto e punto diventano zone in %", () => {
  assert.equal(describeStroke([[0.1, 0.2], [0.3, 0.25]]), "zona x 10–30%, y 20–25% (centro 20%, 23%)");
  assert.equal(describeStroke([[0.5, 0.5], [0.51, 0.505]]), "punto a x 51%, y 50%");
  const html = creaSegna({ img: "data:image/png;base64,AA==", name: "a<b>.png" });
  assert.match(html, /^<!DOCTYPE html>/);
  assert.doesNotMatch(html, /alt="a<b>/);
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
    "--firma", "noreply-assisted", "--sostegno", "https://ko-fi.com/esempio", "--prova", "--dest", dest], { stdio: "pipe" });
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dest, "tools/commit-policy.json"), "utf8")), { autore: "noreply", firme: "assisted-by" });
  assert.match(fs.readFileSync(path.join(dest, "js/config.js"), "utf8"), /"url": "https:\/\/ko-fi\.com\/esempio"/);
  const s = JSON.parse(fs.readFileSync(path.join(dest, ".claude/settings.json"), "utf8"));
  assert.ok(s.hooks.PreToolUse && s.hooks.PostToolUse);
  assert.ok(fs.existsSync(path.join(dest, ".claude/commands/funzione.md")));
  assert.ok(!fs.existsSync(path.join(dest, ".claude/agents/revisore-correttezza.md")));
  assert.equal(execFileSync("node", ["tools/mappa.mjs", "--check"], { cwd: dest, encoding: "utf8" }).trim(), "Mappa OK");
  assert.throws(() => execFileSync("node", ["tools/nuova-app.mjs", "--id", "y", "--nome", "Y", "--mascotte", "M", "--animale", "tapiro", "--colore", "#ffd6a5", "--firma", "boh", "--prova", "--dest", path.join(dir, "y")], { stdio: "pipe" }));
  fs.rmSync(dir, { recursive: true, force: true });
});
