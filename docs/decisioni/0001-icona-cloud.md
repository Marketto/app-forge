# 0001. Icona per registrare l'app presso un servizio cloud
Stato: accettata
Data: 2026-12-03
## Contesto
Dropbox e Google chiedono un'icona dell'app; le app di Mochi Spesa e Tako Maker ne avevano una a scatola.
## Decisione
- Scatola cubica isometrica nei colori dell'app; mascotte che esce (senza mascotte esce il simbolo dell'app); simbolo su un adesivo coperto in parte dall'aletta.
- Colori proposti dai colori dell'app e della mascotte, scelti nella pagina di proposte (R00).
- Si fa solo se l'app ha la condivisione cloud **e** il proprietario la chiede; nelle app non si copia codice (strumento `tools/icona-cloud.mjs`).
- Nomi generici, mai marchi altrui: skill `icona-cloud`.
## Conseguenze
Skill `icona-cloud`, strumenti `tools/icona-cloud.mjs` e `tools/box-icon.mjs`, controllo R18 in `tools/controlla-app.mjs`.
