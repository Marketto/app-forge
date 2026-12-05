---
description: Porta i testi nuovi in tutte le lingue con una patch unica (i testi inglesi cambiati: git diff locales/en.json)
argument-hint: [chiavi o nota]
---
Testi: $ARGUMENTS
Segui la skill `traduzioni`: `node tools/i18n-check.mjs --todo` → patch → `node tools/i18n-merge.mjs patch.json` → `node tools/i18n-check.mjs --tutte`.
