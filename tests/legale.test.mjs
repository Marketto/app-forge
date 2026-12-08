// tools/legale.mjs: funzioni dell'app che contano per la privacy e controllo dei testi legali.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { rileva, testiLegali, controlla, norme, leggiApp } from "../tools/legale.mjs";

const T = "template/pwa-statica/locales/legal/";
const modello = { it: fs.readFileSync(T + "it.json", "utf8"), en: fs.readFileSync(T + "en.json", "utf8") };
const pulito = s => s.replace(/\[(da adattare|to adapt|Aggiungi|Add)[^\]]*\]/g, "");
const cosa = r => r.map(x => x.cosa).join("\n");

test("il modello copre il GDPR art. 13 e le condizioni: dopo l'adattamento nessun ⚠️", () => {
  const r = controlla({ it: pulito(modello.it), en: pulito(modello.en) }, rileva({}), {});
  assert.deepEqual(r.filter(x => x.livello === "⚠️"), []);
  assert.deepEqual(r, [], "anche UK, Svizzera e Brasile sono citati");
  assert.match(cosa(controlla(modello, rileva({}), {})), /non ancora adattate/, "le parti […] vanno riscritte");
});

test("un testo minimo segnala ciò che manca, con le norme giuste", () => {
  const r = controlla({ it: "Privacy. I dati restano sul dispositivo. Lo sviluppatore non è responsabile di nulla." }, rileva({}), {});
  for (const re of [/titolare/, /basi giuridiche/, /Per quanto tempo/, /reclamo/, /Trasferimenti/, /Minori/, /dolo, colpa grave/, /consumatore/]) assert.match(cosa(r), re);
});

test("funzioni trovate nel codice (non negli strumenti di sviluppo) e fornitori da nominare", () => {
  const files = {
    "js/app.js": 'fetch("https://api.anthropic.com/v1/messages"); fetch("https://api.dropboxapi.com/2/files")',
    "tools/check.py": "android.permission.CAMERA",
    "js/config.js": 'export const CONFIG = { goatcounter: "miaapp", ads: {"client":"ca-pub-1234567890123456","slots":{},"age":1} };',
    "locales/it.json": '{ "home.title": "Ciao" }',
  };
  const f = rileva(files);
  assert.equal(f.ia, true); assert.equal(f.cloud, true); assert.equal(f.statistiche, true); assert.equal(f.pubblicita, true);
  assert.equal(f.bambini, true, "età degli annunci 1 = app per bambini"); assert.equal(f.commerciale, true, "con la pubblicità è uso commerciale");
  assert.equal(f.fotocamera, false, "tools/ non conta");
  const r = cosa(controlla({ it: pulito(modello.it) }, f, files));
  for (const re of [/Anthropic: usato dall'app ma non nominato/, /Dropbox: usato/, /AI Act art\. 50/, /IA: quale servizio/, /AdSense/, /COPPA/, /2024\/2853/]) assert.match(r, re);
  assert.match(cosa(controlla({ it: "Privacy breve." }, f, {})), /genitore/, "senza sezione sui minori: consenso dei genitori");
  assert.ok(norme(f).some(n => /AI Act/.test(n)) && norme(f).some(n => /2024\/2853/.test(n)) && norme(f).some(n => /COPPA/.test(n)));
});

test("email personale e testi nelle lingue con chiavi legali", () => {
  const finta = ["mario.rossi", "gmail.com"].join("@"); // costruita qui: nel repo non ci sono indirizzi
  const files = { "locales/legal/it.json": `{"p":"Scrivimi a ${finta}"}`, "i18n/en.js": 'legalPrivacy: "Privacy notice",\n  hello: "Hi"' };
  const t = testiLegali(files);
  assert.match(t.it, /gmail/); assert.match(t.en, /Privacy notice/); assert.doesNotMatch(t.en, /Hi"/);
  assert.match(cosa(controlla(t, rileva(files), files)), /Email personale/);
});

test("leggiApp salta dipendenze e test", () => {
  const f = leggiApp("template/pwa-statica");
  assert.ok(f["js/app.js"]); assert.ok(!Object.keys(f).some(k => /^(node_modules|tests)\//.test(k)));
});
