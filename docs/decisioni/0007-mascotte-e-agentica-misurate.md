# 0007. Verifica delle mascotte e della soluzione agentica con due strumenti
Stato: accettata
Data: 2026-12-11

## Contesto
Il proprietario vuole che app-forge, su conferma, verifichi e corregga mascotte e personaggi delle app (icona compresa) e imposti o migliori documentazione, router, skill, agenti e strumenti per la massima resa con il minimo consumo di token. Fino a ora i criteri delle mascotte erano solo in una skill di disegno, e nessuno misurava quanto costa la parte agentica di un progetto: un'icona Android tagliata (2026-12-08) e le skill doppie tra copia locale e plugin si sono viste solo a occhio.

## Decisione
- `tools/mascotte.mjs`: criteri in una fonte unica (`CRITERI`), profilo (sorgenti, icone, Android, favicon), controlli ripetibili e un foglio PNG delle icone come le mostra il telefono. Il cerchio si misura sul contorno scuro della mascotte (R01), quindi anche con lo sfondo pieno; sullo sfondo scuro si rimanda al foglio. Provato su icone reali: trova un taglio vero (⚠️) e un margine stretto (❔).
- `tools/agentica.mjs`: token stimati di ciò che entra in ogni sessione (guida con gli @import, descrizioni di skill e agenti, plugin attivo) e controlli (router con nomi inesistenti, skill senza «quando», agenti senza modello, doppioni col plugin, percorsi sbagliati, file grandi senza mappa, output dei test).
- Skill `verifica-mascotte` e `agentica`: prima rapporto ed elenco a caselle, poi solo ciò che il proprietario sceglie; le scelte grafiche passano dalla pagina di proposte (R00).

## Conseguenze
**Misure.** I token sono una stima (≈ 3,5 caratteri per token): servono a confrontare prima e dopo, non come conto. Le soglie (2500 consigliati, 4000 massimo) lasciano spazio al lavoro: una guida con regole, router, mappa e comandi ci sta comodamente.

**Limiti.** I criteri di stile (originalità, kawaii, viso libero, cose che calzano) restano da guardare: lo strumento dà il foglio e i numeri, non il giudizio.

## Applicata ad app-forge e al modello (2026-12-11)
- Guida di app-forge: da ≈5060 a ≈2400 token per sessione (AGENTS.md e CLAUDE.md più corti, router con righe accorpate, descrizioni di skill e agenti di una frase con «Usala per…»).
- App nuove: skill, agenti e comandi non si copiano più (arrivano dal plugin attivo; gli altri agenti li leggono dai link nel router); AGENTS.md del modello rimanda alla mappa generata. Un'app appena creata: ≈2550 token, prima ≈3600 con le copie doppie.

## Pulizia dei file di lavoro (2026-12-12)
Regola del proprietario: file temporanei, report, schermate e copie di prova li cancella a fine attività chi li ha creati, quando non servono più; restano gli archivi voluti (`docs/proposte/`, `docs/decisioni/`). In app-forge (guida, regole comuni R20, modello, skill che creano file, test con `test.after`) e controllata da `agentica controlla` nei progetti: regola nella guida, skill/agenti/comandi che creano file senza dire di cancellarli, test con `mkdtemp` senza `rmSync`, file di lavoro non tracciati rimasti nel repo. Nei progetti si corregge su proposta e conferma.
