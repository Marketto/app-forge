---
name: traduzioni
description: Aggiungere o cambiare testi visibili e portarli in tutte le 42 lingue obbligatorie (R08), compresi i testi legali.
---
# Traduzioni (R08)

1. Ogni testo visibile usa `t("area.chiave")`, anche `aria-label` e `title`. Frasi intere con segnaposto `{nome}`, niente pezzi concatenati.
2. Scrivi la chiave in italiano e inglese **con una patch** (fonte di verità: `en.json`):
   `echo '{"en":{"area.chiave":"Text {n}"},"it":{"area.chiave":"Testo {n}"}}' > /tmp/p.json && node tools/i18n-merge.mjs /tmp/p.json`
   (per togliere chiavi: `node tools/i18n-merge.mjs --remove k1 k2`).
3. Agente `traduttore` per le altre lingue: legge **solo** `node tools/i18n-check.mjs --todo` (ciò che manca, in inglese, già in forma di patch) e applica **un'unica patch** con `tools/i18n-merge.mjs`: niente file aperti uno per uno. `--todo` contiene anche le lingue che mancano del tutto (tutte le chiavi), mentre i testi inglesi **cambiati** non li vede: elencali con `git diff locales/en.json` e mettili nella stessa patch. Elenco obbligatorio: `LINGUE` in `js/i18n.js` (lingue europee + russo, cinese, giapponese, coreano, arabo = 42).
4. Testi legali: stessa cosa per `locales/legal/<lingua>.json` (stessa struttura dell'inglese).
5. Non leggere le altre lingue per intero: `grep -n` sulla chiave.
6. Controlli: `node tools/i18n-check.mjs --tutte` e `node tools/legal-check.mjs --tutte` → «OK».
