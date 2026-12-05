// Comportamento vero della pagina delle proposte in Chrome (saltato se il browser non c'è).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { creaPagina } from "../tools/proposte.mjs";

let chromium = null;
try { ({ chromium } = await import("playwright")); } catch {}
const launch = async () => { try { return await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}); } catch { return null; } };
const browser = chromium ? await launch() : null;
const skip = browser ? false : "serve Playwright con Chrome (CHROMIUM_PATH)";

const spec = { id: "prova", titolo: "Prova", gruppi: { pal: "Quale palette?" }, proposte: [
  { id: "P1", titolo: "Mascotte", varianti: [{ id: "A", titolo: "Volpe", dopo: { testo: "volpe" } }, { id: "B", titolo: "Gatto", dopo: { testo: "gatto" } }] },
  { id: "P2", titolo: "Pastello", gruppo: "pal", varianti: [{ id: "X", titolo: "Rosa", dopo: { testo: "rosa" } }, { id: "Y", titolo: "Menta", dopo: { testo: "menta" } }] },
  { id: "P3", titolo: "Vivace", gruppo: "pal", dopo: { testo: "vivace" } },
  { id: "P4", titolo: "Extra", facoltativa: true, dopo: { testo: "extra" } }] };
const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "af-prop-")), "p.html");
fs.writeFileSync(file, creaPagina(spec));

test("una scelta = un radio group; prompt automatico; ricarica; stato vecchio", { skip }, async () => {
  const ctx = await browser.newContext(); const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto("file://" + file);
  assert.deepEqual((await p.$$eval("input[type=radio]", l => [...new Set(l.map(i => i.name))])).sort(), ["c-P1", "c-P4", "g-pal"]);
  for (const i of await p.locator('input[name="g-pal"]').all()) await i.check();
  assert.equal(await p.locator('input[name="g-pal"]:checked').count(), 1, "una sola palette");
  assert.equal(await p.isVisible("#out"), false, "manca P1: niente prompt");
  await p.check('input[name="g-pal"] >> nth=1');           // P2 variante Menta
  await p.check('input[name="c-P1"] >> nth=0');            // Volpe
  assert.equal(await p.isVisible("#out"), true, "prompt automatico");
  assert.match(await p.inputValue("#out"), /SÌ a \[P2\] Pastello — variante «Menta»/);
  assert.match(await p.textContent("#p-P2 .view h3"), /Menta/, "la scheda mostra la variante scelta");
  await p.fill("#general", "tono caldo");
  assert.match(await p.inputValue("#out"), /Note generali: tono caldo/);
  await p.reload();
  assert.equal(await p.isVisible("#out"), true, "dopo la ricarica resta pronto");
  assert.equal(await p.getAttribute('#p-P2 [aria-label="Varianti"] button >> nth=1', "aria-pressed"), "true", "pulsante della variante scelta acceso");
  // stato vecchio («mod», voce non oggetto, sì per proposta in un gruppo)
  await p.evaluate(() => localStorage.setItem("proposte:prova", JSON.stringify({ P1: { scelta: "mod", variante: "B", nota: "più grande" }, P4: "si", P3: { scelta: "si" } })));
  await p.reload();
  assert.equal(await p.isChecked('input[name="c-P1"] >> nth=1'), true, "«mod» diventa sì");
  assert.match(await p.inputValue("#out"), /\[P1\] Mascotte: SÌ — variante «Gatto»[^]*Migliorie: più grande[^]*SÌ a \[P3\]/);
  await p.check('input[name="c-P4"][value="si"]');
  assert.match(await p.inputValue("#out"), /\[P4\] Extra: SÌ/);
  await p.click("#reset"); await p.click("#reset"); await p.waitForLoadState();
  assert.equal(await p.locator("input[type=radio]:checked").count(), 0, "Ricomincia cancella le scelte");
  assert.equal(await p.isVisible("#out"), false);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test("solo scelte facoltative: niente messaggio prima di una scelta", { skip }, async () => {
  const f = file.replace("p.html", "f.html");
  fs.writeFileSync(f, creaPagina({ id: "fac", titolo: "F", proposte: [{ id: "P1", titolo: "A", facoltativa: true, dopo: { testo: "a" } }] }));
  const p = await browser.newPage(); await p.goto("file://" + f);
  assert.equal(await p.locator(".toast").count(), 0);
  assert.equal(await p.isVisible("#out"), false, "niente prompt pronto con zero scelte");
  await p.check('input[name="c-P1"][value="si"]');
  assert.equal(await p.isVisible("#out"), true);
  await p.close();
});

test.after(async () => { await browser?.close(); fs.rmSync(path.dirname(file), { recursive: true, force: true }); });

test("andata e ritorno: il prompt della pagina si rilegge negli esiti della spec", { skip }, async () => {
  const { applicaEsiti } = await import("../tools/proposte-esiti.mjs");
  const ctx = await browser.newContext(); const p = await ctx.newPage();
  await p.goto("file://" + file);
  await p.evaluate(() => localStorage.setItem("proposte:prova", JSON.stringify({ P1: { scelta: "no", nota: "un riccio" }, "g:pal": { scelta: "si", prop: "P2", variante: "Y", nota: "più chiara" }, P4: { scelta: "no" } })));
  await p.reload();
  const out = await p.inputValue("#out");
  const s = structuredClone(spec), msg = applicaEsiti(s, out);
  const e = Object.fromEntries(s.proposte.map(x => [x.id, [x.esito, x.variante, x.nota]]));
  assert.deepEqual(e, { P1: ["riprova", undefined, "un riccio"], P2: ["si", "Y", "più chiara"], P3: ["scarta", undefined, undefined], P4: ["scarta", undefined, undefined] }, out);
  assert.match(msg, /Da riproporre[^]*\[P1\]/);
  // Gruppo non deciso con «Genera ora» (mancano scelte): la risposta si legge lo stesso.
  await p.evaluate(() => localStorage.setItem("proposte:prova", JSON.stringify({ P1: { scelta: "si", variante: "A" } })));
  await p.reload(); await p.click("#gen");
  const s2 = structuredClone(spec); applicaEsiti(s2, await p.inputValue("#out"));
  assert.deepEqual(s2.proposte.map(x => x.esito ?? null), ["si", null, null, null]);
  await ctx.close();
});
