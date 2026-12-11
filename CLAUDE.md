@AGENTS.md

## Solo per Claude Code
- Prima di dire che un lavoro è finito: `npm test`, e riporta il risultato. Dopo modifiche a `tools/proposte.mjs` anche `npm run test:browser` (serve Chrome, `CHROMIUM_PATH=…`).
- Cambi ad agenti, skill, comandi, `tools/` o modello: `node tools/plugin-versione.mjs patch|minor|major` (`npm test` blocca se manca).
