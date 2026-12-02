---
name: icona-dropbox
description: Icona per registrare l'app su Dropbox (Branding 64 e 256 px) e Google (consenso 120 px) - scatola isometrica nei colori dell'app con il simbolo dell'app e la mascotte che esce. Usala quando l'app ha o avrà la sync Dropbox/Google Drive (R18).
---
# Icona per Dropbox e Google

Quando: l'app usa Dropbox o Google Drive (R18), alla creazione o quando si aggiunge la sync. Si propone, non si impone.

## Regola
- **Scatola cubica aperta in prospettiva isometrica** (spigoli orizzontali lunghi quanto l'altezza: deve sembrare quadrata), alette posteriori aperte in alto, anteriori ripiegate in basso.
- **Mascotte che esce** dalla scatola, zampette sul bordo. Senza mascotte (R01): solo scatola e simbolo.
- **Simbolino dell'app** su un **adesivo** bianco incollato al fianco destro (stessa inclinazione, ritagliato sul fianco), **in parte coperto dall'aletta anteriore**: mai sopra le alette, rovinerebbe la profondità. È il logo o l'icona del font che ricorda l'app (es. martello, carrello, nota).
- **Luce come la mascotte** (dall'alto a sinistra): fianchi sfumati, sinistro più chiaro, ombra delle alette sui fianchi, interno scuro con ombra della mascotte, riflesso sul fianco sinistro, sull'adesivo e sulle zampette, spigolo anteriore luminoso, ombra a terra sfumata spostata a destra.
- **Colori dell'app**: scatola = colore principale (`--accent`), sfondo = sfondo dell'icona dell'app (R04), contorni scuri della stessa tinta.
- **Mai loghi di Dropbox o Google** (le loro regole lo vietano).
- Leggibile a 64 px. Esempi: Mochi Spesa (`branding/app-icon-iso.svg`), Tako Maker (`tools/mascot/branding/backup-icon.svg`).

## Passi
1. **Proposte (R00)**: pagina della skill `proposte` con una sola scelta e 3 varianti (colori o simbolo diversi), ognuna con l'icona a 256 e 64 px. Fermati finché non arriva il prompt di risposta.
2. **Genera** (app dal modello):
   ```bash
   npm run icona-cloud -- --simbolo <icona di tools/icons/icons.mjs | file.svg 24×24> [--scatola #rrggbb] [--sfondo #rrggbb]
   ```
   → `branding/cloud-icon.svg` e `cloud-icon-64.png`, `-120.png`, `-256.png`. La funzione è `tools/box-icon.mjs` (`boxIconSVG`, pura e testata): nelle app non dal modello copiala con `porta-funzione` e passale la mascotte dell'app.
3. **Controlla** a 256 e 64 px su sfondo chiaro e scuro: mascotte riconoscibile, simbolo leggibile.
4. **Carica** (lo fa il proprietario): Dropbox App Console → app → *Branding* → icone 64 e 256. Google Cloud → *Schermata di consenso OAuth* → logo 120. Annotalo in `docs/` (dove c'è la guida al cloud).
5. Commit dei file in `branding/` (sono pubblici: niente chiavi né dati).
