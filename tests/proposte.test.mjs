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

test("esiti: NON DECISA, gruppo senza scelta, proposta inesistente", async () => {
  const { applicaEsiti, leggiRisposta } = await import("../tools/proposte-esiti.mjs");
  const spec = { id: "x", proposte: [{ id: "P1", titolo: "A" }, { id: "P2", titolo: "B", gruppo: "g" }, { id: "P3", titolo: "C", gruppo: "g" }] };
  const msg = applicaEsiti(spec, "1. [P1] A: NON DECISA\n2. [g] Quale?: NESSUNA, RIPROVA\n   Prova invece: più colori\n");
  assert.equal(spec.proposte[0].esito, undefined);
  assert.deepEqual(spec.proposte.slice(1).map(p => [p.esito, p.nota]), [["riprova", "più colori"], ["riprova", "più colori"]]);
  assert.match(msg, /Da realizzare: niente/);
  assert.throws(() => applicaEsiti(spec, "1. [P9] Z: SÌ"), /P9 non trovata/);
  assert.throws(() => applicaEsiti(spec, "testo qualsiasi"), /Nessuna risposta/);
  assert.equal(leggiRisposta("1. [P1] Titolo: con due punti: SÌ — variante «V» (B)").righe[0].variante, "B");
});

test("esiti: l'esito si legge a fine riga (titoli con «: SÌ»), gruppo non deciso, note su più righe", async () => {
  const { applicaEsiti } = await import("../tools/proposte-esiti.mjs");
  const t = "1. [P1] Mostra: SÌ o NO: SCARTA\n2. [pal] Quale palette?: NON DECISA\n3. [P4] X: SÌ — variante «Rosa » chiaro» (B)\n4. [g2] Q: SÌ a [P5] Uno: due — variante «V» (C) (le altre: no)\nMigliorie: più grande\n\nNote generali: uno\ndue";
  const spec = { id: "s", proposte: [{ id: "P1", titolo: "Mostra: SÌ o NO" }, { id: "P2", titolo: "a", gruppo: "pal", esito: "si" }, { id: "P3", titolo: "b", gruppo: "pal" },
    { id: "P4", titolo: "X" }, { id: "P5", titolo: "Uno: due", gruppo: "g2" }, { id: "P6", titolo: "z", gruppo: "g2" }] };
  applicaEsiti(spec, t);
  assert.deepEqual(spec.proposte.map(p => [p.id, p.esito ?? null, p.variante ?? null, p.nota ?? null]), [
    ["P1", "scarta", null, null], ["P2", null, null, null], ["P3", null, null, null], ["P4", "si", "B", null], ["P5", "si", "C", "più grande"], ["P6", "scarta", null, null]]);
  assert.equal(spec.noteGenerali, "uno\ndue");
});
