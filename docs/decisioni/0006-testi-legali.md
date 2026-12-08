# 0006. Testi legali sul modello di Kapibo, controllati da uno strumento
Stato: accettata
Data: 2026-12-08

## Contesto
Il proprietario ha chiesto se app-forge propone privacy, condizioni e rispetto del GDPR e delle norme degli altri paesi. Il modello aveva 4 sezioni di privacy e 4 di condizioni; Kapibo e Hoppy ne avevano di molto più complete; Turnotto, Ottoteca, Schiaccia PDF, Tako e Mochi non dicevano titolare, basi giuridiche, reclamo all'autorità e minori. Kapibo aveva un'email personale nel testo pubblico. Con la licenza PolyForm il modello scriveva comunque «licenza MIT».

## Decisione
- Modello con le 12 sezioni di privacy (GDPR art. 13) e 12 di condizioni di Kapibo, generali, con una **chiave di sezione** per ogni titolo (gli strumenti non dipendono dalla numerazione) e la licenza scelta da `nuova-app` (`__LICENZA__`).
- `tools/legale.mjs`: trova nel codice le funzioni che contano (cloud, IA, pubblicità, fotocamera, CDN, bambini, uso commerciale…) e controlla a parole chiave che i testi le dicano, con le norme che ognuna fa scattare. In `controlla-app` (R14) e nella riga di comando (`legale`).
- Skill `legale` con la tabella delle norme e le fonti; resta la skill `verifica-testi` per la verifica frase per frase.

## Conseguenze
**Perché uno strumento.** Le mancanze trovate nelle app erano sempre le stesse (titolare, basi giuridiche, conservazione, reclamo, minori, legge del consumatore, fornitori non nominati): un controllo ripetibile le trova in un secondo su 13 progetti, mentre leggerle a mano costa token e se ne perde qualcuna. È tarato sulle app vere (strumenti di sviluppo esclusi, chiavi legali dentro le lingue) e non sostituisce la verifica dei testi né un professionista.


**Limiti.** Controllo a parole chiave: dice cosa manca, non se una frase è giusta. Le norme cambiano (AI Act art. 50 dal 2 agosto 2026, direttiva 2024/2853 dall'8 dicembre 2026): date e soglie nella skill vanno ricontrollate quando servono per una decisione.
