# 0002. Controlli automatici con hook e regola sulle firme dei commit
Stato: accettata
Data: 2026-12-05
## Contesto
I controlli (dati sensibili, lingue, legali, documenti) giravano solo con `npm test`: si potevano dimenticare.
## Decisione
- Nelle app: hook di Claude Code (dopo le modifiche e prima di commit/push) e hook git (`.githooks/`, attivati da `npm install`); la CI rifà gli stessi controlli.
- La regola sulle firme dei commit (autore noreply, righe Co-Authored-By/Assisted-by) è **facoltativa**: `nuova-app` chiede se applicarla e la scrive in `tools/commit-policy.json`.
## Conseguenze
`tools/hooks/`, `.githooks/`, `tools/commit-policy.mjs`, `tools/privacy-check.mjs` (anche `--staged`, file grandi, termini protetti).
