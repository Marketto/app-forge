# Casistica dei problemi già risolti

Si legge **prima** di indagare (skill `indaga-bug`, `dottore-app`); si aggiorna **dopo** ogni correzione che può ripetersi.
Formato: sintomo → causa → rimedio → dove.

| Sintomo | Causa | Rimedio | Dove |
|---|---|---|---|
| Riquadro del wizard sfalsato rispetto all'elemento | posizione calcolata una volta sola, durante lo scorrimento o prima che comparisse un elemento sopra | il riquadro segue l'elemento a ogni fotogramma finché il passo è aperto; niente transizioni sulla posizione | `template/pwa-statica/js/tour.js` (`place`, `topBars`), controllo `wizardCheck` in `ui-audit` |
| Elemento del wizard tagliato sotto una barra fissa | le barre fisse in alto non erano considerate | `topBars()` misura le barre fisse e ignora quella che contiene l'elemento | `template/pwa-statica/js/tour.js` |
| Icona di un'app tagliata nel catalogo | icona presa da una schermata | icona scaricata dal manifest e ridimensionata | `tools/screenshots.mjs` |
| App nel catalogo con il leone al posto della sua icona | app aggiunta senza generare icona e schermata | `npm run schermate -- <id>`; il workflow lo fa da solo per le app nuove (`--mancanti`) | `.github/workflows/schermate.yml` |
| Due app sullo stesso dominio si cancellano la cache a vicenda | nome della cache uguale | nome cache `<id>@versione` (la «@» non può stare in un id) | `template/pwa-statica/sw.js` |
| L'app si ricarica da sola al primo avvio | il service worker nuovo prendeva il controllo e scattava il ricaricamento anche alla prima installazione | ricaricare solo se c'era già un service worker | `template/pwa-statica/js/update.js` |
| Il consenso si poteva saltare | il dialogo si chiudeva con Esc | dialogo di consenso che non si chiude senza scelta | `template/pwa-statica/js/legal.js` |
| Telefoni che non ricevono l'aggiornamento | versione diversa tra file | versione unica in `js/version.js`, test che confronta tutti i posti | `template/pwa-statica/tests/version.test.mjs` |
| Agente che si perde dopo una rinomina | percorsi vecchi nei documenti | `tools/docs-check.mjs` in `npm test` | `tools/docs-check.mjs` |
| Simbolo grigio chiaro invisibile sull'adesivo | SVG scaricato con `fill` sulla radice | colori del simbolo portati al colore del tratto | `tools/box-icon.mjs` (`symbol24`) |
| `npm test` rosso su privacy-check dopo aver aggiunto test | token, chiavi o email finti scritti per intero nei test | comporre i valori a runtime (`"ghp" + "_" + …`), email solo `@example.com` | `tests/controlli.test.mjs` |
| Un nome di file eseguiva comandi nel controllo dei dati | `git show` lanciato in una shell con il nome del file | `execFileSync` senza shell ed elenco con `-z` | `tools/privacy-check.mjs` |
| Prova nel browser che si blocca o «Target page closed» nel contenitore | Chromium senza memoria condivisa sufficiente (`/dev/shm` piccolo) | lanciare con `args: ["--disable-dev-shm-usage"]` | script Playwright di prova |
| Clic di Playwright sulla mascotte che va in timeout | la mascotte respira sempre, quindi non è mai «ferma» | `click({ force: true })` o `page.mouse.click(x, y)`; chiudere prima consenso e tour | prove dei gesti della mascotte |
| Test di nuova-app verde anche con i test dell'app rotti | `node --test` lanciato da un test eredita `NODE_TEST_CONTEXT` ed esce con 0 | togliere `NODE_TEST_CONTEXT` dall'ambiente del processo figlio | `tests/strumenti.test.mjs`, `tools/verifica.mjs` |
| `npm test` appeso per sempre | un'asserzione fallita prima di chiudere il server MCP lanciato dal test | chiusura nel `t.after()` | `tests/mcp.test.mjs` |
| «SÌ» non riconosciuto in una regex | `\b` di JavaScript non vede le lettere accentate come lettere | `(?=\s|$)` al posto di `\b`; l'esito si legge solo a fine riga | `tools/proposte-esiti.mjs` |
| Fallimento «noto» del modello (`sw.test`, icone) | cartella `icons/` vuota rimasta in locale: il test guardava la cartella, non i file | controllare `icons/*.png` | `template/pwa-statica/tests/sw.test.mjs` |
| `ui-audit`: «wizard … passo 2: riquadro sfalsato di 19px» ma il riquadro è giusto | il controllo prendeva come bersaglio l'elemento più interno abbastanza grande: con il kit della mascotte era `g.m-body`, non `#mascot` | il bersaglio è l'elemento più aderente al riquadro (`bersaglio()` in `tools/ui-geometria.mjs`, con test) | `template/pwa-statica/tools/ui-audit.mjs`, `tools/ui-geometria.mjs` |
| Dopo un'azione la pagina torna in cima, il focus si perde (R21) | la schermata si ricostruisce da capo (`main.innerHTML = …` o `replaceChildren` di tutta la lista) o si ricarica (`location.reload()`) | aggiornare per chiave solo le parti toccate (`aggiornaLista`), focus all'elemento vicino (`focusDopo`); `npm run ui` lo misura | `template/pwa-statica/js/lista.js`, `tools/ui-audit.mjs` |
| Tastiera del telefono aperta senza aver toccato un campo; la pagina non si adatta (Kapibo e altre) | focus automatico sul primo campo a ogni apertura di dialogo (Kapibo `js/app.js:298`); meta viewport senza `interactive-widget`: da Chrome 108 su Android la tastiera ridimensiona solo la vista visibile, non la pagina | `interactive-widget=resizes-content` nel meta viewport; sui touch focus al titolo del dialogo (`focusDialogo`), `chiudiTastiera` a fine azione. Non riprodotto su un telefono vero: chiusura del dialogo e focus provati in Chromium | `template/pwa-statica/js/tastiera.js`, `index.html`, `tools/controlla-app.mjs` |
