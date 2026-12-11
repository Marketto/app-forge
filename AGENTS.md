# app-forge — guida per agenti (Claude, Codex, Cursor, Copilot, Gemini…)

Fabbrica di app con regole comuni, per qualsiasi progetto. Serve a quattro cose:
1. **Creare una nuova app** con le stesse regole delle app già fatte (skill `nuova-app`).
2. **Migliorare le app esistenti** con le stesse regole (skill `migliora-app`, `porta-funzione`).
3. **Revisionare un progetto** in 2 giri con due revisori indipendenti in parallelo (skill `revisione`).
4. **Tenere aggiornato il catalogo** del proprietario su GitHub Pages (skill `catalogo`, solo con il profilo).

Ciò che dipende dal proprietario (autore, sue app, catalogo, da dove copiare) sta solo in `profilo/` (`profilo/README.md`); il resto non cita app specifiche.

Lingua di lavoro: italiano semplice. Tono conciso. Identificatori del codice in inglese.

## Regole (R00–R21)
**Verifica, non indovinare**: niente ipotesi presentate come cause o fatti; prima si controlla (codice, test, browser, documentazione, prova), altrimenti si dice «non verificato» e si chiede il dato che manca.
**Decisioni tecniche misurate** (strumento o skill, testi più corti, flussi): prove ripetibili di qualità, tempo e token, metodo in `docs/decisioni/0004-strumenti-misurati.md`.
**Solo lettura**: se la richiesta dice «solo lettura», «solo elenco», «non modificare», niente scritture nel repo (nemmeno documenti); il risultato va solo nel messaggio.
**Prima di rifare una scelta o indagare un problema**: `docs/decisioni/` e `docs/CASISTICA.md`.
**Fonte unica: `.claude/skills/regole-app/SKILL.md`. Leggila sempre prima di creare, modificare o verificare un'app.** Dettagli ed esempi in `docs/CONVENZIONI.md`.
In breve:
- **Chiedi prima di costruire** (domande a scelta): mascotte sì/no e quale (R01), musica sì/no (R16), salvataggio cloud se ha senso (R18), regola sulle firme dei commit (R20), licenza (libera o solo non commerciale), sostegno o niente.
- **Modifiche UI e funzioni nuove**: analisi → revisione → pagina di proposte prima/dopo (skill `proposte`) → si realizza solo ciò che è scelto nel prompt di risposta.
- **R00 Scelte grafiche in pagina**: palette, varianti di interfaccia, mascotte, icone, stili si propongono **sempre** con la pagina HTML della skill `proposte` (varianti a scelta, prompt di risposta), mai solo a parole o con domande nel testo.
- **Aspetto**: mascotte kawaii anni '90/2000 animata e interattiva con frasi motivazionali (R01–R02), icone in font con simboli standard (R03), icona app su sfondo che esalta la mascotte (R04).
- **Sempre**: installabile (R05), offline con aggiornamenti automatici (R06), versione e Condividi visibili (R07), 42 lingue (R08), WCAG AA (R09), temi chiaro/scuro/alto contrasto/daltonici (R10), responsive e allineata (R11), semplice (R12), wizard con focus (R13), aggiornamenti solo delle parti toccate senza ricaricare né perdere scorrimento e focus, tastiera del telefono che non resta aperta (R21), privacy e condizioni con scarico di responsabilità (R14), statistiche anonime con consenso (R15).
- **Se serve**: lavoro in background (R17); con un servizio cloud, se richiesta, l'icona per registrare l'app: scatola isometrica + mascotte che esce (skill `icona-cloud`).
- **Codice e lavoro**: moduli piccoli e testati, riuso delle funzioni di altre app (R19); niente server né dati personali nel repo, consegna con push (R20).

## Router — da richiesta a skill/agente

| Se la richiesta parla di… | Skill | Agente | Modello · effort |
|---|---|---|---|
| nuova app, idea, «fammi un'app che…» | `nuova-app` | `architetto` (piano) → poi gli altri | opus · high |
| migliorare un'app esistente, «cosa manca a…», allinearla alle regole | `migliora-app` | `architetto` solo per cambi grossi | sonnet · medium |
| portare una funzione da un'app a un'altra | `porta-funzione` | — | sonnet · medium |
| modifica dell'interfaccia, funzione nuova, palette, mascotte o qualsiasi alternativa grafica | `proposte` (pagina prima/dopo da scegliere) | `architetto` / `ui-kawaii` + `revisore` | opus · high |
| realizzare mascotte, icone e stile già scelti nella pagina di proposte | `mascotte-e-icone` | `ui-kawaii` | sonnet · medium |
| verificare o correggere mascotte e personaggi di un'app, «l'icona taglia la mascotte» | `verifica-mascotte` | `ui-kawaii` | sonnet · medium |
| icona per registrare l'app presso un servizio cloud (R18, solo se richiesta) | `icona-cloud` | `ui-kawaii` | sonnet · medium |
| pubblicità, AdSense, «metti gli annunci» (solo se chiesta) | `pubblicita` (punti con mockup nella pagina di proposte) | `ui-kawaii` | sonnet · medium |
| testi, traduzioni, nuova lingua | `traduzioni` (patch unica) | `traduttore` | sonnet · low |
| bug, «non funziona», errore | `indaga-bug` | — | sonnet · medium |
| schermata con un problema («guarda qui») | `dottore-app` | `ui-kawaii` se è grafica | sonnet · medium |
| «quel pulsante lì», indicare un punto sull'immagine | `segna-punto` | — | sonnet · low |
| privacy, condizioni, GDPR e norme dei paesi, «la privacy è a posto?» | `legale` | — | sonnet · medium |
| privacy, condizioni o testi da verificare contro il codice | `verifica-testi` | `verificatore-testi` | opus · high |
| app su Android / Play Store (solo se chiesto) | `android` | `rilascio` | sonnet · medium |
| soluzione agentica (guida, router, skill, agenti, strumenti), «consuma troppi token» | `agentica` | — | sonnet · medium |
| lavoro lungo con molte attività | `avanzamento` | — | — |
| test, «funziona?», controllo prima del push | `verifica` | `collaudatore` | haiku · low |
| versione, pubblicazione, deploy | `rilascio` | `rilascio` | haiku · low |
| aggiungere/aggiornare un'app nel catalogo, schermate | `catalogo` | — | haiku · low |
| revisione del progetto, «controlla che sia tutto coerente» | `revisione` | `revisore` + `revisore-correttezza` in parallelo (2 giri) | opus · high |
| richiesta ambigua o su più aree | — | `router` | haiku · low |

Skill in `.claude/skills/<nome>/SKILL.md`, agenti in `.claude/agents/<nome>.md`, comandi rapidi (`/funzione`, `/traduci`, `/verifica`, `/bug`) in `.claude/commands/`.
**Agenti diversi da Claude Code**: le skill e gli agenti sono normali file Markdown. Quando la tabella indica una skill, leggi quel file e seguilo; quando indica un agente, segui le istruzioni del suo file (ignora i campi `model`/`effort`).
Una riga di modifica o un controllo noto: fallo direttamente, senza agenti.

## Mappa
```
profilo/                 profilo del proprietario, facoltativo: apps.json (autore, app, catalogo), APP.md (da dove copiare),
                         site/ (pagina del catalogo); tools/profilo.mjs lo legge, APP_FORGE_PROFILO per un altro
tools/build-catalog.mjs  genera _site/ (pagina del catalogo), nessuna dipendenza
tools/screenshots.mjs    aggiorna icone e schermate aprendo le app online (Playwright)
tools/nuova-app.mjs      crea una nuova app dal modello in template/pwa-statica
tools/privacy-check.mjs  blocca dati sensibili
tools/controlla-app.mjs  controllo veloce di un'app rispetto a R00–R21 (di base solo ⚠️ e ❔; --tutto)
tools/regole.mjs         regole R00–R21 a pezzi (regole R08 R14), anche da CLI e MCP
tools/attiva-plugin.mjs  attiva il plugin in un repo esistente
tools/proposte.mjs       pagina HTML delle proposte (prima/dopo, scelta, commenti, prompt di risposta; immagini locali incorporate)
tools/proposte-esiti.mjs esiti del prompt di risposta scritti nella spec, senza leggerla
tools/legale.mjs         privacy, condizioni e norme: funzioni dell'app che contano (profilo) e testi che le dicono (controlla)
tools/mascotte.mjs       mascotte e icone di un'app: criteri, profilo, controlli (cerchio, icona vecchia), foglio PNG
tools/agentica.mjs       soluzione agentica: token in ogni sessione e controlli (router, skill, agenti, doppioni)
tools/annunci.mjs        pubblicità AdSense: punti misurati con mockup (proponi) e riquadri solo dove approvati (applica)
tools/segna.mjs          pagina per indicare un punto disegnando su un'immagine (skill segna-punto)
tools/docs-check.mjs     percorsi e comandi sbagliati nei documenti per gli agenti (in npm test; eccezioni in tools/docs-check.ignore)
tools/plugin-versione.mjs versione del plugin: blocca i cambi senza versione nuova (npm test); patch|minor|major la alza
tools/test-reporter.mjs  output corto di node --test (una riga se tutto passa); copia identica nel modello
tools/icona-cloud.mjs    icona per registrare un'app presso un servizio cloud (varianti di colore, poi quella scelta)
tools/box-icon.mjs       disegno dell'icona cloud e colori proposti (funzioni pure)
tools/cli.mjs            riga di comando (npx github:Marketto/app-forge …)
tools/mcp-server.mjs     server MCP (strumenti per qualsiasi client)
template/pwa-statica/    modello di app che rispetta R00–R21 (temi, wizard, legale, statistiche, font di icone, audit UI,
                         hook automatici, mappa del codice, audio misurato, tag automatici)
docs/                    CONVENZIONI (regole comuni), MODALITA (tutti i modi d'uso),
                         CASISTICA (problemi già risolti), COMPLETATE (fatto e perché), decisioni/ (scelte durature)
.github/workflows/       pages.yml (catalogo), schermate.yml (app nuove subito, tutte ogni lunedì)
.claude-plugin/          plugin e marketplace di Claude Code
```

## Comandi
```bash
npm test                                   # test degli strumenti + build catalogo + privacy + documenti + versione del plugin
npm run catalogo                           # rigenera _site/
npm run serve                              # catalogo su http://localhost:8080
npm run schermate [-- <id> | --mancanti]   # icone e schermate dalle app online
node tools/controlla-app.mjs ../<app>      # cosa manca a un'app esistente
node tools/attiva-plugin.mjs ../<app>      # attiva il plugin in quel repo
node tools/proposte.mjs <spec.json> --app ../<app>   # pagina delle proposte da scegliere (R00)
npm run nuova-app -- --id x --nome "X" --mascotte Nome --animale volpe --colore "#ffd6a5" --categoria Casa
```
