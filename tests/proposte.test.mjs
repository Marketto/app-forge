import { test } from "node:test";
import assert from "node:assert/strict";
import { creaPagina, validaSpec } from "../tools/proposte.mjs";

const base = { titolo: "T", proposte: [{ id: "P1", titolo: "Uno", dopo: { html: "<p>ok</p>" } }] };

test("spec: segnala gli errori utili", () => {
  assert.deepEqual(validaSpec(base), []);
  const e = validaSpec({ proposte: [{ id: "P 1" }, { id: "P2", titolo: "x", varianti: [{ id: "A" }] }] });
  assert.ok(e.some(x => /titolo/.test(x)) && e.some(x => /caratteri/.test(x)) && e.some(x => /varianti\[0\]/.test(x)), e.join("; "));
  assert.throws(() => creaPagina({ titolo: "x", proposte: [] }), /Spec non valida/);
});

test("pagina: dati incorporati senza poter chiudere lo script", () => {
  const html = creaPagina({ ...base, titolo: "</script><script>alert(1)</script>" });
  assert.equal((html.match(/<\/script>/g) || []).length, 2, "solo i due script della pagina");
  assert.match(html, /Genera ora/);
  assert.match(html, /name="viewport"/);
});

import { execFileSync } from "node:child_process";
import fs from "node:fs";
test("catalogo: leone, versione, Condividi e modalità d'uso", () => {
  execFileSync("node", ["tools/build-catalog.mjs"]);
  const html = fs.readFileSync("_site/index.html", "utf8");
  const v = JSON.parse(fs.readFileSync(".claude-plugin/plugin.json", "utf8")).version;
  assert.match(html, new RegExp(`v${v.replace(/\./g, "\\.")}`));
  assert.match(html, /aria-label="Condividi"/);
  assert.match(html, /class="m-body"/);
  assert.match(html, /<ul class="modes">/);
  assert.doesNotMatch(html, /<ol/);
  assert.match(fs.readFileSync("_site/favicon.svg", "utf8"), /<svg/);
});

test("alternative: «gruppo» con almeno 2 proposte, etichetta e un solo sì", () => {
  const alt = { titolo: "T", proposte: [
    { id: "P1", titolo: "Uno", gruppo: "struttura", dopo: { html: "<p>1</p>" } },
    { id: "P2", titolo: "Due", gruppo: "struttura", dopo: { html: "<p>2</p>" } }] };
  assert.deepEqual(validaSpec(alt), []);
  const sola = { titolo: "T", proposte: [{ id: "P1", titolo: "Uno", gruppo: "g", dopo: { html: "x" } }] };
  assert.ok(validaSpec(sola).some(x => /gruppo «g»/.test(x)));
  const html = creaPagina(alt);
  assert.match(html, /alternativa a /);
  assert.match(html, /Nessuna di queste/);
});

test("colori della pagina dalla spec, solo variabili e valori esadecimali", () => {
  const html = creaPagina({ ...base, colori: { chiaro: { "--accent": "#126a6a", "--x": "red;}" }, scuro: { "--accent": "#5fd1cc" } } });
  assert.match(html, /:root\{--accent:#126a6a\}/);
  assert.match(html, /prefers-color-scheme: dark\)\{:root\{--accent:#5fd1cc\}\}/);
  assert.doesNotMatch(html.split("</style>")[0], /red;/);
});

test("pagina: alternative in una sola domanda, gruppi validati", () => {
  const spec = { titolo: "G", gruppi: { pal: "Quale palette?" }, proposte: [
    { id: "P1", titolo: "A", gruppo: "pal", dopo: { testo: "a" } },
    { id: "P2", titolo: "B", gruppo: "pal", varianti: [{ id: "X", titolo: "x", dopo: { testo: "x" } }] }] };
  assert.deepEqual(validaSpec(spec), []);
  assert.ok(validaSpec({ titolo: "G", proposte: [{ id: "P1", titolo: "A", gruppo: "solo", dopo: { testo: "a" } }] }).some(e => /gruppo/.test(e)));
  const html = creaPagina(spec);
  assert.match(html, /groupCard/); assert.match(html, /Nessuna di queste/); assert.match(html, /prompt pronto/);
});

test("immagini locali incorporate da sole (img e src dentro html)", async () => {
  const { incorporaImmagini } = await import("../tools/proposte.mjs");
  const fs = await import("node:fs"), os = await import("node:os"), path = await import("node:path");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "af-img-"));
  fs.writeFileSync(path.join(dir, "a.png"), Buffer.from([137, 80, 78, 71]));
  const s = incorporaImmagini({ proposte: [{ dopo: { img: "a.png", html: `<img src="a.png"><img src="https://x/y.png">` } }] }, dir);
  assert.match(s.proposte[0].dopo.img, /^data:image\/png;base64,iVBORw==$/);
  assert.match(s.proposte[0].dopo.html, /src="data:image\/png;base64,iVBORw=="><img src="https:\/\/x\/y\.png">/);
  assert.throws(() => incorporaImmagini({ img: "manca.png" }, dir), /non trovata/);
  assert.throws(() => incorporaImmagini({ img: "../fuori.png" }, dir), /fuori dalla cartella/);
  assert.throws(() => incorporaImmagini({ img: "/etc/x.png" }, dir), /fuori dalla cartella/);
  const h = incorporaImmagini({ html: `<iframe src="demo.html"></iframe><img src="//cdn/x.png"><img src="a.png?v=2">` }, dir).html;
  assert.match(h, /^<iframe src="demo.html"><\/iframe><img src="\/\/cdn\/x.png"><img src="data:image\/png/);
  fs.rmSync(dir, { recursive: true, force: true });
});
