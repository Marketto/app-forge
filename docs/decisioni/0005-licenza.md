# 0005. Licenza: gratis solo per uso non commerciale
Stato: accettata
Data: 2026-12-06

## Contesto
app-forge era sotto MIT, che permette a chiunque anche l'uso commerciale. Il proprietario vuole che sia gratis solo per progetti non a scopo di lucro, e che per il resto lo si contatti. La GPL non basta: permette l'uso commerciale e non ammette limiti in più.

## Decisione
- app-forge passa alla **PolyForm Noncommercial 1.0.0** (testo ufficiale SPDX in `tools/licenze/`), con le righe `Required Notice:` in cima a `LICENSE` (copyright e contatto: le issue del repo). I fork sono ammessi solo per scopi non commerciali, devono portare con sé licenza e avvisi e non possono ri-licenziare il codice.
- Le app nuove: la licenza è una domanda della skill `nuova-app` (`--licenza mit|polyform-nc`, anche nello strumento MCP). Il modello resta MIT di base.

## Conseguenze
- Le versioni pubblicate con MIT (fino al commit `7b9cb5a`) restano MIT per chi le ha: la protezione vale da questa versione in poi.
- Non è una licenza approvata dall'OSI: alcune aziende o piattaforme possono evitarla.
- Far valere la licenza spetta al proprietario; per usi commerciali importanti serve un parere legale.
