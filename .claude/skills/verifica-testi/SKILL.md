---
name: verifica-testi
description: Verifica indipendente che i testi dicano il vero - privacy, condizioni, descrizioni, novità, frasi della mascotte - confrontandoli con il codice. Usala dopo modifiche ai testi legali (R14), alle funzioni che toccano dati o rete, e prima di un rilascio importante.
---
# Verifica indipendente dei testi

1. Elenca cosa è cambiato: `git diff --name-only` su `locales/it.json`, `locales/en.json`, `locales/legal/it.json`, `README.md`, `CHANGELOG.md`, e sul codice che tocca dati, rete, statistiche, cloud.
2. Lancia l'agente `verificatore-testi` (contesto nuovo) passando **solo i percorsi e le chiavi cambiate**, non il contenuto: meno token, e non lo influenzi.
3. Applica i punti «da correggere»: si riscrive il testo perché dica ciò che fa il codice (o si corregge il codice se il testo è la scelta giusta: chiedi). Mai promesse più forti di quanto è verificato.
4. Porta le correzioni in tutte le lingue (skill `traduzioni`) e lancia `npm test`.
5. Se le correzioni hanno cambiato i testi legali, ripeti la verifica solo su quelli.
