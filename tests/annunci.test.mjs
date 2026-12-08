// tools/annunci.mjs (skill pubblicita): regole dei punti, riquadri in index.html, CONFIG.ads e testi legali.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { distanza, giudica, inserisciSlot, configAds, leggiAds, legaleAds, piedeAds, slotId, applica, MIN_GAP } from "../tools/annunci.mjs";

const R = (left, top, right, bottom, extra = {}) => ({ left, top, right, bottom, ...extra });
const vp = { width: 390, height: 780 };

test("distanza tra rettangoli", () => {
  assert.equal(distanza(R(0, 0, 10, 10), R(20, 0, 30, 10)), 10);
  assert.equal(distanza(R(0, 0, 10, 10), R(5, 5, 15, 15)), 0);
});

test("giudica: controlli vicini, mascotte, poco contenuto, troppa pubblicità", () => {
  const ad = R(16, 300, 374, 424);
  assert.equal(giudica({ ad, controls: [R(16, 500, 100, 540, { nome: "Aggiungi" })], viewport: vp, testo: 300 }).ok, true);
  const vicino = giudica({ ad, controls: [R(16, 440, 100, 480, { nome: "Aggiungi" })], viewport: vp, testo: 300 });
  assert.equal(vicino.ok, false); assert.match(vicino.motivo, /16 px da «Aggiungi»/);
  const masc = giudica({ ad, controls: [R(100, 170, 250, 240, { nome: "Lilli", mascotte: true })], viewport: vp, testo: 300 });
  assert.equal(masc.ok, false, "la mascotte vuole 1,5 volte la distanza"); assert.match(masc.motivo, /mascotte/);
  assert.equal(giudica({ ad, controls: [], viewport: vp, testo: 20 }).ok, false);
  assert.equal(giudica({ ad: R(0, 0, 390, 400), controls: [], viewport: vp, testo: 300 }).ok, false);
  assert.ok(MIN_GAP >= 32);
});

test("slotId: dall'ancora, stabile", () => {
  assert.equal(slotId("#listCard"), "listcard");
  assert.equal(slotId(".hero"), "hero");
  assert.equal(slotId("</main>"), "fine");
});

test("inserisciSlot: <aside> accessibile prima dell'ancora (id, classe anche non prima) o in fondo a main, una volta sola", () => {
  const html = '<main id="main">\n  <section class="hero">x</section>\n  <section class="big card" id="listCard">y</section>\n</main>';
  const a = inserisciSlot(html, "#listCard", "listcard");
  assert.match(a, /<aside class="ad-slot" data-slot="listcard" data-i18n-aria="ads.label" aria-label="Pubblicità"><\/aside>\n {2}<section class="big card" id="listCard">/);
  assert.equal(inserisciSlot(a, "#listCard", "listcard"), a);
  assert.match(inserisciSlot(html, ".card", "card"), /data-slot="card"[^>]*><\/aside>\n {2}<section class="big card"/);
  assert.match(inserisciSlot(html, "</main>", "fine"), /data-slot="fine"[^>]*><\/aside>\n<\/main>/);
  assert.throws(() => inserisciSlot(html, "#manca", "x"), /non trovata/);
  assert.throws(() => inserisciSlot('<main>\n<div class="hero"><p class="card">a</p></div>\n<section class="card">b</section>\n</main>', ".card", "card"), /non unica/);
  assert.match(inserisciSlot('<main>\n<p data-id="x">a</p>\n<section id="x">b</section>\n</main>', "#x", "x"), /<\/aside>\n {2}<section id="x">/);
  assert.throws(() => inserisciSlot("<div></div>", "</main>", "fine"), /senza <\/main>/);
});

test("configAds: formato JS del modello e JSON di nuova-app; i numeri già messi restano", () => {
  for (const src of ['export const CONFIG = {\n  ads: null,             // commento\n};', 'export const CONFIG = {\n  "support": null,\n  "ads": null\n};']) {
    const out = configAds(src, { client: "ca-pub-1234567890123456", slots: ["listcard"], age: 1 });
    assert.match(out, /ads: \{"client":"ca-pub-1234567890123456","slots":\{"listcard":""\},"age":1\},/);
    const di2 = configAds(out.replace('"listcard":""', '"listcard":"111"'), { client: "ca-pub-1234567890123456", slots: ["fine"], age: 1 });
    assert.match(di2, /"slots":\{"fine":"","listcard":"111"\}/);
  }
  assert.throws(() => configAds("export const CONFIG = {};", { client: "x", slots: [] }), /senza la voce/);
  assert.throws(() => configAds("export const CONFIG = {\n  ads: {\n    client: 1\n  },\n};", { client: "x", slots: [] }), /riga sola/);
  assert.throws(() => configAds('export const CONFIG = {\n  ads: { client: "c", slots: { fine: "5" } },\n};', { client: "x", slots: [] }), /JSON valido/);
  const conCommento = 'export const CONFIG = {\n  ads: {"client":"ca-pub-1234567890123456","slots":{"fine":"5"},"age":1}, // es. {x}\n};';
  assert.deepEqual(leggiAds(conCommento), { client: "ca-pub-1234567890123456", slots: { fine: "5" }, age: 1 });
  assert.match(configAds(conCommento, { client: "ca-pub-1234567890123456", slots: ["altro"] }), /"slots":\{"altro":"","fine":"5"\},"age":1\}/);
});

test("legaleAds: riassunto, paragrafo 1 senza «non professionale», AdSense nei servizi esterni, revoca nei diritti (it/en), una volta sola", () => {
  for (const lang of ["it", "en"]) {
    const legal = JSON.parse(fs.readFileSync(`template/pwa-statica/locales/legal/${lang}.json`, "utf8"));
    const { legal: out, avvisi } = legaleAds(legal, lang);
    assert.deepEqual(avvisi, []);
    assert.ok(out.summary.some(s => s.includes("AdSense")));
    assert.ok(!out.summary.some(s => /non ci sono pubblicità|no ads/i.test(s)), "niente più «nessuna pubblicità»");
    assert.doesNotMatch(out.privacy[1][1], /professional|2016\/679/);
    assert.match(out.privacy[1][1], /\. (Lo|The) /);
    const i = out.privacy.findIndex(([, v]) => /^(L.app mostra|The app shows)/.test(v)), h = out.privacy.findIndex(b => b[0] === "h" && b[2] === "destinatari");
    assert.ok(i > h && h >= 0, "dentro i servizi esterni");
    for (const re of [/adssettings\.google\.com/, /aboutads\.info/, /(Fornitori|Vendors)/, /(revocare|withdraw)/]) assert.match(out.privacy[i][1], re);
    const h4 = out.privacy.findIndex(b => b[0] === "h" && b[2] === "diritti");
    assert.ok(out.privacy.slice(h4).some(([, v]) => /(Impostazioni privacy e cookie|Privacy and cookie settings)/.test(v)));
    assert.deepEqual(legaleAds(out, lang).legal, out);
    assert.match(legaleAds(legal, lang, { age: 1 }).legal.privacy.find(([, v]) => /^(L.app mostra|The app shows)/.test(v))[1], /(non sono personalizzati|not personalised)/);
  }
  const it0 = legaleAds(JSON.parse(fs.readFileSync("template/pwa-statica/locales/legal/it.json", "utf8")), "it").legal;
  const it1 = legaleAds(it0, "it", { age: 1 }).legal;
  assert.ok(it1.privacy.some(([, v]) => /non sono personalizzati/.test(v)) && !it1.privacy.some(([, v]) => /aboutads/.test(v)), "rilancio con --eta 1: testo per i minori");
  assert.equal(piedeAds({ "ui.privacy": "x" }, "it")["ui.privacy"], "I dati che inserisci restano su questo dispositivo.");
});

test("applica: controlli prima di scrivere, tutto o niente, rilancio senza perdite", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "af-ads-"));
  fs.cpSync("template/pwa-statica", dir, { recursive: true, filter: f => !/node_modules|\.git\b/.test(f) });
  const spec = path.join(dir, "spec.json");
  const scrivi = proposte => fs.writeFileSync(spec, JSON.stringify({ proposte }));
  const leggi = () => ["index.html", "js/config.js", "locales/legal/it.json"].map(n => fs.readFileSync(path.join(dir, n), "utf8"));
  const prima = leggi();
  scrivi([{ id: "listcard-telefono", punto: "listcard", ancora: "#listCard", esito: "si" }]);
  assert.throws(() => applica(dir, spec, "pub-123"), /--client/);
  assert.throws(() => applica(dir, spec, "ca-pub-1234567890123456", "5"), /--eta/);
  scrivi([{ id: "a", ancora: "#listCard", esito: "no" }]);
  assert.throws(() => applica(dir, spec, "ca-pub-1234567890123456"), /Nessun punto/);
  scrivi([{ id: "listcard-telefono", punto: "listcard", ancora: "#listCard", esito: "si" }, { id: "x", punto: "x", ancora: "#manca", esito: "si" }]);
  assert.throws(() => applica(dir, spec, "ca-pub-1234567890123456"), /non trovata/);
  assert.deepEqual(leggi(), prima, "nessun file scritto se qualcosa non va");
  const cfg0 = fs.readFileSync(path.join(dir, "js/config.js"), "utf8");
  fs.writeFileSync(path.join(dir, "js/config.js"), cfg0.replace(/^\s*ads:.*$/m, ""));
  scrivi([{ id: "listcard-telefono", punto: "listcard", ancora: "#listCard", esito: "si" }]);
  assert.throws(() => applica(dir, spec, "ca-pub-1234567890123456"), /senza la voce/);
  assert.equal(fs.readFileSync(path.join(dir, "index.html"), "utf8"), prima[0], "index.html non toccato se config.js non va");
  fs.writeFileSync(path.join(dir, "js/config.js"), cfg0);
  scrivi([{ id: "listcard-telefono", punto: "listcard", ancora: "#listCard", esito: "si" }, { id: "listcard-computer", punto: "listcard", ancora: "#listCard", esito: "si" }]);
  const r = applica(dir, spec, "ca-pub-1234567890123456");
  const [html, cfg, it] = leggi();
  assert.equal(html.match(/data-slot="listcard"/g).length, 1, "telefono e computer sono lo stesso punto");
  assert.match(cfg, /"slots":\{"listcard":""\}/);
  assert.match(it, /AdSense/);
  assert.ok(r.daFare.some(x => /ads\.txt.*pub-1234567890123456, DIRECT, f08c47fec0942fa0/.test(x)));
  assert.match(cfg, /"age":0/);
  fs.writeFileSync(path.join(dir, "js/config.js"), cfg.replace('"listcard":""', '"listcard":"222"').replace('"age":0', '"age":1'));
  scrivi([{ id: "fine-telefono", punto: "fine", ancora: "</main>", esito: "si" }]);
  applica(dir, spec, "ca-pub-1234567890123456");
  assert.match(fs.readFileSync(path.join(dir, "js/config.js"), "utf8"), /"slots":\{"fine":"","listcard":"222"\},"age":1/, "senza --eta resta l'età scelta");
  assert.match(fs.readFileSync(path.join(dir, "locales/legal/it.json"), "utf8"), /non sono personalizzati/, "e la privacy la segue");
  assert.equal(leggi()[2].match(/AdSense/g).length, it.match(/AdSense/g).length, "testi legali non duplicati");
  fs.rmSync(dir, { recursive: true, force: true });
});
