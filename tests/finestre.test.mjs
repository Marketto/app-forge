// tools/finestre.mjs: finestre del browser (R22) trovate senza falsi allarmi.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as finestre from "../tools/finestre.mjs";
const { trova } = finestre;

const creati = [];
test.after(() => { for (const d of creati) fs.rmSync(d, { recursive: true, force: true }); });
function repo(files) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "finestre-"));
  creati.push(d);
  for (const [f, t] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), t); }
  return d;
}

test("trova alert, confirm e prompt del browser con il testo", () => {
  const d = repo({ "js/a.js": 'if (!confirm(t("del.ask", { n }))) return;\nwindow.alert("Fatto");\nconst x = prompt("Nome?", v);',
    "src/B.tsx": "onClick={async () => { if (!confirm(ask)) return; }}" });
  assert.deepEqual(trova(d).map(x => `${x.file}:${x.riga} ${x.tipo} ${x.testo}`), [
    'js/a.js:1 conferma t("del.ask", { n })', 'js/a.js:2 avviso "Fatto"', 'js/a.js:3 domanda "Nome?", v', "src/B.tsx:1 conferma ask"]);
});

test("niente falsi allarmi: funzioni dell'app, metodi, tipi, commenti, test, vendor", () => {
  const d = repo({
    "js/gioco.js": "function confirm(text, yes, onYes) {}\nconfirm(T('q'), T('ok'), () => go());",
    "js/rete.js": "const api = {\n  confirm(ok) {\n    return ok;\n  },\n};\ndeferred.prompt();",
    "src/Install.tsx": "interface E {\n  prompt(): Promise<void>;\n}",
    "js/c.js": "/**\n * Conferma a due tocchi (confirm() è bloccato in alcune viste).\n */\n// alert(\"vecchio\")\nexport const x = 1;",
    "js/i.js": 'import { confirm } from "./finestra.js";\nif (await confirm("Sicuro?")) go();',
    "tests/a.test.mjs": 'alert("x")', "vendor/lib.js": 'alert("x")', "js/lib.min.js": 'alert("x")',
  });
  assert.deepEqual(trova(d), []);
});

test("rapporto: script valido, voci da correggere spuntate, da valutare no, link alle righe", () => {
  const { analizza, rapportoHTML } = finestre;
  const d = repo({ "manifest.webmanifest": JSON.stringify({ name: "Prova" }), "js/a.js": 'if (!confirm("Eliminare?")) return;',
    "js/d.js": 'd.innerHTML = `<div class="x" role="dialog"><h3>T</h3></div>`;', "App/V.swift": 'Text("x").alert("Sicuro?", isPresented: $a) {}' });
  const dati = analizza([d]);
  assert.equal(dati[0].nome, "Prova");
  assert.equal(dati[0].browser.length, 1);
  assert.equal(dati[0].senzaTitolo.length, 1);
  assert.equal(dati[0].nativi.length, 1);
  const html = rapportoHTML(dati, { data: "2026-12-12" });
  const script = html.slice(html.indexOf("<script>") + 8, html.indexOf("</script>"));
  assert.doesNotThrow(() => new Function(script), "lo script della pagina si compila");
  assert.equal((html.match(/type="checkbox"[^>]*checked/g) || []).length, 1, "solo le voci da correggere sono spuntate");
  assert.match(html, /js\/a\.js:1/);
});
