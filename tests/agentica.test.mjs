// tools/agentica.mjs: token in ogni sessione e controlli della soluzione agentica (skill agentica).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { misura, controlla, nomiRouter, frontmatter, doppioni, tok } from "../tools/agentica.mjs";

// Cartelle temporanee dei test: si cancellano alla fine (chi le crea le toglie).
const creati = [];
test.after(() => { for (const d of creati) fs.rmSync(d, { recursive: true, force: true }); });

function repo(files) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "agentica-"));
  creati.push(d);
  for (const [f, t] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), t); }
  return d;
}
const skill = (nome, descr, corpo = "Passi.") => [`.claude/skills/${nome}/SKILL.md`, `---\nname: ${nome}\ndescription: ${descr}\n---\n${corpo}\n`];
const cosa = r => r.map(x => `${x.livello} ${x.cosa}`).join("\n");

test("CLAUDE.md con @AGENTS.md: si contano entrambi, più le descrizioni di skill e agenti", () => {
  const d = repo(Object.fromEntries([["CLAUDE.md", "@AGENTS.md\n\nNote."], ["AGENTS.md", "x".repeat(700)], skill("verifica", "Controlli. Usala prima del commit."),
    [".claude/agents/collaudatore.md", "---\nname: collaudatore\ndescription: Lancia i test.\nmodel: haiku\n---\nCorpo lungo".padEnd(3000, ".")]]));
  const m = misura(d);
  assert.deepEqual(m.voci.slice(0, 2).map(v => v.file), ["CLAUDE.md", "AGENTS.md"]);
  assert.equal(m.voci[1].token, tok("x".repeat(700)));
  assert.ok(m.voci.find(v => /agents/.test(v.file)).token < 20, "del corpo degli agenti entra solo la descrizione");
});

test("router: nomi presi solo dalle colonne Skill/Agente, anche da percorsi .claude/skills/x/SKILL.md", () => {
  const md = "| Se… | Skill | Agente | Verifica |\n|---|---|---|---|\n| testi | `traduzioni` | `traduttore` | `npm test` / `music` |\n| core | `.claude/skills/core/SKILL.md` | — | x |";
  assert.deepEqual(nomiRouter(md).sort(), ["core", "traduttore", "traduzioni"]);
  assert.equal(nomiRouter("niente tabelle"), null);
});

test("progetto sano: nessun ⚠️; problemi tipici trovati con la correzione", () => {
  const router = "# Guida\nMappa: docs/MAPPA.md. Cerca con grep -n.\n\n| Se la richiesta… | Skill | Agente |\n|---|---|---|\n| testi | `traduzioni` | `traduttore` |\n";
  const sano = repo(Object.fromEntries([["CLAUDE.md", "@AGENTS.md"], ["AGENTS.md", router], skill("traduzioni", "Testi in tutte le lingue. Usala per testi nuovi."),
    [".claude/agents/traduttore.md", "---\nname: traduttore\ndescription: Traduce.\nmodel: sonnet\n---\n"]]));
  assert.deepEqual(controlla(sano).filter(x => x.livello === "⚠️"), []);

  const malato = repo(Object.fromEntries([["CLAUDE.md", "Regole.\n" + "y".repeat(16000)], skill("traduzioni", ""), skill("vecchia", "x".repeat(400)),
    [".claude/agents/qa-tester.md", "---\nname: qa-tester\ndescription: Test.\nmodel: opus\n---\n"]]));
  const r = cosa(controlla(malato));
  for (const atteso of [/solo CLAUDE\.md/, /⚠️ in ogni sessione entrano ≈\d+ token/, /⚠️ manca il router/, /⚠️ skill «traduzioni» senza description/, /description di 400 caratteri/, /qa-tester» su opus/])
    assert.match(r, atteso);
});

test("il router cita una skill che non esiste; skill doppie con il plugin app-forge attivo", () => {
  const d = repo(Object.fromEntries([["CLAUDE.md", "| Se… | Skill |\n|---|---|\n| x | `inesistente` |\n| y | `verifica` |"],
    [".claude/settings.json", JSON.stringify({ enabledPlugins: { "app-forge@app-forge": true } })], skill("verifica", "Controlli. Usala prima del commit.")]));
  const r = cosa(controlla(d));
  assert.match(r, /⚠️ il router cita «inesistente»/);
  assert.match(r, /⚠️ 1 skill sono anche nel plugin app-forge attivo \(verifica\)/);
  assert.ok(misura(d).voci.some(v => /plugin app-forge/.test(v.file)), "le descrizioni del plugin si contano");
});

test("frontmatter e doppioni", () => {
  assert.deepEqual(frontmatter("---\nname: a\ndescription: \"b c\"\n---\ncorpo").meta, { name: "a", description: "b c" });
  const riga = "Ogni testo visibile passa da t(chiave) e va tradotto in tutte le lingue dell'app.";
  assert.deepEqual(doppioni({ a: `- ${riga}`, b: riga, c: "altro" }).map(x => x.file), [["a", "b"]]);
});

test("app-forge stesso: il router non cita skill o agenti inesistenti", () => {
  assert.deepEqual(controlla(".").filter(x => /router cita|senza description|documenti:/.test(x.cosa)), []);
});

test("pulizia: guida senza regola, skill che crea file senza cancellarli, test che lasciano cartelle", () => {
  const d = repo(Object.fromEntries([["CLAUDE.md", "| Se… | Skill |\n|---|---|\n| x | `prove` |"],
    skill("prove", "Prove nel browser. Usala per «prova».", "Salva le schermate in /tmp/prove e il report.md."),
    ["tests/a.test.mjs", "const d = fs.mkdtempSync(x);"]]));
  const r = cosa(controlla(d));
  assert.match(r, /❔ la guida non dice chi cancella i file temporanei/);
  assert.match(r, /senza dire di cancellarli: skill prove/);
  assert.match(r, /test che creano cartelle temporanee senza cancellarle: a\.test\.mjs/);
  const ok = repo(Object.fromEntries([["CLAUDE.md", "Pulizia: i file temporanei li cancella chi li crea.\n| Se… | Skill |\n|---|---|\n| x | `prove` |"],
    skill("prove", "Prove nel browser. Usala per «prova».", "Salva le schermate in /tmp/prove; alla fine cancellale."),
    ["tests/a.test.mjs", "const d = fs.mkdtempSync(x); fs.rmSync(d);"]]));
  assert.doesNotMatch(cosa(controlla(ok)), /temporane|cancellarl/);
  const after = repo({ "CLAUDE.md": "x", "tests/b.test.js": "const tmpDirs = []; afterAll(() => { for (const d of tmpDirs) _rm(d); }); const t = () => _mkdtemp(p); mkdtempSync(a); mkdtempSync(b);" });
  assert.doesNotMatch(cosa(controlla(after)), /test che creano/, "chi cancella in afterAll è a posto");
});

