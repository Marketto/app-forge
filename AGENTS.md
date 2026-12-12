# app-forge — guida per agenti (Claude, Codex, Cursor, Copilot, Gemini…)

Fabbrica di app con regole comuni, per qualsiasi progetto: crea app nuove, migliora quelle esistenti, revisiona progetti, tiene il catalogo del proprietario. Ciò che dipende dal proprietario (autore, sue app, catalogo, da dove copiare) sta solo in `profilo/` (`profilo/README.md`).
Lingua di lavoro: italiano semplice, tono conciso. Identificatori del codice in inglese.

## Regole
- **Regole comuni R00–R21: fonte unica `.claude/skills/regole-app/SKILL.md`**, da leggere prima di creare, modificare o verificare un'app (esempi in `docs/CONVENZIONI.md`). Le regole scritte nel CLAUDE.md/AGENTS.md di un'app vincono.
- **Verifica, non indovinare**: prima si controlla (codice, test, browser, documentazione), altrimenti si dice «non verificato» e si chiede il dato.
- **Chiedi prima di costruire e di cambiare**: domande a scelta per ciò che è del proprietario; le alternative grafiche sempre nella pagina di proposte (R00, skill `proposte`); correzioni a progetti esistenti solo dopo l'elenco a caselle confermato.
- **Decisioni tecniche misurate** (qualità, tempo, token): `docs/decisioni/0004-strumenti-misurati.md`. Prima di rifare una scelta o indagare: `docs/decisioni/`, `docs/CASISTICA.md`.
- **Solo lettura** se la richiesta lo dice.
- **Pulizia**: file temporanei, report, schermate e copie di prova li cancella a fine attività chi li ha creati (agente, skill o strumento), quando non servono più; restano solo gli archivi voluti (`docs/proposte/`, `docs/decisioni/`). Vale anche per le soluzioni agentiche che app-forge crea o revisiona (skill `agentica`, su proposta e conferma).

## Router
| Se la richiesta parla di… | Skill | Agente | Modello · effort |
|---|---|---|---|
| nuova app, «fammi un'app che…» | `nuova-app` | `architetto` → gli altri | opus · high |
| migliorare un'app esistente, «cosa manca?» | `migliora-app` | `architetto` per cambi grossi | sonnet · medium |
| portare una funzione da un progetto a un altro | `porta-funzione` | — | sonnet · medium |
| interfaccia, funzione nuova, palette, mascotte, qualsiasi alternativa grafica | `proposte` | `architetto` / `ui-kawaii` + `revisore` | opus · high |
| realizzare mascotte, icone e stile già scelti | `mascotte-e-icone` | `ui-kawaii` | sonnet · medium |
| verificare o correggere mascotte e personaggi, «l'icona taglia la mascotte» | `verifica-mascotte` | `ui-kawaii` | sonnet · medium |
| solo se chiesti: icona cloud, pubblicità, Play Store | `icona-cloud`, `pubblicita`, `android` | `ui-kawaii` / `rilascio` | sonnet · medium |
| testi, traduzioni, nuova lingua | `traduzioni` | `traduttore` | sonnet · low |
| bug, errore | `indaga-bug` | — | sonnet · medium |
| schermata con un problema, «quel pulsante lì» | `dottore-app`, `segna-punto` | `ui-kawaii` se è grafica | sonnet · medium |
| privacy, condizioni, norme; testi contro il codice | `legale`, `verifica-testi` | `verificatore-testi` | opus · high |
| soluzione agentica, router, skill, «consuma troppi token» | `agentica` | — | sonnet · medium |
| lavoro lungo con molte attività | `avanzamento` | — | — |
| test, «funziona?», prima del push | `verifica` | `collaudatore` | haiku · low |
| versione, pubblicazione; catalogo del proprietario | `rilascio`, `catalogo` | `rilascio` | haiku · low |
| revisione del progetto | `revisione` | `revisore` + `revisore-correttezza` (2 giri) | opus · high |
| richiesta ambigua | — | `router` | haiku · low |

Skill in `.claude/skills/<nome>/SKILL.md`, agenti in `.claude/agents/<nome>.md`, comandi rapidi in `.claude/commands/`. Altri agenti (non Claude Code): leggi quei file e seguili, ignorando `model`/`effort`. Una riga o un controllo noto: fallo direttamente.

## Mappa
```
tools/          uno strumento per compito (uso in testa al file), test in tests/; cli.mjs e mcp-server.mjs li espongono
template/pwa-statica/   modello di app che rispetta R00–R21 (sua mappa: template/pwa-statica/docs/MAPPA.md)
profilo/        facoltativo: apps.json (autore, app, catalogo), APP.md (da dove copiare), site/ (pagina del catalogo)
docs/           CONVENZIONI, MODALITA (modi d'uso), CASISTICA, COMPLETATE, decisioni/
.claude-plugin/ plugin e marketplace di Claude Code · .github/workflows/ catalogo e schermate
```

## Comandi
```bash
npm test                                  # test, catalogo, privacy, documenti, versione del plugin
node tools/controlla-app.mjs ../<app>     # cosa manca a un'app
node tools/agentica.mjs misura --app .    # token che entrano in ogni sessione
npm run nuova-app -- --id x --nome "X" --mascotte Nome --animale volpe --colore "#ffd6a5" [--autore utente]
```
