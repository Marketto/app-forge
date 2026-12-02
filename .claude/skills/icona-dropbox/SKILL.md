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
1. **Simbolo**: scegli 2–3 candidati che ricordano l'app (logo, o un'icona di `tools/icons/icons.mjs`, o un SVG 24×24 con tratti come quelle: `class="f"` = pieno).
2. **Anteprime**: una cartella per variante (colori o simbolo diversi), senza toccare `branding/`:
   ```bash
   npm run icona-cloud -- --simbolo <icona|file.svg> [--scatola #rrggbb] [--sfondo #rrggbb] --dest docs/proposte/<data>-icona/A
   ```
3. **Proposte (R00)**: pagina della skill `proposte` con una sola scelta e le varianti, ognuna con l'icona a 256 px e a 64 px su chiaro e su scuro; «prima» = l'icona dell'app. Esempio: `docs/proposte/2026-12-02-icona-dropbox.json` di app-forge. **Fermati** finché non arriva il prompt di risposta.
4. **Genera** la variante scelta con lo stesso comando senza `--dest` → `branding/cloud-icon.svg` e `cloud-icon-64.png`, `-120.png`, `-256.png`. Controlla a 256 e 64 px: mascotte riconoscibile, simbolo leggibile, adesivo sotto l'aletta.
5. **Carica** (lo fa il proprietario): Dropbox App Console → app → *Branding* → icone 64 e 256. Google Cloud → *Schermata di consenso OAuth* → logo 120. Annotalo dove c'è la guida al cloud (`docs/`).
6. Commit di `branding/` (file pubblici: niente chiavi né dati).

**App non fatte dal modello**: copia `tools/box-icon.mjs` (nessuna dipendenza, `boxIconSVG` pura e testata) con la skill `porta-funzione`, poi uno script come `tools/cloud-icon.mjs` che le passa la mascotte e i colori dell'app.
