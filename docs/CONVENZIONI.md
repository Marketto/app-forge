# Convenzioni: come applicare le regole R00–R21

Le regole sono **solo** in `.claude/skills/regole-app/SKILL.md`. Qui trovi, per ogni regola, dove è già fatta bene:
nel modello `template/pwa-statica` (punto di partenza di ogni app nuova) o in una delle app del catalogo.

| Regola | Nel modello | Esempio in un'app |
|---|---|---|
| R00 Scelte grafiche in pagina | `tools/proposte.mjs` (skill `proposte`) | `docs/proposte/` di app-forge (pagina del leone) |
| R01 Mascotte kawaii animata, curata (volumi, riflessi, ombre, dettagli) e con movimenti fluidi | `js/mascot.js` (scheda e fonte unica) disegnata con `js/mascot-kit.js`; animazioni in `css/mascot.css` e `js/mascot-live.js`; controlli `tools/mascotte-check.mjs`, `tools/mascotte-anteprima.mjs` | Hari Hari Puzzle (Hari: occhi a strati, stati, stile soft), Ottoteca `app/js/otto.js` (Otto: stile cel, gesti, effetti), Sumi Note `js/mascot.js` (gradienti, parti sfalsate) |
| R02 Mascotte interattiva | `js/mascot-live.js` (tocco, carezza, abbraccio, `react()` agli eventi, pausa), frasi `mascot.ev.*` | Kapibo `cheer.js`, Ottoteca |
| R03 Icone in font | `tools/icons/icons.mjs` → `npm run font` | Kapibo `tools/build-font.mjs`, Turnotto `tools/build-icons.py` |
| R04 Icona dell'app | `tools/icons.mjs` (ingombro misurato nel browser) + `tools/icona-app.mjs` (proporzioni, gradiente, puntini; testato) + `iconGradient` in `tools/colors.mjs`; accessorio in `SPEC.accessory` di `js/mascot.js` | **Ottoteca** `tools/icons.mjs` (riferimento: proporzioni e gradiente), Printopus `tools/mascot/takotta.py` |
| R05 Installabile | `js/install.js`, `manifest.webmanifest` | Kapibo (scheda «Installa») |
| R06 Offline e aggiornamenti | `sw.js`, `js/update.js`, `pages.yml` (versione nella cache) | Kapibo `sw.js` |
| R07 Versione e Condividi | piè di pagina, `js/share.js` | Kapibo (riga in alto) |
| R08 42 lingue | `js/i18n.js` (`LINGUE`), `tools/i18n-check.mjs --tutte` | Kapibo `locales/` (42), Turnotto e Schiaccia PDF (39) |
| R09 Accessibilità | `tools/ui-audit.mjs` (axe, WCAG 2.2 AA) | Turnotto `tools/ui-audit.mjs` |
| R10 Temi | `css/style.css`, `js/theme.js` (auto, chiaro, scuro, contrasto, daltonici) | — (nuovo) |
| R11 Responsive | `tools/ui-audit.mjs` (320–1920 px) | Turnotto |
| R12 Semplice | una scheda, un'azione principale | Hari Hari Puzzle |
| R13 Wizard | `js/tour.js` (focus che segue l'elemento a ogni fotogramma, barre fisse, scheda che non copre; novità per versione; controllo in `npm run ui`) | Kapibo `js/tour.js`, Lunibù `src/data/tour.js` |
| R14 Privacy e condizioni | `js/legal.js`, `locales/legal/` (GDPR art. 13 completo, sezioni con chiave), `tools/legal-check.mjs`; norme e funzioni dell'app con la skill `legale` (`tools/legale.mjs`); testi verificati con la skill `verifica-testi`; licenze di terzi in `docs/LICENZE.md` | Kapibo `locales/legal/` (testi più completi), Hoppy (testi in Markdown nel suo repo, app native), Lunibù (verificatore indipendente), Tako Maker (licenze) |
| R15 Statistiche anonime | `js/usage.js` (GoatCounter con consenso) | Hari Hari Puzzle `src/core/usage.js` |
| R16 Musica | `js/music.js` (WebAudio, interruttore); volume: `tools/audio-check.mjs` + `tools/loudness.mjs` (`npm run audio`) | Hari Hari Puzzle `src/core/fx.js`, Lunibù `src/lib/audio/` (skill audio-loudness) |
| R17 Background | `js/work.js` (Worker) + `js/background.js` (app nascosta/schermo spento: tono muto, riquadro del lettore, notifiche) | Schiaccia PDF `sfondo.js` (R-APP-05…08, 23); Kapibo lo richiama da `/pdf-tiny-tools/sfondo.js` |
| R18 Dati e cloud | esporta/importa: `js/logic/backup.js`; cloud da portare; icona di registrazione, solo se richiesta: `npx github:Marketto/app-forge icona-cloud` (`tools/icona-cloud.mjs` + `tools/box-icon.mjs`; nelle app non si copia niente) | Kapibo `js/sync/` (Dropbox, Google Drive), Mochi Spesa `js/dropbox.js` e `branding/app-icon-iso.svg`, Tako Maker `backup-icon.svg` |
| R19 Codice | `js/logic/` + `tests/`, oracolo nei test della logica | Hari `*-logic.js` (oracolo indipendente), Printopus `src/core` |
| R20 Repo e consegna | `tools/privacy-check.mjs` (anche `--staged`, termini protetti), `tools/hooks/`, `.githooks/`, `tools/commit-policy.mjs`, `tests/version.test.mjs`, `pages.yml` (tag automatici) | tutte; Lunibù (hook), graphic-adventure-remasterer (guardia), Hari (versioni), Schiaccia PDF (tag) |
| R21 Aggiornamenti in pagina e tastiera | `js/lista.js` (liste per chiave, focus dopo l'eliminazione), `js/tastiera.js` (niente focus automatico sui campi sui touch, `chiudiTastiera` a fine azione), `interactive-widget=resizes-content` in `index.html`; misura in `tools/ui-audit.mjs` | — (nuovo; Kapibo ricostruisce `main` a ogni azione) |
| Documenti di lavoro | `docs/MAPPA.md` (`tools/mappa.mjs`), `docs/decisioni/`, `docs/CASISTICA.md`, `docs/COMPLETATE.md`, `tools/docs-check.mjs`, `tools/i18n-merge.mjs` | Kapibo (mappa), Hoppy (decisioni, documenti verificati), AvocadoBook (casistica), Tako Maker (completate), Turnotto (patch delle lingue) |

## Note pratiche
- **Percorsi relativi**: l'app vive sotto `/<repo>/` su GitHub Pages.
- **Senza build** (predefinito): moduli ES, librerie copiate in `vendor/` e mai modificate. **Con build** solo se serve (Printopus: three.js + TypeScript; Lunibù: React): Vite + `vite-plugin-pwa`, `base: './'`.
- **App native** (SuriClean, Hoppy): il sito su Pages è la pagina di download; molte regole web (R05, R06, R11) si applicano solo al sito.
- **Dati**: `localStorage` per poco, IndexedDB per tanto (Ottoteca). Chiavi con prefisso `<id>:` per non mescolare le app sullo stesso dominio.
- **Richiamare una funzione da un'altra app** (R19): stesso dominio `marketto.github.io`, quindi un modulo pubblicato si può importare senza CORS (Kapibo usa il motore di Schiaccia PDF). Solo per moduli autonomi e stabili; altrimenti `porta-funzione`.
- **Scelte estetiche e funzioni nuove**: prima la pagina di proposte (skill `proposte`: prima/dopo, varianti, sì/no con indicazioni, prompt di risposta), poi si implementa solo ciò che è scelto. Le spec restano in `docs/proposte/` come storia delle decisioni.

## Servizi esterni: link pronti (R20)
Quando l'app ha bisogno di qualcosa creato su un servizio esterno, il proprietario deve solo **aprire un link, premere un pulsante e incollare in un posto**. Regole:
- **Link già compilati** al posto delle istruzioni «vai su… scegli… togli…». Si costruiscono nel codice (`encodeURIComponent(JSON.stringify(…))`) e si scrivono nella guida dell'app (`docs/<SERVIZIO>.md`).
- **Permessi minimi** e nessuna scelta da fare: i modelli generici (es. «Edit Cloudflare Workers») includono regole di Zona che senza un dominio bloccano il modulo.
- **Un solo secret**: tutto quello che si può ricavare dal token (ID account, sottodominio, indirizzo) lo trova il workflow; a fine pubblicazione il workflow ripubblica il sito (`gh workflow run pages.yml`, permesso `actions: write`), che inserisce da solo l'indirizzo.
- Un passo alla volta, con il nome esatto dei pulsanti. Mai segreti in chat, e si avvisa di non mandare screenshot dove il token si legge (se succede: rigenerarlo).

| Cosa | Link / come |
|---|---|
| Token Cloudflare per pubblicare un Worker (`workers.dev`, senza dominio) | `https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=%5B%7B%22key%22%3A%22workers_scripts%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22account_settings%22%2C%22type%22%3A%22read%22%7D%5D&accountId=%2A&zoneId=all&name=<id-app>` → *Continua al riepilogo* → *Crea token*. Account Settings Read serve a ricavare l'ID account. Chiavi dei permessi: [API token template URLs](https://developers.cloudflare.com/fundamentals/api/how-to/account-owned-token-template/) |
| Account e indirizzo del Worker dal solo token | Sumi Note `tools/cf-worker.mjs` (`/accounts` → `/accounts/<id>/workers/subdomain` → `https://<nome>.<sottodominio>.workers.dev`), usato da `worker.yml` e `pages.yml` |
| Secret / variabile del repo | `https://github.com/Marketto/<repo>/settings/secrets/actions/new` · `https://github.com/Marketto/<repo>/settings/variables/actions/new` |
| Dropbox (app key) | `https://www.dropbox.com/developers/apps/create` (poi *Permissions* e *Redirect URI*: indicare i valori esatti da copiare) |
| Google (client OAuth, chiave API) | `https://console.cloud.google.com/apis/credentials/oauthclient?project=<progetto>` · `https://console.cloud.google.com/apis/credentials?project=<progetto>` · abilitare un'API: `https://console.cloud.google.com/apis/library/<api>.googleapis.com?project=<progetto>` |

## Lavoro con gli agenti
- `AGENTS.md` (letto da tutti gli agenti; `CLAUDE.md` lo importa con `@AGENTS.md`): breve, con router richiesta → skill → agente → modello/effort.
- Modelli economici per i lavori ripetitivi (haiku: test, rilascio), opus solo per architettura, revisione e logica difficile.
- **Risparmio token**: `grep -n` e lettura di sole righe utili; mai leggere `vendor/`, lingue diverse da it/en, file generati.
- **Chi scrive non verifica se stesso**: `collaudatore` e `revisore` lavorano con contesto nuovo.
- Prima i requisiti (`docs/REQUISITI.md`), poi il codice; lavoro in sospeso in `docs/TODO.md`.
