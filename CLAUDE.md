@AGENTS.md

## Solo per Claude Code
- Skill e agenti si caricano da `.claude/`: usa la tabella del router sopra.
- Strumenti in questa cartella (gli stessi del server MCP del plugin): `node tools/cli.mjs app|mascotte|regole`, `docs/APP.md`, `node tools/nuova-app.mjs`, `node tools/controlla-app.mjs`, `node tools/attiva-plugin.mjs`, `node tools/proposte.mjs`, `node tools/icona-cloud.mjs`, `node tools/segna.mjs`, `node tools/docs-check.mjs`.
- Dopo modifiche a `tools/proposte.mjs`: `npm run test:browser` (serve Chrome: `CHROMIUM_PATH=…`); `npm test` li salta.
- Prima di dire che un lavoro è finito esegui `npm test` e riporta il risultato.
- Cambi ad agenti, skill o MCP: alza `version` in `.claude-plugin/plugin.json` e lancia `claude plugin validate .`.
