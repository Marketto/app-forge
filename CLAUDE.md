@AGENTS.md

## Solo per Claude Code
- Skill e agenti si caricano da `.claude/`: usa la tabella del router sopra.
- Strumenti: in questa cartella usa direttamente `node tools/<nome>.mjs` (gli stessi del server MCP `app-forge` del plugin: `elenco_app`, `mascotte_usate`, `regole`, `da_dove_copiare`, `nuova_app`, `controlla_app`, `attiva_plugin`, `proposte`).
- Prima di dire che un lavoro è finito esegui `npm test` e riporta il risultato.
- Cambi ad agenti, skill o MCP: alza `version` in `.claude-plugin/plugin.json` e lancia `claude plugin validate .`.
