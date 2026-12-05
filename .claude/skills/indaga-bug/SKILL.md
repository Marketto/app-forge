---
name: indaga-bug
description: Portare un bug dalla segnalazione alla causa vera, con la prova, prima di correggerlo. Usala per «non funziona…», «si rompe quando…», errori in console, comportamenti strani.
---
# Indagare un bug fino alla causa

Mette in pratica «verifica, non indovinare»: niente correzioni su un'ipotesi.

1. **Casistica**: cerca il sintomo in `docs/CASISTICA.md` dell'app e di app-forge (https://github.com/Marketto/app-forge/blob/main/docs/CASISTICA.md). Se c'è, parti da lì e verifica che sia proprio quel caso.
2. **Riproduci**: scrivi i passi esatti (larghezza, tema, lingua, prima apertura o no, online/offline). Se non riesci, chiedi UN dato mirato (schermata, passi, versione mostrata nel piè).
3. **Ultima versione**: controlla che succeda ancora sull'ultimo `main` (`git pull`). Sparito? Fermati e dillo.
4. **Percorso**: segui il codice dall'azione (clic, evento, avvio) alla riga sbagliata, con `docs/MAPPA.md` e `grep -n`; leggi solo le righe utili.
5. **Causa in due righe** con la prova (riga di codice, output, schermata prima/dopo).
6. **Correzione minima** + un test che fallisce prima e passa dopo; elenca gli altri punti che passano dallo stesso codice (diventano controlli).
7. Se la correzione non è ovvia o cambia comportamento visibile: **aspetta l'ok** del proprietario prima di scriverla.
8. Dopo la correzione: aggiungi il caso a `docs/CASISTICA.md` (sintomo → causa → rimedio → file), e se vale per tutte le app proponilo per app-forge.
