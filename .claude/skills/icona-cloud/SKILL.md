---
name: icona-cloud
description: Icona per registrare l'app presso un servizio cloud (Dropbox 64 e 256 px, Google 120 px) - scatola isometrica nei colori dell'app e della mascotte, con la mascotte (o il simbolo dell'app) che esce. Solo se l'app ha la condivisione su un servizio cloud e il proprietario la chiede (R18).
---
# Icona cloud (registrazione dell'app presso i servizi cloud)

**Quando**: solo se l'app ha (o avrà) la condivisione su un servizio cloud che chiede l'icona dell'app (oggi Dropbox e Google Drive) **e** il proprietario risponde sì alla domanda «Vuoi l'icona per registrare l'app?». Altrimenti non si fa niente: niente file, niente token. Nelle app non si copia codice: tutto sta in app-forge.

## Regola
- **Scatola cubica aperta in isometrico**: spigoli orizzontali lunghi quanto l'altezza (deve sembrare quadrata); alette posteriori aperte in alto, anteriori ripiegate in basso.
- **Con mascotte**: la mascotte esce dalla scatola, zampette sul bordo; il simbolino dell'app è un **adesivo** bianco incollato al fianco destro (stessa inclinazione, dentro i bordi), **in parte coperto dall'aletta anteriore**, mai sopra le alette.
- **Senza mascotte** (R01): esce dalla scatola il **simbolo dell'app**, grande, su una tessera bianca; niente adesivo.
- Il simbolo è il logo dell'app o l'icona del font che la ricorda (martello, carrello, nota…).
- **Luce come la mascotte** (dall'alto a sinistra): fianchi sfumati, sinistro più chiaro; alette che fanno ombra sui fianchi; interno scuro con ombra; riflessi su fianco sinistro, spigolo anteriore, adesivo e zampette; ombra a terra sfumata verso destra.
- **Colori proposti dai colori dell'app e della mascotte**: scatola = un colore dell'app o un colore secondario della mascotte, mai i suoi colori principali (sparirebbe); sfondo = lo sfondo dell'icona dell'app (R04) o tinte dei colori dell'app. Scatola e sfondo devono staccarsi. Si sceglie sempre nella pagina di proposte (R00).
- **Mai loghi o nomi di servizi o marchi altrui** (le loro regole lo vietano): nemmeno nei nomi di file e skill. Leggibile a 64 px.
- Prima di questa regola: Mochi Spesa (`branding/app-icon-iso.svg`) e Tako Maker (`tools/mascot/branding/backup-icon.svg`).

## Strumento (uno solo, in app-forge)
`npx -y github:Marketto/app-forge icona-cloud …` (da app-forge: `node tools/icona-cloud.mjs …`; MCP: `icona_cloud`, percorsi assoluti).

| Fase | Opzioni |
|---|---|
| varianti | `--app <cartella dell'app> --simbolo <icona\|file.svg> [--pieno] --varianti [--dest docs/proposte/<data>-icona]` |
| icona scelta | `--app <cartella> --simbolo … --scatola "#rrggbb" --sfondo "#rrggbb"` → `branding/cloud-icon.svg` e `cloud-icon-64.png`, `-120.png`, `-256.png` |

- `--app` legge da solo mascotte (`js/mascot.js`), colori dell'app (`css/style.css`, tema chiaro) e sfondo dell'icona nelle app fatte dal modello. Per le altre: `--mascotte m.svg` (SVG con viewBox; da JS: `node -e "import('./js/mascot.js').then(m => process.stdout.write(m.mascotSVG({ size: 120 })))" > /tmp/m.svg`) e `--colori "#a,#b"`.
- `--simbolo`: un'icona di `tools/icons/icons.mjs` oppure un `.svg` con qualsiasi viewBox (es. Material Symbols): scalato e nel colore del tratto, pieno se non ha tratti; `--pieno` lo forza.
- I colori vanno tra virgolette: nella shell `#` apre un commento.
- Senza `sharp` (es. con `npx`) esce solo l'SVG: i PNG si fanno dal repo di app-forge dopo `npm install`.
- Codice: `tools/icona-cloud.mjs` (lettura dell'app, file) e `tools/box-icon.mjs` (`boxIconSVG`, `boxPalettes`, pure e testate).

## Passi
1. **Chiedi** se vuole l'icona (domanda a scelta). No → fine.
2. **Simbolo**: scegli quello che ricorda l'app (se dubbio, 2 simboli diventano 2 varianti in più).
3. **Varianti**: comando con `--varianti`. Scrive A, B, C con i colori proposti e stampa `--scatola`/`--sfondo` di ognuna.
4. **Proposte (R00)**: pagina della skill `proposte`, una scelta, le varianti con `<img src="<data>-icona/A/cloud-icon-256.png">` e la 64 px su chiaro e su scuro (la pagina incorpora le immagini da sola); «prima» = l'icona attuale dell'app. Modello: [`docs/proposte/2026-12-02-icona-cloud.json`](https://github.com/Marketto/app-forge/blob/main/docs/proposte/2026-12-02-icona-cloud.json). **Fermati** finché non arriva il prompt di risposta.
5. **Genera** la scelta con i suoi `--scatola`/`--sfondo` e guardala a 256 e 64 px.
6. **Carica** (lo fa il proprietario) e annotalo in `docs/CLOUD.md` (crealo se manca: app registrate, dove, quali icone):
   - Dropbox: App Console → app → *Settings → Branding* → icone 64 e 256 px.
   - Google: Cloud Console → *Google Auth Platform → Branding* → logo 120 px (max 1 MB). Con app esterna in produzione il logo compare solo dopo la **verifica del brand** (domini verificati, privacy policy sul dominio).
7. Commit di `branding/` e `docs/CLOUD.md` (file pubblici: niente chiavi né dati). Le anteprime in `docs/proposte/` restano con la pagina.
