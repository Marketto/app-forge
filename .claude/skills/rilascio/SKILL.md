---
name: rilascio
description: Pubblicare una nuova versione di un'app su GitHub Pages e controllare che i telefoni la ricevano (R06, R13, R14, R20). Usala per «pubblica».
---
# Rilascio

1. Skill `verifica` tutta verde (nelle app dal modello `npm run verifica`; altrimenti `npm test` e `npm run check`).
2. Se cambiano dati trattati, servizi o condizioni, aggiorna prima `locales/legal/*` (R14).
3. Un comando fa tutta la versione: `npm run versione -- patch|minor|major --note "novità per chi usa l'app" [--passo id=#selettore]` (correzione = patch, funzione = minor, cambio grosso = major). Aggiorna `js/version.js`, `package.json`, `CHANGELOG.md`, `twa-manifest.json` (anche `appVersionCode`), il passo del wizard con `v` giusta (R13) e `POLICY_VERSION` se i testi legali sono cambiati (R14). Poi scrivi i testi che stampa sotto «Da fare a mano». Il tag e la release nascono da soli al deploy. App senza `tools/versione.mjs` (create prima): stessi posti a mano, `tests/version.test.mjs` controlla che coincidano.
4. Una voce in `docs/COMPLETATE.md` (cosa e perché); le scelte durature in `docs/decisioni/`.
5. Commit in italiano con autore **e committer** con l'indirizzo noreply di GitHub del proprietario, `<utente> <utente@users.noreply.github.com>` (`git config user.name <utente> && git config user.email <utente>@users.noreply.github.com`; `--author` da solo non basta) e le firme ammesse da `tools/commit-policy.json` (gli hook lo controllano); push su `main` (R20).
6. Attendi `pages.yml` (`gh run watch` se disponibile): blocca se mancano lingue o testi legali.
7. Controlla che `https://marketto.github.io/<repo>/sw.js` abbia la nuova versione (R06).
8. Funzione nuova importante → in app-forge `npm run schermate -- <id>` e push (skill `catalogo`).
