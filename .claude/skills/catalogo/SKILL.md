---
name: catalogo
description: Catalogo del profilo del proprietario: aggiungi app, icone, schermate. Usala per «metti l'app nel catalogo».
---

> **Percorsi**: `profilo/`, `tools/` sono nella radice di app-forge; il catalogo esiste solo con il profilo del proprietario (`profilo/README.md`). Se lavori da un altro repo con il plugin, app-forge è in `${CLAUDE_PLUGIN_ROOT}`.
# Catalogo

Fonte unica: `profilo/apps.json`. Campi:
`id` (= nome del repo), `nome`, `repo`, `url`, `descrizione` (una riga, max ~80 caratteri), `categoria`,
`mascotte {nome, animale}`, `piattaforme`, `stack`, `colore`, `stato` (`attiva` | `prova` | `in sviluppo` | `nascosta`).
Facoltativi: `iconaManuale: true` (icona messa a mano in `profilo/site/icons/`, es. app native senza manifest),
`screenshot: { passi: ["testo da cliccare", …], generico: false }` per superare benvenuti e consensi.

1. Modifica `profilo/apps.json`.
2. `npm run schermate -- <id>` → `profilo/site/icons/<id>.png` (dal manifest dell'app) e `profilo/site/screenshots/<id>.jpg` (1280×800).
   Guarda la schermata: se c'è ancora un dialogo, aggiungi i `passi` e ripeti.
3. `npm test`, poi commit e push: `pages.yml` pubblica il catalogo.
Si aggiornano anche da sole (`schermate.yml`): quando cambia `profilo/apps.json` solo le app senza icona o schermata (`--mancanti`), ogni lunedì tutte. Se non puoi lanciare il passo 2 (niente browser o rete), basta il push: ci pensa il workflow in pochi minuti.

La pagina ha la mascotte di app-forge, **Forgino il leone** (fonte unica `profilo/site/mascot.mjs`: pagina e favicon), la versione presa da `.claude-plugin/plugin.json`, Condividi e la striscia «Cos'è app-forge» con le modalità d'uso (array `MODI` in `tools/build-catalog.mjs`). Cambi visibili: prima la skill `proposte`.

**Pulizia**: icone e schermate in `profilo/site/` sono il risultato e restano; cancella le prove e le copie scaricate per farle.
