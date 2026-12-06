---
name: pubblicita
description: Pubblicità con Google AdSense in un'app (solo se il proprietario la vuole) - regole di AdSense, punti proposti con mockup nella pagina di proposte, consenso, privacy e ads.txt. Usala quando alla domanda «Sostegno» si sceglie la pubblicità, o per «metti la pubblicità», «AdSense».
---

# Pubblicità (AdSense)

Si chiede sempre, non si mette mai da soli: domanda «Sostegno» di `nuova-app` («Niente» / «Donazione» / «Pubblicità AdSense») e di `migliora-app`.
Un'app con pubblicità è uso commerciale: chi non è l'autore di app-forge serve la [licenza commerciale](https://github.com/Marketto/app-forge/blob/main/COMMERCIALE.md).

## 1. Regole (lette dal regolamento AdSense il 2026-12-06: ricontrolla le fonti prima di cambiarle)
Fonti: [norme del programma](https://support.google.com/adsense/answer/48182), [posizionamento](https://support.google.com/adsense/answer/1346295), [schermate senza contenuti](https://support.google.com/publisherpolicies/answer/11112688), [più annunci che contenuti](https://support.google.com/publisherpolicies/answer/11169917), [privacy](https://support.google.com/adsense/answer/1348695), [consenso EEA/UK/CH](https://support.google.com/adsense/answer/13554116), [età](https://support.google.com/adsense/answer/9009582), [ads.txt](https://support.google.com/adsense/answer/9785052).
- **Lontano da ciò che si tocca**: pulsanti, link, campi, menu, navigazione, giochi. Lo strumento tiene almeno 48 px (soglia di app-forge, non di Google; per i giochi Google consiglia almeno 150 px → `--min 150`).
- **Mai** in finestre o dialoghi (impostazioni, consenso, wizard), su schermate senza contenuto (vuota, errore, grazie, accesso, caricamento), su schermate di messaggi privati, sopra o sotto contenuti in modo da coprirli, né con più annunci che contenuti.
- **Riconoscibile**: etichetta solo «Pubblicità» (in inglese «Advertisements»), mai titoli fuorvianti; niente immagini o contenuti che sembrano annunci accanto.
- **Niente spinte al clic**: nessuna frase tipo «clicca gli annunci», «sostienici» vicino agli annunci (il link Donazione resta lontano), nessuna freccia o animazione che punta all'annuncio. **La mascotte non guarda, non indica e non commenta mai gli annunci.**
- **Non toccare il codice** di AdSense né il clic (niente nuove finestre, niente refresh automatici). Unità display «Responsive» di AdSense con misura esatta per larghezza (320×100 o 728×90 secondo la colonna, scelta da `js/ads.js`; [fonte](https://support.google.com/adsense/answer/9183363)).
- **Niente traffico non valido**: il proprietario non clicca mai i propri annunci; bot, test e schermate non devono caricarli (`js/ads.js` si spegne con `navigator.webdriver` e in locale, `tools/screenshots.mjs` blocca i domini di AdSense).
- **Quando**: mai sopra il wizard o una finestra, solo con contenuto vero (nel modello `ADS_MIN` elementi in `js/app.js`; sotto quel numero il riquadro si nasconde di nuovo).
- **Consenso**: in EEA, UK e Svizzera serve una CMP certificata da Google con TCF → si usa quella di Google (AdSense → Privacy e messaggi → Regolamenti europei), non il consenso dell'app. La revoca è obbligatoria: AdSense aggiunge da solo il suo link; il pulsante «Impostazioni privacy e cookie» nel piè (`#adsPrivacy`) è un accesso in più dentro l'app ([fonte](https://support.google.com/adsense/answer/10959060)). Le statistiche anonime (R15) restano a parte.
- **Privacy (R14)**: cookie di terze parti compresa Google, opt-out da Impostazioni annunci e da aboutads.info, fornitori e reti terze con i loro link (rimando al messaggio di Google), base del consenso, revoca, dati fuori dall'UE. `annunci applica` riscrive riassunto, paragrafi 1, 3 e 4 e il piè (it/en; nelle altre lingue mette il testo inglese da tradurre con la skill `traduzioni`). Poi skill `verifica-testi`: è un testo proposto, non verificato da un legale.
- **Minori**: app per bambini `--eta 1` (annunci adatti, niente personalizzati; testo della privacy dedicato), per adolescenti `--eta 2`.
- **Sito e ads.txt**: le app su `<utente>.github.io/<app>` si registrano in AdSense come sito `<utente>.github.io` (github.io è nella lista dei suffissi pubblici); `ads.txt` va nella radice, cioè nel repo `<utente>/<utente>.github.io` (o nel dominio proprio), che deve avere una home con contenuto. App Android (TWA): non verificato che AdSense la ammetta (le norme parlano di pagine web e WebView approvate); su Play servono anche la dichiarazione «Contiene annunci» e, per i bambini, le norme Families.

## 2. Proposte (R00)
```bash
node ${CLAUDE_PLUGIN_ROOT}/tools/annunci.mjs proponi --app . --dati esempio.json [--dest docs/proposte/<data>-annunci] [--min 48]
```
`esempio.json`: chiavi di `localStorage` con dati realistici (nel modello `{"<id>:v1": {"items": [...]}}`), perché gli annunci si giudicano sulla schermata piena; senza dati quasi tutto viene scartato. Usa Playwright e sharp dell'app (`npm install`) o di app-forge; `CHROMIUM_PATH` se il browser non è quello di Playwright.
Apre l'app nel browser senza caricare annunci veri, prova un riquadro «Pubblicità» prima di ogni blocco di `<main>` e in fondo, scarta i punti vietati (controlli e mascotte vicini, poco contenuto, troppo spazio, punti non presenti a tutte le larghezze o già occupati) e per ognuno ammesso salva prima/dopo per telefono e computer. Genera la spec (un id stabile per punto, ricavato dall'ancora) e il comando per la pagina di proposte. Pubblica la pagina e **aspetta il prompt di risposta**.

## 3. Realizzazione (solo i punti scelti)
1. Esiti nella spec: `node ${CLAUDE_PLUGIN_ROOT}/tools/proposte-esiti.mjs <spec> - <<'EOF'` … `EOF`.
2. `node ${CLAUDE_PLUGIN_ROOT}/tools/annunci.mjs applica --app . --spec <spec> --client ca-pub-… [--eta 0|1|2]`: tutto o niente, si può rilanciare per aggiungere punti (i numeri già messi restano). Scrive `CONFIG.ads` in `js/config.js`, i riquadri `<aside class="ad-slot">` nei punti approvati (`index.html`), i testi legali e il piè, e stampa avvisi e cosa resta da fare (sito, `ads.txt` con la riga esatta, unità, messaggio di consenso, traduzioni). Solo app dal modello: le altre a mano con le stesse regole.
3. In AdSense crea un'unità display «Responsive» per ogni punto e scrivi il suo numero in `CONFIG.ads.slots` (lo strumento lascia i nomi dei punti con valore vuoto).
4. Skill `verifica`, poi `rilascio` (privacy cambiata → `POLICY_VERSION`, la gestisce `npm run versione`).
