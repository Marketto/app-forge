---
name: nuova-app
description: Nuova app dall'idea al primo deploy, con le regole R00–R22. Usala per «fammi un'app che…».
---
# Nuova app

> **Percorsi**: `docs/`, `tools/`, `template/` (e il profilo facoltativo `profilo/`) sono nella radice di app-forge. Da un altro repo con il plugin: `${CLAUDE_PLUGIN_ROOT}`.

Prima carica la skill `regole-app`: ogni passo qui sotto cita le sue regole.

## 1. Piano (agente `architetto`, opus/high)
Passa l'idea all'agente `architetto`: restituisce piano, 3 mascotte e le domande da fare.

## 2. Domande a scelta (una sola volta, tutte insieme)
Usa AskUserQuestion (o una lista numerata se non c'è). Non andare avanti senza risposte.
1. **Nome dell'app** (2–3 proposte dal piano), **ognuna già verificata** (regole-app › «Metodo»: web, store, GitHub, domini; esito e fonti accanto al nome). Un nome già usato da un'app dello stesso campo si scarta prima di chiedere.
2. **Mascotte sì/no (R01)**. Se sì, le 3 mascotte dell'architetto si scelgono **nella pagina di proposte** (skill `proposte`, disegni veri, R00), non qui.
3. **Musica di sottofondo (R16)**: «No» / «Sì, a tema, con pulsante per accenderla e spegnerla».
4. **Lavori lunghi (R17)**, solo se l'app elabora file o calcoli lunghi: «Continua anche con app nascosta o schermo spento (Android)» / «No».
5. **Salvataggio dati (R18)**, solo se ha senso per l'app: «Solo sul dispositivo» / «+ Dropbox» / «+ Google Drive» / «+ provider personale (WebDAV)» (scelta multipla).
6. **Statistiche anonime (R15)**: codice GoatCounter, oppure «dopo» (restano spente finché non c'è).
7. **Firme dei commit (R20)**: «Vuoi una regola sulle firme dei commit?» → «Nessuna regola» / «Autore noreply, niente righe di co-autore» (`--firma noreply`) / «Autore noreply, solo Assisted-by» (`noreply-assisted`, es. progetti GPL) / «Autore noreply, Co-Authored-By ammessa» (`noreply-coautore`). Gli hook la fanno rispettare.
8. **Licenza**: «Uso libero, anche commerciale (MIT)» / «Gratis solo per uso non commerciale; per il resto mi si contatta (PolyForm Noncommercial)» (`--licenza mit|polyform-nc`). Con PolyForm il contatto è la pagina delle issue del repo dell'app.
9. **Sostegno**: «Niente» / «Link "Sostieni il progetto" (donazione)» (`--sostegno https://…`, chiedi l'indirizzo) / «Pubblicità Google AdSense» (`--pubblicita`: voce in `docs/TODO.md`; dopo la prima versione funzionante skill `pubblicita`, che propone i punti con i mockup nella pagina di proposte e applica solo quelli scelti). Un'app con pubblicità è uso commerciale: per chi non è l'autore di app-forge serve la [licenza commerciale](https://github.com/Marketto/app-forge/blob/main/COMMERCIALE.md).
10. **Versione (R07)**: «Mostrarla?» e dove → «In alto, accanto alla mascotte (consigliato)» / «Tenendo premuta la mascotte» / «Nelle Impostazioni» / «Non mostrarla» (`--versione alto|mascotte|impostazioni|no`). Senza mascotte: «In alto» la mette accanto al nome e «Tenendo premuta la mascotte» non si propone.
11. **Condividi (R07)**, domanda a parte: stesse scelte (`--condividi alto|mascotte|impostazioni|no`). Mai sotto la barra in basso: se l'app ha schede in basso, la barra resta attaccata al bordo e sotto non va niente (R11).
12. **Pubblico**: «Adulti» / «Tutti, anche ragazzi» / «Bambini» (con bambini: niente statistiche né annunci personalizzati, sezione «minori» con il consenso dei genitori, COPPA se anche negli Stati Uniti; skill `legale` con `--bambini`).

Android/Play Store non si chiede: si fa solo se il proprietario lo chiede (skill `android`).

## 3. Repo
Il proprietario crea su GitHub un repo **vuoto e pubblico** con l'id scelto (minuscole e trattini) e abilita Pages con «GitHub Actions» (Settings → Pages).

## 4. Scheletro
```bash
npm run nuova-app -- --id <id> --nome "<Nome>" --mascotte <Nome> --animale <animale> --colore "#rrggbb" \
  --categoria <Categoria> --descrizione "<una riga>" --dest ../<id> \
  [--senza-mascotte] [--musica] [--background] [--sync dropbox,gdrive,webdav] [--goatcounter <codice>] \
  [--firma noreply|noreply-assisted|noreply-coautore] [--licenza mit|polyform-nc] [--sostegno https://…] \
  [--versione alto|mascotte|impostazioni|no] [--condividi alto|mascotte|impostazioni|no]
```
Da un altro repo (plugin): `node ${CLAUDE_PLUGIN_ROOT}/tools/nuova-app.mjs … --dest .` (non tocca il catalogo: se c'è il profilo, aggiornalo poi da app-forge con la skill `catalogo`; `--autore <utente GitHub>` se non c'è il profilo).
Il modello ha già: icone in font (R03), installazione (R05), offline e aggiornamenti (R06), versione e Condividi dove scelti (R07), barra in basso pronta (`.tabbar`, R11), temi chiaro/scuro/alto contrasto/daltonici (R10), wizard (R13), consenso con scarico di responsabilità (R14), statistiche con consenso (R15), musica facoltativa con volume misurato (R16), Worker (R17), audit dell'interfaccia (R09–R11), hook automatici e controlli git (R20), mappa del codice, decisioni, casistica, licenze, comandi rapidi, tag automatici. Le scelte vanno in `js/config.js`.

## 5. Prima dei contenuti
- Requisiti del piano in `docs/REQUISITI.md` (ogni cambio futuro parte da lì).
- Mascotte vera in `js/mascot.js` e icone (skill `mascotte-e-icone`, R01, R04).
- Con Dropbox o Google Drive: **chiedi** se vuole l'icona per registrare l'app presso il servizio; solo se sì, skill `icona-cloud`. Senza servizio cloud non se ne parla.
- Privacy e condizioni adattate a quello che fa l'app in `locales/legal/` (R14), con la skill `legale`: `legale profilo` per le norme che si applicano, poi sezioni adattate (dati trattati, servizi esterni, cloud scelto, IA, minori), niente parti tra [parentesi], `legale controlla` senza ⚠️.

## 6. Funzioni
Una alla volta. Per ogni schermata o funzione visibile, prima la skill `proposte` (pagina prima/dopo da scegliere). Logica pura in `js/logic/` con test, interfaccia in moduli piccoli (R19). Se esiste già in un'altra app: richiamala o portala (`porta-funzione`). Funzione visibile = passo nel wizard (`js/tour.js`, R13). Elaborazioni pesanti in un Worker con `js/work.js` (R17). Testi nuovi → skill `traduzioni`.

## 7. Verifica e pubblicazione
Skill `verifica` (tutte le regole: `npm run verifica`), `mascotte.mjs controlla` e `agentica.mjs controlla` senza ⚠️ (skill `verifica-mascotte` e `agentica`), poi skill `rilascio`. `pages.yml` non pubblica senza le 42 lingue e i testi legali adattati.

## 8. Catalogo
Quando l'app è online, se c'è il profilo: skill `catalogo` (stato `attiva`, icona e schermata).
