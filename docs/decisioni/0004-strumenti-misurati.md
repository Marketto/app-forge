# 0004. Passi meccanici in strumenti, scelti misurando
Stato: accettata
Data: 2026-12-05

## Contesto
Gli agenti eseguivano a mano passi deterministici (versione in più file, esiti delle proposte, controlli in fila) e leggevano output lunghi a ogni giro (`npm test`, `controlla-app`, `regole`). Due revisori indipendenti hanno proposto i candidati. Il proprietario ha chiesto di decidere con prove misurabili di qualità, tempo e token.

## Decisione
Un passo diventa uno strumento solo se le misure migliorano almeno una voce senza peggiorare la qualità.

Misure fatte (caratteri letti dall'agente, token ≈ caratteri / 3,5):

| Strumento | Prima | Dopo | Qualità |
|---|---|---|---|
| `npm test` con `tools/test-reporter.mjs` | 10.941 car. (app-forge, 52 test), 5.022 (app) | 317 e 160 | i falliti escono con nome, riga, motivo e diff; anche suite, hook e file che non si caricano |
| `controlla-app` solo ⚠️/❔ (`--tutto` per tutto) | 3.272 car.; MCP 7.862 | 676; MCP 656 | stessi problemi trovati |
| `regole R08 R14` (CLI e MCP `codici`) | 22.260 car. | 3.091 | senza codici: tutto, come prima |
| `proposte-esiti` (CLI `esiti`, MCP `proposte_esiti`) | lettura della spec: 398.360 car. (3.980 se piccola) | 203 (287) | andata e ritorno con la pagina vera nel test del browser |
| `plugin-versione` in `npm test` (osserva skill, agenti, comandi, `tools/`, modello) | 6 dei 32 commit che toccavano il plugin (su 53) senza versione nuova | blocco automatico | — |
| `npm run verifica` nel modello | `npm run check` si fermava al 1° errore: 1 problema su un'app nuova | 4 problemi + 2 «NON ESEGUITO» dichiarati | niente falsi «tutto verde» |
| `npm run versione` nel modello: prova A/B, 2 agenti haiku per variante, stesso compito, giudice automatico (11 controlli) | 92.454 token, 30,5 chiamate, 47 s | 89.729 token (−3%, nel rumore), 18,5 chiamate (−39%), 32 s (−32%) | 11/11 in tutte e quattro le prove |

Il secondo giro di revisione ha trovato che alcuni output accorciati nascondevano informazioni (⚠️/❔ di `controlla-app` dentro `verifica`, diff tagliati, suite fallite, sotto-punti delle regole, esiti sbagliati con «: SÌ» nel titolo): corretti, ognuno con il suo test. Lezione: un output più corto va provato anche sui casi di fallimento.

Altri controlli nati dalla revisione: `docs-check` legge anche i comandi nei blocchi di codice (`node tools/…`, `npm run …`); `i18n-check --todo` vede i testi inglesi cambiati (`--da`); `tests/sw.test.mjs` copre tutto `js/`, `css/`, `fonts/`; il test di `nuova-app` ora fallisce davvero se i test dell'app falliscono (`NODE_TEST_CONTEXT`).

## Conseguenze
- Nelle prove A/B la maggior parte dei token è fissa (istruzioni e contesto dell'agente): gli strumenti fanno risparmiare soprattutto chiamate, tempo ed errori, e token quando evitano di leggere file o output grandi.
- Prima di trasformare altro in strumento (o accorciare skill e regole) si misura allo stesso modo: compito ripetibile, stesso modello, almeno 2 prove per variante, giudice automatico o revisore alla cieca.
- Rimandati, da misurare quando servono: `legal-check --todo`, `catalogo.mjs`, attesa del deploy (`online`), `nuova-app --avvia`, testi più corti in AGENTS e regole-app (serve una valutazione alla cieca della qualità), copie delle skill nelle app.
