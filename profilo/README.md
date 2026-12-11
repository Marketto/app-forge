# Profilo del proprietario

Ciò che in app-forge dipende da chi lo usa: tutto il resto (regole, skill, strumenti, modello) è generico e funziona con qualsiasi progetto.

- `apps.json`: autore (nome utente GitHub, usato per repo, licenza, testi legali e commit delle app nuove), titolo del catalogo, elenco delle app (animali già usati per le mascotte, catalogo).
- `APP.md`: da dove copiare le funzioni già fatte nelle proprie app (skill `porta-funzione`).
- `site/`: pagina del catalogo (`npm run catalogo`): stile, mascotte del catalogo, icone e schermate delle app (`npm run schermate`).

Senza profilo: `nuova-app` vuole `--autore`, il catalogo non si genera, gli altri strumenti non cambiano. Un altro profilo: `APP_FORGE_PROFILO=<cartella>`.
