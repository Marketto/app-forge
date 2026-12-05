---
name: android
description: Pubblicare un'app anche su Android (Play Store) come TWA dalla PWA già online, solo se il proprietario lo chiede. Usala per «mettila sul Play Store», «fammi l'APK».
---
# Android (TWA) — solo su richiesta

Prima: l'app deve essere installabile (R05), con icone 192/512 e maskable, e funzionare offline (R06).

1. `npm i -g @bubblewrap/cli` (serve JDK e Android SDK: Bubblewrap li propone al primo avvio).
2. `bubblewrap init --manifest https://<utente>.github.io/<app>/manifest.webmanifest` → crea `twa-manifest.json` (id del pacchetto, nome, colori). `appVersionName` = `APP_VERSION` (il test `tests/version.test.mjs` lo controlla).
3. `bubblewrap build` → `app-release-signed.apk` e `app-release-bundle.aab`. **La chiave di firma non va mai nel repo** (privacy-check blocca `.jks`, `.keystore`, `.p12`, `.pfx`, `.key`, `key.properties`; se `.gitignore` non li esclude ancora, aggiungili): resta sul PC del proprietario, con una copia sicura.
4. Pubblica `.well-known/assetlinks.json` con l'impronta SHA-256 della chiave (`bubblewrap fingerprint`), copiato in `_site/` da `pages.yml`: senza, l'app mostra la barra dell'indirizzo.
5. Controlli: Lighthouse «installabile», prova in modalità aereo dopo il primo avvio, icona maskable non tagliata, tema chiaro e scuro.
6. Play Console (lo fa il proprietario): scheda, schermate (riusa quelle del catalogo), privacy (link alla pagina dell'app), classificazione dei contenuti. Ogni nuova versione: `npm run versione -- …` (alza anche `appVersionCode`), `bubblewrap build`, carica l'AAB.
7. Annota la scelta in `docs/decisioni/` e i passi del proprietario in `docs/ANDROID.md`.
