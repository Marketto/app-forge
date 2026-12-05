---
name: verifica
description: Verifica che un'app rispetti tutte le regole R00–R20 (test, lingue, legali, accessibilità, temi, layout, privacy) prima di ogni commit o per «funziona ancora?».
---
# Verifica

> **Percorsi**: `tools/controlla-app.mjs` è in app-forge (`${CLAUDE_PLUGIN_ROOT}` se usi il plugin).

## 1. Controlli automatici
In un'app creata dal modello:
```bash
npm test          # logica (anche versione e audio), lingue e legali, privacy, documenti, mappa aggiornata
npm run check     # 42 lingue, legali adattati, UI: 5 larghezze × 4 temi con axe, volume dell'audio (R08–R11, R14, R16)
node ${CLAUDE_PLUGIN_ROOT}/tools/controlla-app.mjs .   # regole R00–R20 sui file
```
In app-forge: `npm test`. In un'app più vecchia usa i suoi comandi (vedi il suo CLAUDE.md) più `controlla-app`.

## 2. Controlli a mano (quelli che lo script segna ❔)
Apri l'app (`npm run serve`) a 390 px e 1280 px:
- **R12** un'azione principale per schermata, testi brevi, si capisce senza spiegazioni;
- **R01–R02** la mascotte respira, sbatte le ciglia, segue il dito, al tocco salta e incoraggia;
- **R13** il wizard parte al primo avvio, il riquadro sta esattamente sull'elemento a ogni passo (anche a 360×640 e dopo lo scorrimento), la scheda non lo copre, si riapre con «?» (`npm run ui` lo controlla nelle app dal modello);
- **R14** il consenso si vede al primo avvio e lo scarico di responsabilità è evidenziato;
- **R05–R06** si installa; dopo un nuovo deploy l'app si aggiorna da sola;
- **R18** esporta/importa funzionano (e si annullano); **R16–R17** se scelte: musica con interruttore, Worker per i lavori lunghi.
- **R01** mascotte e icone originali (non ricordano personaggi o marchi esistenti); **R14** ciò che non è creato per l'app è in `docs/LICENZE.md`; dopo cambi a dati, rete o testi legali: skill `verifica-testi`.
- **R19** la logica che calcola ha un test con oracolo (seconda soluzione più semplice).

## 3. Risultato
Riporta solo cosa fallisce, con il codice della regola e file:riga. Se un controllo non si può eseguire (manca il browser, manca una dipendenza), dillo invece di dire che è tutto ok.
