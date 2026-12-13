---
name: mascotte-e-icone
description: Disegnare mascotte kawaii, icone in font e icona dell'app (R01–R04). Usala per realizzare mascotte e icone scelte.
---
# Mascotte e icone

> **Percorsi**: `tools/` è nella radice di app-forge (`${CLAUDE_PLUGIN_ROOT}` se usi il plugin); animali già usati: `profilo/apps.json`, se c'è il profilo del proprietario.

## Mascotte (R01–R02)
- **Chiedi prima**: 3 proposte + «nessuna mascotte» nella pagina di proposte (skill `proposte`), e fai scegliere. Animale mai già usato nelle altre app del proprietario (`profilo/apps.json`, se c'è).
- **Originale**: non deve ricordare personaggi, mascotte di marchi o loghi esistenti (forma, colori e accessori tipici); se una proposta ci somiglia, cambiala prima di mostrarla.
- **Stile kawaii giapponese anni '90/2000**: testa grande e corpo piccolo, occhioni lucidi con due riflessi, guance rosa, contorno morbido scuro (non nero puro), pastello, un accessorio riconoscibile. Leggibile a 48 px.
- **Prima la scheda** (in `js/mascot.js`: forma e carattere in `SPEC`, colori in `COLORS`; da mostrare nella pagina di proposte):
  - nome e **carattere in tre parole** (guidano frasi, gesti e ritmo delle animazioni);
  - **stile**: `cel` (tinte nette, consigliato) o `soft` (confine luce/ombra sfumato), uno solo su tutte le parti; **forma** `volume` (vedi sotto);
  - **sagoma**: orecchie, coda, corona (aculei, criniera, ciuffo), muso, baffi, macchie; deve riconoscersi anche come silhouette;
  - **accessorio** che racconta l'app, tenuto tra le zampe;
  - **colori**: corpo, guance, iride; il contorno è una tinta scura del corpo, mai nero.
- **Volume e armonia** (`forma: "volume"`, predefinita nel modello; `"classica"` = disegno di prima, per le mascotte già fatte). Criteri `armonia` e `volume` (`tools/mascotte.mjs criteri`); nel kit:
  - **una sagoma sola**: testa a «mochi» che copre il collo, corpo a pera con le cosce, coda a S dal corpo, base di orecchie e ciocche dentro la testa (`VOL`, `locks`); contorno della classica, sotto i riempimenti (`sil`); dentro solo linee affusolate dove una forma copre l'altra (`taper`).
  - **luce cel moderna** da in alto a sinistra (`celTones`, `solid`): luce calda, ombra fredda a bordo netto che segue la forma, ombra di contatto nelle pieghe (sotto il mento, zampe, base delle orecchie, a terra), filo di luce sul bordo in ombra, riflesso netto. `style: "soft"` = stesso disegno, confine appena sfumato.
  - Fonti: [Proko, luce e ombra](https://www.proko.com/course-lesson/elements-of-light-and-shadow), [Gooch 1998](https://www.cs.princeton.edu/courses/archive/fall00/cs597b/papers/gooch98.pdf) e [Mitchell, Valve 2007](https://www.cs.princeton.edu/courses/archive/fall07/cos597B/papers/mitchell-team-fortress.pdf) (ombra fredda, filo di luce), Preston Blair (niente angoli nei viventi), tangenti e peso della linea.
- **Si disegna con il kit** `js/mascot-kit.js` (`buildMascot`), non da zero. Il kit dà già:
  - proporzioni chibi (testa ~55%, occhi grandi e bassi, corpo seduto con zampe a cuscinetti, ombra a terra);
  - occhi a strati: iride sfumata o a bande, pupilla, riflesso colorato, due riflessi bianchi, stellina, palpebra e ciglia;
  - otto stati nello stesso disegno: `happy`, `joy`, `wow`, `think`, `sleep`, `oops`, `sad`, `love` (si cambiano con `data-mood`, senza ridisegnare);
  - contorno di tre spessori (`m-ol`, `var(--m-line)`), che in alto contrasto prende il colore del testo;
  - versione **mini** (`mini: true`): solo la testa, per favicon (`icons/favicon.svg`), logo, notifiche e 48 px;
  - id unici per ogni SVG (`uid`);
  - **felini** (gatti, ghepardi, giaguari, leopardi): `ears: "feline"`, `muzzle: "feline"` (cuscinetti dei baffi e naso a triangolo), `cheeks: "ruff"` (ciuffi sulle guance), `pattern: "cheetah"` (macchie piene, anelli e punta chiara sulla coda) o `"rosettes"` (rosette), sempre ritagliati sulle forme; `depth: true` (solo nella classica: nella volume ci sono sempre) per l'ombra della testa sul corpo e la luce sul bordo. Orecchie tonde e muso unico fanno sembrare un orsetto.
  Nelle app il kit è una copia: le parti proprie (un accessorio, un dettaglio) vanno in `SPEC` di `js/mascot.js`, come `accessory`. Una parte che serve a più app (pinne, ali, corna, becco) si aggiunge al kit in app-forge: forma in `VOL` (base dentro la forma da cui nasce; lato destro con `mirrorX`), disegno in `volume()` con `sil` + `solid` + ombra di contatto alla base, ingombro in `VOL_BOX` misurato con getBBox (sennò la mini la taglia), un test; poi si porta nelle app con `porta-funzione`.
- **Fonte unica** `js/mascot.js`: `mascotSVG({ mood, size, uid, mini })`, pura se si passa `uid`. Gruppi animati da `css/mascot.css` e `js/mascot-live.js`: elenco in `GROUPS` e `PARTS` di `js/mascot-kit.js` (tra cui `m-look` sguardo, `m-shine` riflessi, `m-lids` ciglia).
- **Viva e interattiva** (`js/mascot-live.js`, già nel modello):
  - respiro, ciglia, orecchie, coda e corona sfalsate, con easing morbidi;
  - occhi che inseguono il dito con attenuazione, riflessi che si spostano al contrario; da sola si guarda intorno;
  - tocco = salto o un trucco a turno (capriola, dondolio, saluto); trascinare sopra = carezza (fusa, cuori, poi `love`); tenere premuto = abbraccio;
  - `mascot.react("start"|"good"|"half"|"almost"|"oops"|"done")` agli eventi dell'app, con scintille o coriandoli;
  - pausa: incoraggiamento dopo 45 s, sonno dopo 2 minuti;
  - con «riduci movimento» resta ferma ma parla.
- **Controlli**: `node tools/mascotte-check.mjs` (gruppi, stati, riflessi, contorno, mini; gira anche in `npm test` con `tests/mascot.test.mjs`) e `npm run mascotte` (foglio a 240, 96 e 48 px, su chiaro e scuro, con tre espressioni) da mettere nella pagina di proposte.
- **Frasi** in `locales/*.json` sotto `mascot.ev.*`: più varianti separate da `|`, brevi, gentili, motivazionali, mai giudicanti, nel carattere della scheda. Al tocco `cheer`; poi `pet`, `hug`, `idle`, `sleep` e gli eventi di `react`.

## Icone dell'interfaccia (R03)
- Nuove icone o stile delle icone in alternativa: prima la pagina di proposte (R00).
- In font: disegna i simboli in `tools/icons/icons.mjs` (SVG 24×24, tratti tondi da 2, stile della mascotte) e lancia `npm run font` → `fonts/app-icons.woff2` + `css/icons.css`.
- Simboli standard: condividi (tre nodi), impostazioni (ingranaggio), chiudi (X), aiuto (?), installa (freccia giù nel vassoio), cestino, più… Non inventare metafore.
- In pagina: `<i class="ic ic-share" aria-hidden="true"></i>` dentro un pulsante con `aria-label` (o testo visibile).

## Icona dell'app (R04)
- Colori di sfondo o versioni alternative: prima la pagina di proposte (R00).
- Proporzioni misurate in `tools/icona-app.mjs` (`ICONA`): mascotte ~82% dell'altezza, centrata in verticale sull'ingombro vero (misurato nel browser, accessorio compreso) e in orizzontale **sugli occhi** quando è di fronte (`occhi` in `adatta`: una coda o un oggetto di lato non la spostano); maskable al 62% e comunque con tutto l'ingombro (angoli, accessorio) nel cerchio sicuro dell'80% (`CERCHIO`, `nelCerchio`); per un'app Android nativa il primo piano adattivo si fa con `adattiva: true` (cerchio di 66 dp su 108), mai con la maskable. Rifinitura automatica (`inchiostro` in `iconaSVG`): contorno spesso attorno alla sagoma, ombra a bande a destra, lucido a sinistra, ombra a terra.
- **Accessorio = logo dell'app** (facoltativo: solo se dice cosa fa l'app): un oggetto semplice con 2–3 dettagli di colore (es. le righe di un libro), `SPEC.accessory` in `js/mascot.js` (gruppo `.m-acc`). Si sceglie nella pagina di proposte (R00).
  - **Mai sopra occhi, naso e bocca**: davanti alla pancia solo se resta sotto il viso, altrimenti **di lato, in una mano** (o in un tentacolo), dentro l'ingombro misurato (`diLato`, `copre` in `tools/icona-app.mjs`). `npm run icons` si ferma se l'accessorio copre il viso.
  - **Ciò che si indossa calza**: cappelli, caschi e simili sono poco più larghi della parte che coprono, la avvolgono (tesa sopra il bordo) e non la attraversano.
- **Sfondo dell'app tenuto** (`sfondo`): le sue decorazioni (stelline, puntini) restano visibili; se la mascotte più grande le copre si spostano negli angoli liberi.
- Sfondo: gradiente pastello di tre tinte (complementare del corpo ±55°, `iconGradient`), contorno/sfondo ≥ 3:1; oppure `COLORS.iconBg` con una tinta o tre separate da virgola. Puntini di luce bianchi negli angoli, niente scintille animate. Se lo sfondo attuale dell'app è più curato, si tiene (`sfondo` in `iconaSVG`), con angoli al 22%.
- `npm run icons` → `icons/icon.svg`, `icon-192.png`, `icon-512.png`, `maskable-512.png`, `favicon.svg`. Controlla il risultato a 48 px su sfondo chiaro e scuro, e ritagliato a cerchio come fa il telefono (per Android nativo: i 72 dp centrali del primo piano).
- App con una mascotte disegnata a mano (non dal kit): stesse proporzioni e stesso sfondo; misura con le stesse funzioni di `tools/icona-app.mjs`.
- Mai ritoccare a mano SVG o PNG generati.
