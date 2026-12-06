// Scelte fatte alla creazione dell'app (tools/nuova-app.mjs le riscrive). Cambiale qui, non sparse nel codice.
export const CONFIG = {
  id: "__ID__",
  mascot: true,          // R01: mascotte sì/no
  music: false,          // R16: musica di sottofondo con interruttore
  goatcounter: "",       // R15: codice del sito GoatCounter (https://<codice>.goatcounter.com); vuoto = statistiche spente
  sync: [],              // R18: "dropbox", "gdrive", "webdav" (da portare da Kapibo con la skill porta-funzione)
  background: false,     // R17: elaborazioni lunghe che continuano con l'app nascosta o lo schermo spento (Android)
  repo: "Marketto/__ID__",
  support: null,         // sostegno facoltativo: { type: "donazione", url: "https://…" } mostra «Sostieni il progetto»
  ads: null,             // pubblicità AdSense (skill pubblicita): { client: "ca-pub-…", {"client":"ca-pub-…","slots":{"fine":"1234567890"},"age":0} (JSON su una riga)
};
