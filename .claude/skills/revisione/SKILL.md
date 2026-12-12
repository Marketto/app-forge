---
name: revisione
description: Revisione completa con due revisori indipendenti, in 2 giri. Usala per «revisiona il progetto».
---
# Revisione in 2 giri, con due revisori in parallelo

> Questa skill porta con sé tutto quello che serve: revisore, regole R00–R22 e controllo automatico.
> Funziona con il plugin (`/app-forge:revisione`) e anche senza, letta da https://raw.githubusercontent.com/Marketto/app-forge/main/.claude/skills/revisione/SKILL.md
> Le regole del progetto (il suo CLAUDE.md/AGENTS.md) vincono su quelle comuni.

## Cosa usa (non serve indicarlo nel prompt)
| Cosa | Con il plugin | Senza plugin |
|---|---|---|
| Revisore regole e struttura | agente `revisore` | sottoagente su opus con le istruzioni di https://raw.githubusercontent.com/Marketto/app-forge/main/.claude/agents/revisore.md |
| Revisore correttezza | agente `revisore-correttezza` | sottoagente su opus con le istruzioni di https://raw.githubusercontent.com/Marketto/app-forge/main/.claude/agents/revisore-correttezza.md |
| Regole R00–R22 (solo per le app) | skill `regole-app` | https://raw.githubusercontent.com/Marketto/app-forge/main/.claude/skills/regole-app/SKILL.md |
| Controllo automatico (solo per le app) | `node ${CLAUDE_PLUGIN_ROOT}/tools/controlla-app.mjs .` | `npx -y github:Marketto/app-forge controlla` |

Passa ai revisori il link o il testo delle regole: i sottoagenti non le caricano da soli.
**Se è una richiesta di sola lettura** («solo elenco», «non modificare»): fai solo i giri di revisione e consegna la tabella, senza scrivere nel repo (regola «Solo lettura» in AGENTS.md).

## Prima
- `git status`: se ci sono modifiche non salvate, chiedi se includerle.
- Finestre (R22): `node ${CLAUDE_PLUGIN_ROOT}/tools/finestre.mjs --app .`; per più app un rapporto interattivo da mostrare al proprietario: `finestre.mjs rapporto --app <a> --app <b> --out <file.html>` (pubblicalo come pagina privata, poi cancella il file locale).
- Annota i comandi di test del progetto e lanciali una volta (base di partenza).

## Giro 1 e giro 2 (stesso procedimento)
1. Lancia **insieme e in modo indipendente** i due revisori (opus, contesto nuovo, non modificano file; vedi la tabella sopra). A ciascuno dai solo: cartella, regole, comandi di test e, al giro 2, l'elenco delle correzioni del giro 1 da controllare. **Non** dargli le tue conclusioni né i risultati dei test: devono trovarli da soli.
2. Unisci le due tabelle (stesso punto = una riga) e **verifica ogni punto** leggendo il codice: scarta i falsi allarmi (scrivi perché).
3. **Applica** i punti verificati e «sicuri»: errori, incoerenze, documentazione, duplicazioni, ottimizzazioni senza effetti visibili. Una modifica piccola per punto.
4. Punti «chiedere» (cambiano comportamento visibile, struttura o scelte): **non applicarli**, mettili in elenco per il proprietario.
5. Rilancia i test: se qualcosa si rompe, correggi o annulla quella modifica.
6. Un commit per giro: «Revisione giro N: …». Push solo se le regole del progetto lo prevedono o se il proprietario lo chiede.

## Alla fine
Riepilogo breve:
- tabella: trovati / corretti / scartati (falsi allarmi) / da decidere, per giro e per revisore;
- se la revisione ha deciso qualcosa di importante, una voce in `docs/decisioni/`; i problemi nuovi risolti in `docs/CASISTICA.md`;
- le decisioni per il proprietario, ognuna in una riga con la tua raccomandazione (usa AskUserQuestion se c'è);
- risultato dei test prima e dopo.
