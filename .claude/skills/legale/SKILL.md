---
name: legale
description: Privacy, condizioni d'uso e norme dei paesi in cui l'app può essere usata (GDPR, ePrivacy, UK, Svizzera, Brasile, minori, AI Act, pubblicità, uso commerciale). Usala alla creazione di un'app, quando una funzione tocca dati, rete, cloud, IA, fotocamera o pubblicità, prima di pubblicare su uno store, e per «la privacy è a posto?».
---

# Testi legali e norme (R14)

Non è un parere legale. App-forge scrive testi di buon livello e controlla che dicano il vero; per un uso commerciale (pubblicità, licenza a pagamento, store) i testi vanno fatti rivedere da un professionista, e lo si dice al proprietario.

## Da dove si parte
- **Modello**: `template/pwa-statica/locales/legal/{it,en}.json`, sul livello di Kapibo (la più completa tra le app): 12 sezioni di privacy (GDPR art. 13) e 12 di condizioni. Ogni titolo ha una **chiave di sezione** (terzo elemento: `titolare`, `dati`, `dove`, `finalita`, `destinatari`, `trasferimenti`, `conservazione`, `diritti`, `obbligo`, `sicurezza`, `minori`, `modifiche`; condizioni: `oggetto`, `licenza`, `uso`, `consulenza`, `servizi`, `copie`, `disponibilita`, `garanzie`, `responsabilita`, `modifiche`, `legge`, `contatti`). Gli strumenti trovano le sezioni per chiave: non toglierle.
- Le parti `[da adattare …]` si riscrivono con ciò che fa l'app (`legal-check --tutte` e `legale controlla` le bloccano).
- **Contatto**: la pagina delle segnalazioni del repo, mai un'email personale (R14, R20).

## Passi
1. **Profilo**: `node ${CLAUDE_PLUGIN_ROOT}/tools/legale.mjs profilo --app .` → funzioni che contano (statistiche, cloud, IA, pubblicità, fotocamera, microfono, posizione, rete locale, CDN, Google Fonts, Android, bambini, uso commerciale) e norme che fanno scattare. `--bambini` se l'app è per bambini, `--commerciale` se c'è un ricavo.
2. **Scrivi o adatta** le sezioni toccate, in it e en, partendo dal modello e da `docs/APP.md` (come l'hanno fatto le altre app). Per ogni servizio esterno: chi è, cosa riceve, perché (base giuridica), dove (trasferimenti), per quanto, come si spegne.
3. **Controlla**: `node ${CLAUDE_PLUGIN_ROOT}/tools/legale.mjs controlla --app .` (⚠️ = manca o contraddice il codice, ❔ = da valutare). Poi skill `verifica-testi`: ogni frase contro il codice.
4. **Versione**: `POLICY_VERSION` più alta (gli utenti riaccettano), poi skill `traduzioni` per le altre lingue nello stesso commit (`legal-check --tutte`).

## Norme e cosa chiedono (fonti verificate il 2026-12-08)
| Quando | Cosa | Nei testi |
|---|---|---|
| Sempre (utenti UE) | GDPR art. 13: titolare e contatto, finalità e basi giuridiche, destinatari, trasferimenti, conservazione, diritti, reclamo all'autorità | sezioni del modello |
| Sempre | ePrivacy 2002/58/CE art. 5(3): la memoria del dispositivo strettamente necessaria non chiede consenso; statistiche e pubblicità sì | `dove`, `finalita` |
| Sempre | Condizioni: niente esclusione per dolo, colpa grave e danni alla persona (art. 1229 c.c.); al consumatore restano le norme del suo paese e il suo giudice (art. 66-bis Codice del consumo) | `responsabilita`, `legge` |
| Utenti fuori UE | UK GDPR, nLPD svizzera, LGPD brasiliana: diritti equivalenti; un'informativa di livello GDPR li copre | una frase in `diritti` |
| Minori | GDPR art. 8: età del consenso digitale tra 13 e 16 anni secondo il paese, in Italia 14; app rivolte a bambini sotto i 13 anni negli Stati Uniti: COPPA | `minori`; niente statistiche né annunci personalizzati (`--eta 1`) |
| IA (chat, testi o immagini generati) | AI Act art. 50, in vigore dal 2 agosto 2026: dire chiaramente che si usa un'IA; i contenuti generati vanno marcati (art. 50(2), per i sistemi già sul mercato dal 2 dicembre 2026) | avviso nell'interfaccia vicino alla funzione + `destinatari`, `trasferimenti`, `consulenza` |
| Pubblicità | Regolamento AdSense, consenso TCF in EEA/UK/CH | skill `pubblicita` |
| Uso commerciale | Direttiva (UE) 2024/2853 sui prodotti difettosi, per i prodotti messi sul mercato dopo l'8 dicembre 2026: comprende il software; esclude solo il software libero fornito fuori da un'attività commerciale | far rivedere `responsabilita` |
| California | CCPA/CPRA solo sopra soglie (es. ricavi annui oltre 26.625.000 $): per un'app di un singolo sviluppatore di solito non si applica | niente, salvo crescita |
| Google Play / App Store | La sezione Sicurezza dei dati (o le etichette Apple) deve dire le stesse cose della privacy, con link pubblico all'informativa | skill `android` |

Fonti: [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj), [direttiva 2024/2853](https://eur-lex.europa.eu/eli/dir/2024/2853/oj), [AI Act](https://eur-lex.europa.eu/eli/reg/2024/1689/oj) (art. 50, Digital Omnibus 2026), Codice privacy italiano art. 2-quinquies (14 anni), [GoatCounter privacy](https://www.goatcounter.com/help/privacy). Se una data o una soglia serve per una decisione, ricontrollala: queste norme cambiano.

## Visto nelle altre app (dicembre 2026)
- **Kapibo**: il riferimento per la privacy (basi giuridiche, trasferimenti, conservazione, reclamo, decisioni automatizzate) e per le condizioni (nessuna consulenza, copie, legge e foro del consumatore). Da correggere: email personale nel testo.
- **Hoppy**: buono anche per app native e rete locale (sideloading, componenti di terzi).
- **Turnotto, Ottoteca, Schiaccia PDF, Tako, Mochi**: privacy brevi senza titolare, basi giuridiche, reclamo e minori → `legale controlla` sull'app, poi skill `migliora-app`.
