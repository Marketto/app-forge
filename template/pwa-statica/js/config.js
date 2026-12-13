// Scelte fatte alla creazione dell'app (tools/nuova-app.mjs le riscrive). Cambiale qui, non sparse nel codice.
export const CONFIG = {
  id: "__ID__",
  mascot: true,          // R01: mascotte sì/no
  music: false,          // R16: musica di sottofondo con interruttore
  version: "alto",       // R07: dove mostrare la versione: "alto" (accanto alla mascotte), "mascotte" (tenendola premuta), "impostazioni", "no"
  share: "alto",         // R07: dove mostrare Condividi: stesse scelte
  goatcounter: "",       // R15: codice del sito GoatCounter (https://<codice>.goatcounter.com); vuoto = statistiche spente
  sync: [],              // R18: "dropbox", "gdrive", "webdav" (da portare con la skill porta-funzione)
  background: false,     // R17: elaborazioni lunghe che continuano con l'app nascosta o lo schermo spento (Android)
  repo: "__REPO__",
  support: null,         // sostegno facoltativo: { type: "donazione", url: "https://…" } mostra «Sostieni il progetto»
  ads: null,             // pubblicità AdSense (skill pubblicita): { client: "ca-pub-…", {"client":"ca-pub-…","slots":{"fine":"1234567890"},"age":0} (JSON su una riga)
};
