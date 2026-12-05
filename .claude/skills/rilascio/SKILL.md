---
name: rilascio
description: Pubblicare una nuova versione di un'app su GitHub Pages e controllare che i telefoni la ricevano (R06, R13, R14, R20).
---
# Rilascio

1. Skill `verifica` tutta verde (`npm test` e `npm run check`).
2. Aggiorna `APP_VERSION` in `js/version.js` (correzione = terza cifra, funzione = seconda, cambio grosso = prima), `version` in `package.json` (e `appVersionName` in `twa-manifest.json` se c'è l'app Android) e la voce in cima a `CHANGELOG.md`: `tests/version.test.mjs` controlla che coincidano. Il tag `vX.Y.Z` e la release su GitHub nascono da soli al deploy: non crearli a mano.
3. Funzione nuova visibile → passo in `js/tour.js` con `v` = nuova versione (R13).
4. Cambio di dati trattati, servizi o condizioni → aggiorna `locales/legal/*` e `POLICY_VERSION` in `js/legal.js`: gli utenti riaccettano (R14).
5. Una voce in `docs/COMPLETATE.md` (cosa e perché); le scelte durature in `docs/decisioni/`.
6. Commit in italiano con autore **e committer** `Marketto <Marketto@users.noreply.github.com>` (`git config user.name Marketto && git config user.email Marketto@users.noreply.github.com`; `--author` da solo non basta) e le firme ammesse da `tools/commit-policy.json` (gli hook lo controllano); push su `main` (R20).
7. Attendi `pages.yml` (`gh run watch` se disponibile): blocca se mancano lingue o testi legali.
8. Controlla che `https://marketto.github.io/<repo>/sw.js` abbia la nuova versione (R06).
9. Funzione nuova importante → in app-forge `npm run schermate -- <id>` e push (skill `catalogo`).
