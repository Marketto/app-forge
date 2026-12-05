@AGENTS.md

## Solo per Claude Code
- Il plugin `app-forge` (attivo da `.claude/settings.json`) aggiunge le skill `app-forge:*`, gli agenti `revisore` e `revisore-correttezza` (skill `revisione`) e gli strumenti MCP di app-forge.
- Gli hook in `.claude/settings.json` lanciano da soli i controlli (`tools/hooks/`): se uno blocca, correggi il problema che riporta, non aggirarlo.
- Prima di dire che un lavoro è finito esegui `npm test` e riporta il risultato.
