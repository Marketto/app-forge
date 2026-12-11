# App esistenti: da dove copiare

Quando serve una soluzione già fatta, prendila da qui invece di riscriverla. Molte sono già nel modello `template/pwa-statica` (vedi la tabella per regola in `docs/CONVENZIONI.md`): partire da lì è la scelta più semplice.

| Serve… | Copia da | File |
|---|---|---|
| Service worker con versione e moduli pesanti | Kapibo | `sw.js`, `.github/workflows/pages.yml` |
| Consenso privacy/condizioni con versione | Kapibo | `js/legal.js`, `locales/legal/` |
| Tour di benvenuto e novità per versione | Kapibo, Lunibù | `js/tour.js`, `src/data/tour.js` |
| Controllo dati sensibili | Kapibo, Lunibù | `tools/privacy-check.mjs`, `npm run check:secrets` |
| Controllo traduzioni in 39 lingue | Turnotto, Schiaccia PDF | `tools/i18n-check.mjs`, `tools/check-i18n.mjs` |
| Font di icone da SVG | Turnotto, Kapibo, Ottoteca | `npm run icons`, `tools/build-icons.py` |
| Kit della mascotte (occhi a strati, stati, soft/cel, mini) | modello di app-forge | `js/mascot-kit.js`, `js/mascot.js`, `css/mascot.css` |
| Mascotte viva (sguardo, tocco, carezza, abbraccio, eventi) | modello di app-forge (origine: Ottoteca `app/js/otto.js`) | `js/mascot-live.js`, `js/mascot-fx.js` |
| Mascotte da una fonte unica | Schiaccia PDF, Printopus | `tools/mascot.mjs`, `tools/mascot/takotta.py` |
| OCR e PDF nel browser | Schiaccia PDF (Kapibo lo riusa dallo stesso dominio) | `motore.js`, `vendor/` |
| Sincronizzazione Dropbox / Google Drive | Kapibo, Mochi Spesa | `js/sync/` (Kapibo), `js/dropbox.js` (Mochi) |
| Icona per registrare l'app presso un servizio cloud | Mochi Spesa, Tako Maker, app-forge | `branding/app-icon-iso.svg` (Mochi), `tools/mascot/branding/` (Tako), `tools/icona-cloud.mjs` (app-forge, per tutte) |
| Lazy load di moduli | Hari Hari Puzzle | `src/games/catalog.js` |
| Export Excel | Turnotto | sezione `EXCEL` di `app/app.js` |
| Agente AI dentro l'app (Claude API) | Printopus | `src/agent/`, `src/agent/config.ts` |
| Contenuti con fonti verificate | Lunibù | `content/`, agente `evidence-verifier` |
| Wizard con focus che non si sfalsa | modello di app-forge | `js/tour.js`: `place()`, `topBars()`, `track()` |
| Lavoro con app nascosta o schermo spento | Schiaccia PDF (già nel modello: `js/background.js`) | `sfondo.js`, `bgAsk`/`bgBegin`/`bgEnd` in `index.html` |
| Musica e suoni WebAudio | Hari Hari Puzzle, Lunibù | `src/core/fx.js`, `src/lib/audio/` |
| Build Android (TWA/APK) | Hari Hari Puzzle | skill `android-release` |
| App desktop native + release | SuriClean, Hoppy | `release.yml` |
| Statistiche anonime con consenso | Hari Hari Puzzle | `src/core/usage.js` (GoatCounter) |

## Mascotte già usate
Sempre da `catalog/apps.json` (campo `mascotte.animale`), oppure `npx github:Marketto/app-forge mascotte`.

## Regole comuni: dove le hanno già fatte le app
Colonna tolta da `docs/CONVENZIONI.md` (app-forge resta generico): esempi nelle app del proprietario.

| Regola | Esempio nelle app |
|---|---|
| R00 Scelte grafiche in pagina | `docs/proposte/` di app-forge (pagina del leone) |
| R01 Mascotte kawaii animata, curata (volumi, riflessi, ombre, dettagli) e con movimenti fluidi | Hari Hari Puzzle (Hari: occhi a strati, stati, stile soft), Ottoteca `app/js/otto.js` (Otto: stile cel, gesti, effetti), Sumi Note `js/mascot.js` (gradienti, parti sfalsate) |
| R02 Mascotte interattiva | Kapibo `cheer.js`, Ottoteca |
| R03 Icone in font | Kapibo `tools/build-font.mjs`, Turnotto `tools/build-icons.py` |
| R04 Icona dell'app | **Ottoteca** `tools/icons.mjs` (riferimento: proporzioni e gradiente), Printopus `tools/mascot/takotta.py` |
| R05 Installabile | Kapibo (scheda «Installa») |
| R06 Offline e aggiornamenti | Kapibo `sw.js` |
| R07 Versione e Condividi | Kapibo (riga in alto) |
| R08 42 lingue | Kapibo `locales/` (42), Turnotto e Schiaccia PDF (39) |
| R09 Accessibilità | Turnotto `tools/ui-audit.mjs` |
| R10 Temi | — (nuovo) |
| R11 Responsive | Turnotto |
| R12 Semplice | Hari Hari Puzzle |
| R13 Wizard | Kapibo `js/tour.js`, Lunibù `src/data/tour.js` |
| R14 Privacy e condizioni | Kapibo `locales/legal/` (testi più completi), Hoppy (testi in Markdown nel suo repo, app native), Lunibù (verificatore indipendente), Tako Maker (licenze) |
| R15 Statistiche anonime | Hari Hari Puzzle `src/core/usage.js` |
| R16 Musica | Hari Hari Puzzle `src/core/fx.js`, Lunibù `src/lib/audio/` (skill audio-loudness) |
| R17 Background | Schiaccia PDF `sfondo.js` (R-APP-05…08, 23); Kapibo lo richiama da `/pdf-tiny-tools/sfondo.js` |
| R18 Dati e cloud | Kapibo `js/sync/` (Dropbox, Google Drive), Mochi Spesa `js/dropbox.js` e `branding/app-icon-iso.svg`, Tako Maker `backup-icon.svg` |
| R19 Codice | Hari `*-logic.js` (oracolo indipendente), Printopus `src/core` |
| R20 Repo e consegna | tutte; Lunibù (hook), graphic-adventure-remasterer (guardia), Hari (versioni), Schiaccia PDF (tag) |
| R21 Aggiornamenti in pagina e tastiera | — (nuovo; Kapibo ricostruisce `main` a ogni azione) |
| Documenti di lavoro | Kapibo (mappa), Hoppy (decisioni, documenti verificati), AvocadoBook (casistica), Tako Maker (completate), Turnotto (patch delle lingue) |
