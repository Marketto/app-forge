---
name: icona-cloud
description: Icona per registrare l'app presso un servizio cloud (Dropbox 64 e 256 px, Google 120 px) - scatola isometrica nei colori dell'app con l'adesivo del simbolo dell'app e la mascotte che esce. Usala quando l'app ha o avrà la sync Dropbox/Google Drive (R18).
---
# Icona cloud (registrazione dell'app presso i servizi cloud)

Quando: l'app usa un servizio cloud che chiede l'icona dell'app, oggi Dropbox e Google Drive (R18), alla creazione o quando si aggiunge la sync. Si propone, non si impone.

## Regola
- **Scatola cubica aperta in isometrico**: spigoli orizzontali lunghi quanto l'altezza (deve sembrare quadrata); alette posteriori aperte in alto, anteriori ripiegate in basso.
- **Mascotte che esce** dalla scatola, zampette sul bordo. Senza mascotte (R01): solo scatola e adesivo.
- **Simbolino dell'app su un adesivo** bianco incollato al fianco destro (stessa inclinazione, dentro i bordi), **in parte coperto dall'aletta anteriore**: mai sopra le alette, rovinerebbe la profondità. È il logo dell'app o l'icona del font che la ricorda (martello, carrello, nota…).
- **Luce come la mascotte** (dall'alto a sinistra): fianchi sfumati, sinistro più chiaro; alette che fanno ombra sui fianchi; interno scuro con l'ombra della mascotte; riflessi su fianco sinistro, spigolo anteriore, adesivo e zampette; ombra a terra sfumata verso destra.
- **Colori dell'app**: scatola = colore principale, sfondo = sfondo dell'icona dell'app (R04), contorni = tinta scura della scatola. Scatola e sfondo devono staccarsi (lo strumento avvisa se no).
- **Mai loghi o nomi di servizi o marchi altrui** (le loro regole lo vietano): nemmeno nei nomi di file e skill. Leggibile a 64 px.
- Prima di questa regola: Mochi Spesa (`branding/app-icon-iso.svg`) e Tako Maker (`tools/mascot/branding/backup-icon.svg`).

## Strumenti
| App | Comando |
|---|---|
| fatta dal modello | `npm run icona-cloud -- --simbolo <icona\|file.svg> [--pieno] [--scatola "#rrggbb"] [--sfondo "#rrggbb"] [--dest cartella]` |
| qualsiasi altra (es. Kapibo) | `npx -y github:Marketto/app-forge icona-cloud --scatola "#…" --sfondo "#…" --simbolo … [--mascotte m.svg --inchiostro "#…" --zampe "#…"] [--pieno] [--dest cartella]` (MCP: `icona_cloud`, percorsi assoluti) |

I colori vanno tra virgolette: nella shell `#` apre un commento.

- Uscita: `branding/cloud-icon.svg` e `cloud-icon-64.png`, `-120.png`, `-256.png`.
- `--simbolo`: un'icona di `tools/icons/icons.mjs` oppure un file `.svg` con qualsiasi viewBox (es. Material Symbols): viene scalato e preso nel colore del tratto, pieno se non ha tratti; `--pieno` lo forza pieno.
- `--mascotte`: un SVG con viewBox. Se l'app la disegna in JS, salvala prima, es. `node -e "import('./js/mascot.js').then(m => process.stdout.write(m.mascotSVG({ size: 120 })))" > /tmp/m.svg`.
- Senza `sharp` (es. con `npx`) esce solo l'SVG: i PNG si fanno dal repo di app-forge dopo `npm install`.
- Funzione unica: `tools/box-icon.mjs` del modello ([in app-forge](https://github.com/Marketto/app-forge/blob/main/template/pwa-statica/tools/box-icon.mjs): `boxIconSVG`, pura, senza import, testata). Non copiarla a mano: usa i comandi sopra (R19).

## Passi
1. **Simbolo e colori**: 2–3 candidati che ricordano l'app.
2. **Anteprime**, una cartella per variante, senza toccare `branding/`: stesso comando con `--dest docs/proposte/<data>-icona/A` (poi `B`, `C`).
3. **Proposte (R00)**: pagina della skill `proposte` con una sola scelta e le varianti. Nella spec metti i percorsi delle anteprime (`<img src="<data>-icona/A/cloud-icon-256.png">` e la 64 px su chiaro e su scuro): la pagina le incorpora da sola. «Prima» = l'icona attuale dell'app. Modello leggero da copiare: [`docs/proposte/2026-12-02-icona-cloud.json`](https://github.com/Marketto/app-forge/blob/main/docs/proposte/2026-12-02-icona-cloud.json) di app-forge. **Fermati** finché non arriva il prompt di risposta.
4. **Genera** la variante scelta senza `--dest` e guardala a 256 e 64 px: mascotte riconoscibile, simbolo leggibile, adesivo sotto l'aletta.
5. **Carica** (lo fa il proprietario) e annotalo in `docs/CLOUD.md` (crealo se manca: app registrate, dove, quali icone):
   - Dropbox: App Console → app → *Settings → Branding* → icone 64 e 256 px.
   - Google: Cloud Console → *Google Auth Platform → Branding* → logo 120 px (max 1 MB). Con app esterna in produzione il logo compare solo dopo la **verifica del brand** (domini verificati, privacy policy sul dominio): mettilo in conto.
6. Commit di `branding/` (file pubblici: niente chiavi né dati) e di `docs/CLOUD.md`.
