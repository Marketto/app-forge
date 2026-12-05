// R08: ogni lingua in locales/ ha le stesse chiavi e gli stessi segnaposto {…} di en.json.
//   node tools/i18n-check.mjs          struttura delle lingue presenti
//   node tools/i18n-check.mjs --tutte  in più: devono esserci tutte le lingue di LINGUE (js/i18n.js)
//   node tools/i18n-check.mjs --todo   stampa ciò che manca come patch per tools/i18n-merge.mjs; le lingue assenti sono in
//                                      "_tutte" (codici) con il testo inglese una volta in "_en": tradotte, vanno come { "de": {…} },
//                                      con il testo inglese da tradurre; i testi inglesi CAMBIATI si trovano con git diff locales/en.json
import fs from "node:fs";
import { LINGUE } from "../js/i18n.js";
const dir = new URL("../locales/", import.meta.url);
const ref = JSON.parse(fs.readFileSync(new URL("en.json", dir), "utf8"));
const ph = s => (String(s).match(/\{\w+\}/g) || []).sort().join(",");
const present = fs.readdirSync(dir).filter(f => f.endsWith(".json")).map(f => f.slice(0, -5));
let bad = 0;
const TODO = process.argv.includes("--todo");
const say = m => { bad++; (TODO ? console.error : console.log)(m); }; // con --todo lo stdout è solo la patch
for (const code of present) {
  if (!LINGUE[code]) say(`${code}.json: lingua non in LINGUE (js/i18n.js)`);
  const d = JSON.parse(fs.readFileSync(new URL(`${code}.json`, dir), "utf8"));
  for (const k of Object.keys(ref)) {
    if (!(k in d)) say(`${code}.json: manca ${k}`);
    else if (ph(d[k]) !== ph(ref[k])) say(`${code}.json: segnaposto diversi in ${k}`);
  }
  for (const k of Object.keys(d)) if (!(k in ref)) say(`${code}.json: chiave in più ${k}`);
  // Una lingua quasi tutta uguale all'inglese non è tradotta (es. patch di --todo applicata senza tradurre).
  const keys = Object.keys(ref).filter(k => k in d && /\p{L}{3}/u.test(ref[k]));
  const same = keys.filter(k => d[k] === ref[k]).length;
  if (code !== "en" && keys.length >= 10 && same / keys.length > 0.5) say(`${code}.json: ${same} testi su ${keys.length} uguali all'inglese, da tradurre`);
}
if (process.argv.includes("--todo")) {
  const todo = {};
  for (const code of present.filter(c => c !== "en")) {
    const d = JSON.parse(fs.readFileSync(new URL(`${code}.json`, dir), "utf8"));
    for (const k of Object.keys(ref)) if (!(k in d) || ph(d[k]) !== ph(ref[k])) (todo[code] ||= {})[k] = ref[k];
  }
  // Le lingue che mancano del tutto: tutte le chiavi in inglese (tools/i18n-merge.mjs crea i file).
  // Lingue assenti: l'inglese una volta sola in "_en" e "_tutte" con i codici (niente 40 copie uguali, meno token).
  const absent = Object.keys(LINGUE).filter(c => !present.includes(c));
  if (absent.length) Object.assign(todo, { _tutte: absent, _en: ref });
  process.stdout.write(JSON.stringify(todo, null, 1) + "\n", () => process.exit(0)); // exit dopo lo svuotamento: l'output è grande
} else {
const missing = Object.keys(LINGUE).filter(c => !present.includes(c));
if (process.argv.includes("--tutte") && missing.length) say(`Lingue mancanti (${missing.length}/${Object.keys(LINGUE).length}): ${missing.join(" ")} → skill traduzioni`);
console.log(bad ? `Traduzioni: ${bad} problemi` : `Traduzioni OK (${present.length}/${Object.keys(LINGUE).length} lingue)`);
process.exit(bad ? 1 : 0);
}
