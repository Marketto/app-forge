// R07/R11: la barra in basso resta attaccata al bordo e sotto non c'è niente.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { selettoriBarra, dopoLaBarra, controlla } from "../tools/barra-basso.mjs";

test("selettori delle barre in basso dal CSS", () => {
  const css = `/* .x { position: sticky; bottom: 0 } */
.tabs { position: sticky; bottom: 0; z-index: 9; }
nav.bottom-nav, #giu { position:fixed; left:0; right:0; bottom:0 }
.toast { position: fixed; bottom: 0; }
.bar { position: sticky; top: 0; }
.veil { position: fixed; top: 0; bottom: 0; height: 100%; }
.alto { position: fixed; bottom: 20px; }`;
  assert.deepEqual(selettoriBarra(css).sort(), ["#giu", ".bottom-nav", ".tabs"]);
  // altri modi di scrivere la stessa barra
  assert.deepEqual(selettoriBarra(".a{position:fixed;bottom:env(safe-area-inset-bottom)}").sort(), [".a"]);
  assert.deepEqual(selettoriBarra(".b{position:sticky;bottom:0 !important}"), [".b"]);
  assert.deepEqual(selettoriBarra(".c{position:fixed;inset:auto 0 0}"), [".c"]);
  assert.deepEqual(selettoriBarra(".v{position:fixed;inset:0}"), [], "velo a tutto schermo");
  assert.deepEqual(selettoriBarra("nav{position:fixed;bottom:0}"), ["nav"]);
  assert.deepEqual(selettoriBarra(".t:not(.off){position:fixed;bottom:0}"), [".t"]);
  assert.deepEqual(selettoriBarra("@media (max-width:600px){.m{position:sticky;bottom:0}}"), [".m"]);
});

test("cosa c'è dopo la barra", () => {
  const barra = '<nav class="tabs"><button>Oggi</button><nav class="x"><a>y</a></nav></nav>';
  const ok = `<body><main></main>${barra}\n<!-- nota -->\n<dialog id="d"><p>x</p></dialog><div class="toast" role="status" hidden></div><input type="file" hidden><script>1</script></body>`;
  assert.equal(dopoLaBarra(ok, ".tabs"), null);
  const ko = `<body><main></main>\n${barra}\n<footer class="foot"><span>Versione 0.1.0</span></footer></body>`;
  assert.deepEqual(dopoLaBarra(ko, ".tabs"), { riga: 2, cosa: '<footer class="foot">' });
  assert.equal(dopoLaBarra('<div class="hills" aria-hidden="true"></div><div class="app"></div>', ".hills"), null, "decorazione, non barra");
  assert.equal(dopoLaBarra("<main></main>", ".tabs"), null, "barra assente");
  assert.equal(dopoLaBarra('<body><!--\n\n-->\n<nav class="tabs"><button>x</button></nav>\n<p>v</p></body>', ".tabs").riga, 4, "riga giusta dopo un commento su più righe");
  assert.ok(dopoLaBarra('<nav class="tabs"><button>x</button></nav><p aria-hidden="false">v</p>', ".tabs"), "aria-hidden=false si vede");
  assert.equal(dopoLaBarra('<nav class="tabs"><button>x</button></nav><p class="is-hidden" hidden>v</p>', ".tabs"), null);
  assert.ok(dopoLaBarra('<body><header><nav><a>m</a></nav></header><main></main><nav><button>x</button></nav><footer>v</footer></body>', "nav"), "solo il tag: l'ultimo nav");
  assert.equal(dopoLaBarra('<div class="tabs-item"><button>x</button></div><footer>v</footer>', ".tabs"), null, "tabs-item non è .tabs");
  assert.ok(dopoLaBarra('<nav class="x tabs y"><button>x</button></nav><footer>v</footer>', ".tabs"), "classe tra altre classi");
});

test("controllo di un'app: il caso della schermata (piè sotto le schede)", t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "af-barra-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(dir, "css"));
  fs.writeFileSync(path.join(dir, "css/style.css"), ".tabs { position: sticky; bottom: 0; }");
  fs.writeFileSync(path.join(dir, "index.html"), '<body><main></main>\n<nav class="tabs"><button>A</button></nav>\n<footer><span id="ver"></span></footer>\n</body>');
  const r = controlla(dir);
  assert.deepEqual(r.barre, [".tabs"]);
  assert.equal(r.problemi.length, 1);
  assert.equal(r.problemi[0].file, "index.html");
  fs.writeFileSync(path.join(dir, "index.html"), '<body><main></main>\n<nav class="tabs"><button>A</button></nav>\n</body>');
  assert.equal(controlla(dir).problemi.length, 0);
});

test("app in un file solo: CSS dentro <style>", t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "af-barra-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, "index.html"), '<style>.tb{position:fixed;bottom:0}</style><body><main></main><div class="tb"><button>A</button></div><small>v1</small></body>');
  assert.equal(controlla(dir).problemi.length, 1);
});

test("il modello con una barra vera: a posto, e col piè sotto no", () => {
  const html = fs.readFileSync(new URL("../template/pwa-statica/index.html", import.meta.url), "utf8");
  const BARRA = '<nav class="tabbar"><button type="button">A</button></nav>';
  const conBarra = html.replace("</main>\n", `</main>\n${BARRA}\n`), conPie = html.replace("</main>\n", `</main>\n${BARRA}\n<footer>v</footer>\n`);
  assert.notEqual(conBarra, html);
  assert.equal(dopoLaBarra(conBarra, ".tabbar"), null, "dopo la barra solo commenti, dialoghi e avvisi");
  assert.ok(dopoLaBarra(conPie, ".tabbar"));
});

test("il modello è a posto", () => {
  const r = controlla(new URL("../template/pwa-statica", import.meta.url).pathname);
  assert.deepEqual(r.problemi, []);
  assert.ok(r.barre.includes(".tabbar"), "il modello ha la barra in basso pronta");
});
