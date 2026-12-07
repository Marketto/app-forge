# __NOME__ — guida per agenti (Claude, Codex, Cursor, Copilot, Gemini…)

PWA statica, senza build e senza server, pubblicata su GitHub Pages da `main`. Mascotte: **__MASCOTTE__** (__ANIMALE__).
Lingua di lavoro: italiano semplice. Tono conciso. Identificatori del codice in inglese.
Creata con [app-forge](https://github.com/Marketto/app-forge).

## Regole
**Verifica, non indovinare**: niente ipotesi presentate come cause o fatti; prima si controlla (codice, test, browser, documentazione, prova), altrimenti si dice «non verificato» e si chiede il dato che manca.
**Solo lettura**: se la richiesta dice «solo lettura», «solo elenco», «non modificare», niente scritture nel repo (nemmeno documenti).
**Per risparmiare token**: parti da `docs/MAPPA.md`, poi `grep -n`, poi leggi solo le righe utili; mai file interi né `vendor/`, `icons/`, lingue diverse da it/en.
**Regole comuni R00–R21: `.claude/skills/regole-app/SKILL.md` — leggile prima di ogni modifica.** Le regole scritte qui sotto vincono su quelle comuni.
Specifiche di quest'app:
1. Scelte fatte alla creazione (mascotte, musica, cloud, statistiche, pubblicità) in `js/config.js`: cambiale lì.
2. Prima i requisiti (`docs/REQUISITI.md`), poi il codice. Lavoro in sospeso in `docs/TODO.md`.
   Modifiche dell'interfaccia e funzioni nuove: prima la pagina di proposte da scegliere (skill `proposte`, archivio in `docs/proposte/`).
   **R00**: palette, varianti di interfaccia, mascotte, icone e stili si propongono sempre con quella pagina, mai solo a parole.
3. Consegna = `npm run verifica` verde (test, lingue, legali, interfaccia, audio), commit e push su `main` (skill `rilascio`). Gli hook controllano da soli lingue, legali, documenti, dati sensibili e firme dei commit (`tools/hooks/`, `.githooks/`).
4. Memoria del lavoro: scelte durature in `docs/decisioni/`, problemi risolti in `docs/CASISTICA.md` (leggila prima di indagare), fatto e perché in `docs/COMPLETATE.md`, licenze di ciò che viene da altri in `docs/LICENZE.md`.

## Router
| Se la richiesta parla di… | Skill | Agente | Modello · effort |
|---|---|---|---|
| dati, architettura, sicurezza, funzione complessa | — | `architetto` | opus · high |
| modifica dell'interfaccia, funzione nuova, palette, mascotte o qualsiasi alternativa grafica | `proposte` | `architetto` / `ui-kawaii` + `revisore` | opus · high |
| realizzare mascotte, icone e stile già scelti nella pagina di proposte | `mascotte-e-icone` | `ui-kawaii` | sonnet · medium |
| icona per registrare l'app presso un servizio cloud (R18, solo se richiesta) | `icona-cloud` (plugin app-forge, o copiata nell'app con il cloud) | `ui-kawaii` | sonnet · medium |
| testi, lingue | `traduzioni` (patch unica) | `traduttore` | sonnet · low |
| bug, «non funziona», errore | `indaga-bug` | — | sonnet · medium |
| «quel pulsante lì», indicare un punto | `segna-punto` | — | sonnet · low |
| schermata con un problema | `dottore-app` | `ui-kawaii` se è grafica | sonnet · medium |
| privacy, condizioni, testi da verificare contro il codice | `verifica-testi` | `verificatore-testi` | opus · high |
| «funziona?», prima del commit | `verifica` | `collaudatore` | haiku · low |
| versione, pubblicazione | `rilascio` | `rilascio` | haiku · low |
| revisione completa | `revisione` (plugin app-forge) | `revisore` + `revisore-correttezza` in parallelo ([istruzioni](https://raw.githubusercontent.com/Marketto/app-forge/main/.claude/agents/revisore.md) e [correttezza](https://raw.githubusercontent.com/Marketto/app-forge/main/.claude/agents/revisore-correttezza.md) per gli agenti senza plugin) | opus · high |
| richiesta ambigua | — | `router` | haiku · low |

Skill in `.claude/skills/<nome>/SKILL.md`, agenti in `.claude/agents/<nome>.md`, comandi rapidi (`/funzione`, `/traduci`, `/verifica`, `/bug`) in `.claude/commands/`. Agenti diversi da Claude Code: leggi quei file e seguili (ignora `model`/`effort`).
Una riga o un controllo noto: fallo direttamente.

## Mappa
```
index.html             shell: barra (Installa, Condividi, Musica, ?, Impostazioni), contenuto, piè con versione
css/style.css          token e temi (chiaro, scuro, alto contrasto, daltonici), componenti, animazioni
css/mascot.css         animazioni della mascotte (unica fonte, la usa anche il catalogo di app-forge)
css/icons.css          GENERATO da npm run font (non toccare)
js/app.js              avvio e collegamenti dell'interfaccia
js/config.js           scelte dell'app (R01, R15, R16, R18)
js/logic/              logica pura, testata (items, backup = esporta/importa)
js/i18n.js             t(), LINGUE (le 42 obbligatorie)
js/mascot.js           mascotte: scheda e unica fonte (funzione pura)
js/mascot-kit.js       kit della mascotte: occhi a strati, 8 stati, stili soft/cel, mini
js/mascot-live.js      mascotte viva: sguardo, tocco, carezza, abbraccio, react(), frasi, sonno
js/mascot-fx.js        effetti della mascotte: scintille, cuori, coriandoli
js/theme.js            temi        js/share.js   Condividi       js/install.js  Installa
js/update.js           aggiornamenti automatici             js/tour.js     wizard (passi con versione)
js/legal.js            consenso + scarico di responsabilità js/usage.js    statistiche anonime
js/music.js            musica facoltativa                    js/work.js     Worker per lavori lunghi
js/store.js            salvataggio locale                    js/version.js  versione
js/ads.js              pubblicità AdSense facoltativa (CONFIG.ads, riquadri .ad-slot; skill pubblicita)
js/lista.js            R21: liste aggiornate per chiave (niente pagina ricostruita), focus dopo l'eliminazione
js/tastiera.js         R21: tastiera solo quando serve (focus dei dialoghi sui touch, chiudiTastiera a fine azione)
sw.js                  cache offline
locales/, locales/legal/   testi e testi legali (42 lingue)
CHANGELOG.md           novità per versione
tools/                 i18n-check/merge, legal-check, privacy-check, docs-check, mappa, ui-audit + ui-geometria, icons + icona-app (R04, proporzioni di Ottoteca), build-font,
                       colors, audio-check + loudness, mascotte-check, mascotte-anteprima, versione, verifica, test-reporter,
                       commit-policy, hooks/
.githooks/             controlli git prima del commit (attivati da npm install)
docs/                  REQUISITI, TODO, MAPPA (generata), CASISTICA, COMPLETATE, LICENZE, decisioni/, proposte/
tests/                 node --test
```

## Comandi
```bash
npm test          # logica, versione, lingue, legali, privacy, documenti, mappa aggiornata, mascotte
npm run verifica  # tutti i controlli in fila, una riga ciascuno, senza fermarsi al primo errore (skill verifica)
npm run check     # 42 lingue, legali adattati, UI in 5 larghezze × 4 temi (axe), volume dell'audio
npm run serve     # http://localhost:8000
npm run icons     # icone dalla mascotte          npm run font   # font di icone
npm run mappa     # docs/MAPPA.md                 npm run audio  # volume di musica ed effetti (LUFS)
npm run versione -- minor --note "…" [--passo id=#sel]   # nuova versione in tutti i posti (skill rilascio)
npm run mascotte  # foglio della mascotte a 240, 96 e 48 px, chiaro e scuro (per la pagina di proposte)
```
