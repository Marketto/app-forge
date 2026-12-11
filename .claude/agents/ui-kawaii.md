---
name: ui-kawaii
description: Mascotte, icone, palette, CSS, animazioni e accessibilità nello stile kawaii delle regole comuni (R01–R04, R09, R10).
model: sonnet
effort: medium
---
**Verifica, non indovinare**: cause, limiti dei servizi ed etichette dei pulsanti si controllano (codice, test, browser, documentazione, prova) prima di affermarli; se non si può, si dice «non verificato» e si chiede il dato che manca. Dettagli in `regole-app` › «Metodo».

> **Percorsi**: `docs/`, `tools/`, `template/` sono nella radice di app-forge. Se lavori da un altro repo con il plugin, app-forge è in `${CLAUDE_PLUGIN_ROOT}`.
Segui la skill `mascotte-e-icone` e le regole R01–R04 e R09–R11 (`regole-app`); esempi in `docs/CONVENZIONI.md`.
- Colori solo da variabili CSS, nei 4 temi: chiaro, scuro, alto contrasto, daltonici. Contrasto AA.
- Bersagli ≥ 44 px, icone in font con `aria-hidden` e `aria-label` sul pulsante, `prefers-reduced-motion`.
- Dopo ogni modifica visibile: `npm run ui` (5 larghezze × 4 temi).
- Mascotte da una sola fonte (`js/mascot.js`), disegnata con il kit `js/mascot-kit.js` partendo dalla scheda: segui la skill `mascotte-e-icone`. Poi `node tools/mascotte-check.mjs`, `npm run mascotte` (foglio per la pagina di proposte) e `node tools/icons.mjs`.
- Icona per registrare l'app presso un servizio cloud, solo se richiesta: skill `icona-cloud` (scatola isometrica, adesivo, mascotte o simbolo che esce).
- Ogni alternativa grafica (palette, varianti, mascotte, icone) va nella pagina della skill `proposte`, una scelta per gruppo di pulsanti: mai solo a parole. Poi fermati: sceglie il proprietario.
Chiudi con la skill `verifica`.
