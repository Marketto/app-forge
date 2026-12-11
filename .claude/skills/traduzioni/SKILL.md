---
name: traduzioni
description: Aggiungere o cambiare testi visibili e portarli in tutte le 42 lingue obbligatorie (R08), compresi i testi legali. Usala per «traduci».
---
# Traduzioni (R08)

1. Ogni testo visibile usa `t("area.chiave")`, anche `aria-label` e `title`. Frasi intere con segnaposto `{nome}`, niente pezzi concatenati.
2. Scrivi la chiave in italiano e inglese **con una patch** (fonte di verità: `en.json`):
   `node tools/i18n-merge.mjs - <<'EOF'` poi `{"en":{"area.chiave":"Text {n}"},"it":{"area.chiave":"Testo {n}"}}` e `EOF` (heredoc: gli apostrofi italiani non rompono il comando)
   (per togliere chiavi: `node tools/i18n-merge.mjs --remove k1 k2`).
3. Agente `traduttore` per le altre lingue: legge **solo** `node tools/i18n-check.mjs --todo` (ciò che manca, in inglese, già in forma di patch) e applica **un'unica patch** con `tools/i18n-merge.mjs`: niente file aperti uno per uno. `--todo` elenca anche le lingue che mancano del tutto (`_tutte`, con il testo inglese una volta in `_en`: traducilo a gruppi di lingue e metti ognuna come `"de": {…}` nella patch), e anche i testi inglesi **cambiati** rispetto all'ultimo commit (`--da <tag>` se sono già committati). Elenco obbligatorio: `LINGUE` in `js/i18n.js` (lingue europee + russo, cinese, giapponese, coreano, arabo = 42).
4. Testi legali: `--todo` e `i18n-merge` non li toccano. Per ogni lingua c'è un file `locales/legal/<lingua>.json` con la stessa struttura di `locales/legal/en.json` (blocchi `["h"|"p", "testo"]`): crealo o aggiornalo traducendo l'inglese, poi `node tools/legal-check.mjs --tutte`.
5. Non leggere le altre lingue per intero: `grep -n` sulla chiave.
6. Controlli: `node tools/i18n-check.mjs --tutte` e `node tools/legal-check.mjs --tutte` → «OK».
