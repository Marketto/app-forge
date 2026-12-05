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
