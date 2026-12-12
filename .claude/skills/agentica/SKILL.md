---
name: agentica
description: Impostare o migliorare guida, router, skill e agenti di un progetto: massima resa, pochi token. Usala per «ottimizza gli agenti», nuovi progetti.
---
# Soluzione agentica: massima resa, pochi token

> **Percorsi**: `tools/` e `docs/decisioni/` sono nella radice di app-forge (`${CLAUDE_PLUGIN_ROOT}` se usi il plugin).

**Nessuna modifica senza conferma**: prima misura e piano, poi l'elenco a caselle, poi solo le voci scelte.

## Cosa rende
1. **Poco in ogni sessione**: la guida (AGENTS.md, con CLAUDE.md = `@AGENTS.md` + note solo per Claude) sta sotto i ~2500 token: scopo in due righe, regole non negoziabili, router, mappa, comandi. Il resto in skill e `docs/`, letti solo quando servono.
2. **Router**: una riga per area, «se la richiesta parla di… → skill → agente → modello · effort → come verificare». L'agente sceglie senza leggere tutte le skill.
3. **Skill brevi**: description di una frase, «cosa fa + Usala per…» con le parole tipiche delle richieste; nel corpo i passi; tabelle ed esempi in file accanto, letti a richiesta. Una fonte sola per ogni regola, altrove un rimando.
4. **Agenti con il modello giusto**: haiku per comandi e controlli fissi, sonnet per scrivere codice e testi, opus per architettura e verifiche severe; strumenti in sola lettura per chi revisiona.
5. **Strumenti invece di letture**: ciò che si decide con una regola diventa uno script con output corto (una riga se va bene, solo gli errori se no) e un test; mappa del codice file → funzioni (`docs/MAPPA.md`, generata) e la regola «`grep -n`, poi leggi solo le righe utili».
6. **Niente letture inutili**: `permissions.deny` in `.claude/settings.json` per `vendor/`, file generati, segreti; hook per i controlli automatici; comandi rapidi (`/verifica`, `/bug`).
7. **Pulizia**: la guida dice che file temporanei, report, schermate e prove li cancella a fine attività chi li ha creati (agente, skill, strumento, test), tranne gli archivi voluti; ogni skill o agente che li crea lo ripete nei suoi passi.
8. **Niente doppioni**: una skill locale uguale a quella del plugin app-forge attivo entra due volte nel contesto e invecchia; tienila solo se l'app la cambia.

## Passi
1. **Misura**: `node ${CLAUDE_PLUGIN_ROOT}/tools/agentica.mjs misura --app .` (token in ogni sessione, voce per voce) e `… controlla --app .` (⚠️ da correggere, ❔ da valutare). Leggi solo guida, router e frontmatter, non le skill intere.
2. **Piano**: tabella problema → correzione → token risparmiati (stima) → rischio. Per un progetto nuovo: struttura del modello (`template/pwa-statica`: AGENTS.md, CLAUDE.md, mappa, hook, test-reporter) adattata allo stack; per altri stack stessa struttura, con nel router una colonna «come si verifica» per area.
3. **Conferma**: elenco a caselle, una voce per correzione.
4. **Applica** solo le voci scelte, nell'ordine: percorsi sbagliati → router → guida più corta → skill e agenti → strumenti e mappa → permessi e hook.
5. **Rimisura e prova**: tabella prima/dopo dei token; 3–5 richieste tipiche passate al router devono finire sulla riga giusta. Se cambi uno strumento o un flusso, misura qualità, tempo e token (decisione 0004).
6. **Chiudi**: `agentica controlla` senza ⚠️, test dell'app, commit (e rilascio solo se cambia l'app pubblicata).
