---
name: avanzamento
description: Rapporto di avanzamento a tabella per i lavori lunghi (app nuova, revisione completa, molte voci da portare). Usala quando il lavoro ha più di 5 attività o dura più di una sessione.
---
# Avanzamento dei lavori lunghi

- **Una tabella stabile** per obiettivo: una riga per attività con ID fisso (A1, A2…), stato (fatta, in corso, bloccata, in coda), esito in poche parole e, se misurati, tempo e token. Totali in una seconda tabella.
- **Le righe fatte restano** con i loro dati: niente righe che spariscono o cambiano nome. Lavoro nuovo = righe nuove; una correzione a un'attività chiusa = attività nuova («A7 correzione di A3»).
- **Quando**: all'inizio, a ogni attività conclusa che cambia qualcosa per il proprietario, quando qualcosa si blocca, alla fine. Mai per ogni passo minuto.
- **Dove**: nel messaggio al proprietario e, se c'è, nella lista delle attività dell'interfaccia (TaskCreate/TaskUpdate). Se il lavoro continua in un'altra sessione, la tabella va in `docs/TODO.md` (in corso/in coda) e `docs/COMPLETATE.md` (fatte, con il perché).
- Un valore che non conosci si scrive `n/d`, mai 0.
