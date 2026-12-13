---
name: verifica-mascotte
description: Verificare e correggere mascotte e personaggi (R01–R04) e le icone che li mostrano. Usala per «controlla la mascotte», «l'icona la taglia».
---
# Verifica e correzione di mascotte e personaggi

> **Percorsi**: `tools/` è nella radice di app-forge (`${CLAUDE_PLUGIN_ROOT}` se usi il plugin). Creare una mascotte nuova: skill `mascotte-e-icone`.

**Nessuna modifica senza conferma**: prima il rapporto, poi l'elenco a caselle, poi solo ciò che il proprietario sceglie.

## 1. Cosa c'è (economico)
```bash
node ${CLAUDE_PLUGIN_ROOT}/tools/mascotte.mjs profilo --app .     # sorgenti, icone dei manifest, favicon, Android, iOS
node ${CLAUDE_PLUGIN_ROOT}/tools/mascotte.mjs controlla --app .   # manifest, versioni ritagliate fuori dal cerchio, icona vecchia, kit
```
Se la fonte non si trova dal nome, passala con `--sorgenti` (es. `app/app.js`, `scripts/make-icon.py`). Se l'elenco dei personaggi è dubbio, chiedilo.

## 2. A vista, criterio per criterio
- Criteri (fonte unica): `node ${CLAUDE_PLUGIN_ROOT}/tools/mascotte.mjs criteri`.
- Foglio: `node ${CLAUDE_PLUGIN_ROOT}/tools/mascotte.mjs foglio --app . --out docs/proposte/<data>-mascotte/prima.png` (ogni icona nel quadrato, nel cerchio come la ritaglia il telefono, a 48 e 32 px, su chiaro e scuro); con il kit anche `npm run mascotte` (espressioni a 240, 96, 48 px).
- Armonia e volume: guarda la mascotte grande; parti accostate, tangenti, ombre nere o luci da più lati sono ⚠️. Eccezione: con il kit in `forma: "classica"` (scelta già fatta) non sono difetti ma una proposta facoltativa, `forma: "volume"`, da mostrare nella pagina di proposte (R00).
- Per ogni criterio: ✅, ⚠️ o ❔ con la prova (file e riga, o zona del foglio). Non indovinare: ciò che non si vede è ❔.

## 3. Rapporto e conferma
Tabella breve: criterio → cosa non va → correzione proposta → cosa si rigenera. Poi elenco a caselle (una voce per correzione). Le correzioni grafiche (forma, colori, accessorio, posa, sfondo) passano dalla pagina di proposte prima/dopo (skill `proposte`, R00), con il foglio di prima e le varianti; si realizza solo la variante scelta.

## 4. Correggere
- Sempre nella **fonte unica**: kit → `SPEC`/`COLORS` in `js/mascot.js`; altre app → il loro generatore (indicato dal profilo o dal CLAUDE.md dell'app). Mai ritoccare PNG o SVG generati.
- Ogni personaggio corretto con gli stessi criteri e lo stesso stile della mascotte.
- **Se l'icona mostra la mascotte**, rigenera tutte le versioni dalla fonte, con `tools/icona-app.mjs` (regole R04): icona (~82%, centrata sugli occhi), maskable (tutto nel cerchio dell'80%), Android nativo con `adattiva: true` (cerchio di 66 dp su 108, mai la maskable), favicon dalla versione mini, Apple/iOS e store se ci sono.

## 5. Ricontrollo e consegna
`mascotte.mjs controlla` senza ⚠️, foglio `dopo.png` accanto a `prima.png` da mostrare, test dell'app. Poi, su conferma, skill `rilascio` (versione nuova, perché i telefoni prendano le icone).

**Pulizia**: restano i fogli e la pagina in `docs/proposte/`; a lavoro finito cancella le varianti non scelte e le copie di prova (es. in `/tmp`).
