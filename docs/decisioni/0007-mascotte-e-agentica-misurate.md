# 0007. Verifica delle mascotte e della soluzione agentica con due strumenti
Stato: accettata
Data: 2026-12-11

## Contesto
Il proprietario vuole che app-forge, su conferma, verifichi e corregga mascotte e personaggi delle app (icona compresa) e imposti o migliori documentazione, router, skill, agenti e strumenti per la massima resa con il minimo consumo di token. Fino a ora i criteri delle mascotte erano solo in una skill di disegno, e nessuno misurava quanto costa la parte agentica di un progetto: l'icona Android di SuriClean tagliata (2026-12-08) e le skill doppie tra copia locale e plugin si sono viste solo a occhio.

## Decisione
- `tools/mascotte.mjs`: criteri in una fonte unica (`CRITERI`), profilo (sorgenti, icone, Android, favicon), controlli ripetibili e un foglio PNG delle icone come le mostra il telefono. Il cerchio si misura sul contorno scuro della mascotte (R01), quindi anche con lo sfondo pieno; sullo sfondo scuro si rimanda al foglio. Tarato sulle 11 app: trova il vecchio taglio di SuriClean (⚠️) e il margine stretto del vecchio Hoppy (❔).
- `tools/agentica.mjs`: token stimati di ciò che entra in ogni sessione (guida con gli @import, descrizioni di skill e agenti, plugin attivo) e controlli (router con nomi inesistenti, skill senza «quando», agenti senza modello, doppioni col plugin, percorsi sbagliati, file grandi senza mappa, output dei test).
- Skill `verifica-mascotte` e `agentica`: prima rapporto ed elenco a caselle, poi solo ciò che il proprietario sceglie; le scelte grafiche passano dalla pagina di proposte (R00).

## Conseguenze
**Misure.** I token sono una stima (≈ 3,5 caratteri per token): servono a confrontare prima e dopo, non come conto. Le soglie (2500 consigliati, 4000 massimo) vengono dal giro sulle app: le guide più usate stanno tra 1300 e 3500.

**Limiti.** I criteri di stile (originalità, kawaii, viso libero, cose che calzano) restano da guardare: lo strumento dà il foglio e i numeri, non il giudizio.
