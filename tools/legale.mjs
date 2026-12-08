#!/usr/bin/env node
// R14 Privacy, condizioni e norme dei paesi in cui l'app può essere usata (skill legale).
// Guarda cosa fa davvero l'app (statistiche, cloud, IA, pubblicità, fotocamera, CDN, bambini, uso commerciale…)
// e controlla che i testi legali lo dicano, con le norme che ogni cosa fa scattare. È un controllo veloce a parole
// chiave, non un parere legale: i dubbi (❔) si chiudono leggendo i testi (skill verifica-testi) o con un professionista.
//   node tools/legale.mjs profilo  --app <cartella>          funzioni trovate e norme che si applicano
//   node tools/legale.mjs controlla --app <cartella> [--json] [--bambini] [--commerciale]
// Uscita 1 se c'è almeno un ⚠️ (testo che manca o che contraddice il codice).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SALTA = /(^|\/)(node_modules|vendor|\.git|dist|_site|docs\/proposte|tests?|shots|\.claude)(\/|$)/;
const CODICE = /\.(m?js|ts|tsx|jsx|html|json|kt|swift|rs|py)$/;

/** File di testo dell'app (percorso relativo → contenuto), senza dipendenze, test e generati. */
export function leggiApp(dir) {
  const out = {};
  (function walk(d, depth) {
    if (depth > 6) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name), rel = path.relative(dir, p).split(path.sep).join("/");
      if (SALTA.test(rel)) continue;
      if (e.isDirectory()) walk(p, depth + 1);
      else if ((CODICE.test(e.name) || /\.md$|^LICENSE/.test(e.name)) && fs.statSync(p).size < 2_000_000) out[rel] = fs.readFileSync(p, "utf8");
    }
  })(dir, 0);
  return out;
}

/** Testi legali per lingua (it, en): file con privacy/condizioni/legal nel nome, o le chiavi legali delle lingue. */
export function testiLegali(files) {
  const per = { it: "", en: "" };
  for (const [f, t] of Object.entries(files)) {
    if (/privacy[-_]?check|legal[-_]?check|annunci|legale\.mjs/.test(f)) continue;
    const legale = /(^|\/)(legal|privacy|terms|condizion|PRIVACY|TERMS)/i.test(f);
    const lang = /(^|[./_-])en([./_-]|$)/.test(f) ? "en" : /(^|[./_-])it([./_-]|$)/.test(f) ? "it" : null;
    if (legale) { if (lang) per[lang] += "\n" + t; else { per.it += "\n" + t; per.en += "\n" + t; } }
    else if (lang && /(^|\/)(locales|i18n|lang)\//.test(f)) {
      // Lingue con le chiavi legali dentro (es. "legal.p1"): solo quelle righe.
      per[lang] += "\n" + t.split("\n").filter(r => /^\s*["']?[\w.-]*(legal|privacy|terms|tos|condizion)[\w.-]*["']?\s*:/i.test(r)).join("\n");
    }
  }
  return per;
}

/** Funzioni dell'app che contano per privacy e norme. */
export function rileva(files, { bambini = false, commerciale = false } = {}) {
  // Solo il codice che gira nell'app: niente strumenti di sviluppo (tools/, scripts/), lingue e testi legali.
  const codice = Object.entries(files).filter(([f]) => CODICE.test(f) && !/(^|\/)(locales|i18n|lang|tools|scripts)\//.test(f) && !/legal/i.test(f)).map(([, t]) => t).join("\n");
  const cfg = Object.entries(files).find(([f]) => /(^|\/)js\/config\.js$/.test(f))?.[1] || "";
  const ha = re => re.test(codice);
  const f = {
    statistiche: /goatcounter:\s*"[^"]+"/.test(cfg) || ha(/https:\/\/[\w-]+\.goatcounter\.com|data-goatcounter=|plausible\.io\/js|umami\.is\/script/),
    cloud: ha(/dropboxapi\.com|api\.dropbox\.com|googleapis\.com\/(drive|upload\/drive)|graph\.microsoft\.com|onedrive/i),
    ia: ha(/api\.anthropic\.com|api\.openai\.com|generativelanguage\.googleapis\.com|api\.mistral\.ai|api\.groq\.com|openrouter\.ai/),
    pubblicita: ha(/\bca-pub-\d{10,}/) || /ca-pub-\d{10,}/.test(cfg),
    fotocamera: ha(/getUserMedia\([^)]*video|capture=["']?(environment|user)|android\.permission\.CAMERA|NSCameraUsageDescription/),
    microfono: ha(/getUserMedia\(\s*\{[^}]*audio\s*:\s*true|android\.permission\.RECORD_AUDIO|NSMicrophoneUsageDescription/),
    posizione: ha(/geolocation\.(getCurrentPosition|watchPosition)|ACCESS_FINE_LOCATION|NSLocationWhenInUse/),
    cdn: ha(/https:\/\/(cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com)/),
    googleFonts: ha(/fonts\.googleapis\.com|fonts\.gstatic\.com/),
    reteLocale: ha(/RTCPeerConnection|NsdManager|multicast|mDNS/i),
    android: Object.keys(files).some(f => /twa-manifest\.json$|(^|\/)android\/app\/build\.gradle|AndroidManifest\.xml$/.test(f)),
    bambini: bambini || /age"?:\s*[12]\b/.test(cfg) || /pubblico"?:\s*"bambini"/.test(cfg),
    commerciale, // ricavi (licenze vendute, abbonamenti): lo dice il proprietario; la pubblicità lo attiva da sola
  };
  f.commerciale ||= f.pubblicita;
  return f;
}

// Fornitori riconosciuti nel codice: il nome deve comparire nella privacy.
const FORNITORI = [
  [/dropboxapi|api\.dropbox/, "Dropbox"], [/googleapis\.com\/(drive|upload)/, "Google"], [/graph\.microsoft|onedrive/i, "Microsoft"],
  [/api\.anthropic/, "Anthropic"], [/api\.openai/, "OpenAI"], [/generativelanguage\.googleapis/, "Google"], [/api\.mistral/, "Mistral"], [/api\.groq/, "Groq"], [/openrouter/, "OpenRouter"],
  [/cdn\.jsdelivr/, "jsDelivr"], [/unpkg\.com/, "unpkg"], [/cdnjs\.cloudflare/, "Cloudflare"], [/fonts\.(googleapis|gstatic)/, "Google"],
];

/** Norme che si applicano, per spiegare il profilo (fonti nella skill legale). */
export function norme(f) {
  const n = ["GDPR (UE, art. 13: cosa dire nell'informativa) e direttiva ePrivacy 2002/58/CE (memoria del dispositivo)", "UK GDPR, nLPD svizzera, LGPD brasiliana: diritti equivalenti, coperti da un'informativa di livello GDPR", "Codice del consumo (art. 66-bis) e art. 1229 c.c.: limiti a ciò che le condizioni possono escludere"];
  if (f.ia) n.push("AI Act, art. 50 (dal 2 agosto 2026): dire chiaramente quando si parla o si lavora con un'IA");
  if (f.pubblicita) n.push("Regolamento AdSense e consenso TCF in EEA/UK/CH (skill pubblicita)");
  if (f.bambini) n.push("GDPR art. 8 (età del consenso digitale: 13–16 anni, in Italia 14) e, se l'app è rivolta a bambini sotto i 13 anni negli Stati Uniti, COPPA");
  if (f.commerciale) n.push("Direttiva (UE) 2024/2853 sulla responsabilità per prodotti difettosi (prodotti messi sul mercato dopo l'8 dicembre 2026): il software libero è escluso solo fuori da un'attività commerciale");
  if (f.android) n.push("Google Play: sezione Sicurezza dei dati coerente con la privacy, link pubblico all'informativa");
  return n;
}

/**
 * Controlli: [{ livello: "⚠️"|"❔", lingua, cosa, correzione }].
 * testi = { it, en } (testi legali), f = funzioni (rileva), files = per i controlli sul codice e sulle lingue.
 */
export function controlla(testi, f, files = {}) {
  const out = [], codice = Object.entries(files).filter(([p]) => CODICE.test(p) && !/(^|\/)(tools|scripts)\//.test(p)).map(([, t]) => t).join("\n");
  const lingue = Object.keys(testi).filter(l => testi[l].trim());
  const add = (livello, cosa, correzione, lingua = "") => out.push({ livello, lingua, cosa, correzione });
  if (!lingue.length) { add("⚠️", "Nessun testo legale trovato (privacy e condizioni d'uso)", "parti dal modello: template/pwa-statica/locales/legal/ (skill legale)"); return out; }
  for (const l of lingue) {
    const t = testi[l], c = (re, livello, cosa, corr) => { if (!re.test(t)) add(livello, cosa, corr, l); };
    // GDPR art. 13: le informazioni che l'informativa deve dare.
    c(/titolare|controller|chi è responsabile|who is responsible|responsabile del trattamento/i, "⚠️", "Chi è responsabile (titolare) e come contattarlo", "sezione «titolare» del modello");
    c(/art\.? ?6|base giuridica|basi giuridiche|legal bas[ie]s|legittimo interesse|legitimate interest/i, "⚠️", "Finalità e basi giuridiche (art. 6 GDPR)", "sezione «finalita» del modello");
    c(/per quanto tempo|how long|conservat|conservaz|retention|retain|finché non|until you/i, "⚠️", "Per quanto tempo si conservano i dati", "sezione «conservazione» del modello");
    c(/diritt|rights|accesso|access/i, "⚠️", "Diritti dell'interessato (art. 15–22 GDPR)", "sezione «diritti» del modello");
    c(/garante|supervisory|autorità di controllo|reclamo|complaint|data protection authority/i, "⚠️", "Diritto di reclamo all'autorità di controllo", "nella sezione «diritti»: Garante in Italia o l'autorità del paese dell'utente");
    c(/stati uniti|united states|extra[- ]?ue|fuori dall'unione|outside the (eu|european)|trasferiment|transfer/i, "⚠️", "Trasferimenti fuori dall'UE (GitHub e altri fornitori USA)", "sezione «trasferimenti» del modello");
    c(/minor|bambin|children|child|under 1[3-6]/i, "⚠️", "Minori", "sezione «minori» del modello");
    c(/localstorage|indexeddb|memoria del browser|browser storage|sul (tuo )?dispositivo|on (your|this) device/i, "⚠️", "Dove restano i dati (memoria del dispositivo)", "sezione «dove» del modello");
    c(/uk gdpr|regno unito|united kingdom|nlpd|fadp|svizzera|switzerland|lgpd|brasile|brazil/i, "❔", "Utenti fuori dall'UE (Regno Unito, Svizzera, Brasile…)", "una frase nella sezione «diritti», come nel modello");
    // Condizioni.
    if (/limitazione di responsabilit|limitation of liability|non rispond|not liable|non è responsabile|is not responsible/i.test(t))
      c(/1229|dolo|colpa grave|gross negligence|wilful|willful|personal injury|danni alla persona/i, "⚠️", "La limitazione di responsabilità non fa salvi dolo, colpa grave e danni alla persona (art. 1229 c.c., norme dei consumatori)", "sezione «responsabilita» del modello");
    c(/consumator|consumer/i, "⚠️", "Legge applicabile senza togliere al consumatore le tutele del suo paese", "sezione «legge» del modello (art. 66-bis Codice del consumo)");
    // Cose da non lasciare.
    if (/\[(da adattare|to adapt|aggiungi|add )[^\]]*\]/i.test(t)) add("⚠️", "Parti del modello non ancora adattate ([…])", "riscrivile con ciò che fa l'app", l);
    const mail = t.match(/[\w.+-]+@(gmail|googlemail|yahoo|hotmail|outlook|live|libero|icloud|me|virgilio|tiscali)\.[a-z]{2,}/i);
    if (mail) add("⚠️", "Email personale nel testo pubblico", "come contatto usa la pagina delle segnalazioni del repo (R14, R20)", l);
    // Funzioni dell'app.
    if (f.statistiche) { c(/goatcounter|plausible|umami|statistic/i, "⚠️", "Statistiche d'uso: servizio usato", "sezioni «finalita» e «destinatari»"); c(/consens|consent/i, "⚠️", "Statistiche solo con consenso e come revocarlo", "sezioni «finalita» e «diritti»"); }
    if (f.cloud) c(/dropbox|google drive|onedrive|cloud/i, "⚠️", "Salvataggio nel cloud: fornitore, dati inviati, trasferimenti", "sezioni «destinatari» e «trasferimenti»");
    if (f.ia) c(/intelligenza artificiale|\bIA\b|\bAI\b|artificial intelligence/i, "⚠️", "IA: quale servizio, che cosa riceve, che le risposte possono sbagliare", "sezioni «destinatari», «trasferimenti» e «consulenza»");
    if (f.pubblicita) c(/adsense/i, "⚠️", "Pubblicità AdSense: cookie di terzi, consenso, revoca", "skill pubblicita (annunci applica)");
    if (f.fotocamera) c(/fotocamera|camera|foto|photo/i, "⚠️", "Fotocamera: a cosa serve, se le immagini restano sul dispositivo", "sezioni «dati» e «dove»");
    if (f.microfono) c(/microfono|microphone|audio/i, "⚠️", "Microfono: a cosa serve, se l'audio resta sul dispositivo", "sezioni «dati» e «dove»");
    if (f.posizione) c(/posizione|location|geolocal/i, "⚠️", "Posizione: a cosa serve, se resta sul dispositivo", "sezioni «dati» e «dove»");
    if (f.reteLocale) c(/rete locale|local network|lan\b|wi-?fi/i, "⚠️", "Dati scambiati sulla rete locale", "sezione «dati»");
    if (f.bambini) {
      c(/genitor|parent/i, "⚠️", "App per bambini: consenso di un genitore sotto l'età del consenso digitale (GDPR art. 8)", "sezione «minori»");
      c(/coppa|13 anni|under 13|sotto i 13/i, "❔", "App per bambini negli Stati Uniti: COPPA (sotto i 13 anni)", "sezione «minori»: niente dati personali dei bambini senza consenso verificabile dei genitori");
    }
    if (f.android) c(/google play|play store|android/i, "❔", "App su Google Play: la privacy deve corrispondere alla sezione Sicurezza dei dati", "sezione «destinatari» o una frase nel riassunto");
  }
  // Fornitori trovati nel codice ma non nominati (in nessuna lingua).
  const tutti = lingue.map(l => testi[l]).join("\n");
  for (const [re, nome] of FORNITORI) if (re.test(codice) && !new RegExp(nome, "i").test(tutti)) add("⚠️", `${nome}: usato dall'app ma non nominato nella privacy`, "sezioni «destinatari» e «trasferimenti»");
  // Uso commerciale: promemoria sempre, non basta una parola nel testo.
  if (f.commerciale) add("❔", "Uso commerciale (pubblicità, licenza a pagamento): niente esenzione per il software libero gratuito (direttiva 2024/2853) e la responsabilità per prodotti difettosi non si esclude con le condizioni", "fai rivedere condizioni e privacy da un professionista");
  if (f.googleFonts) add("❔", "Font da Google Fonts: il browser manda l'IP a Google a ogni apertura", "meglio i font nell'app (come il modello); altrimenti va detto nella privacy");
  if (f.ia) {
    const lingueUI = Object.entries(files).filter(([p]) => /(^|\/)(locales|i18n|lang)\/(it|en)\.(json|js)$/.test(p)).map(([, t]) => t).join("\n");
    if (!/intelligenza artificiale|\bIA\b|\bAI\b|artificial intelligence/i.test(lingueUI)) add("⚠️", "AI Act art. 50: nell'interfaccia non c'è un avviso che si sta usando un'IA", "una frase vicino alla funzione (es. «Risposta generata con l'IA: può sbagliare»)");
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [cmd] = process.argv.slice(2), arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
  const app = path.resolve(arg("--app") || ".");
  if (!["profilo", "controlla"].includes(cmd) || !fs.existsSync(app)) {
    console.log("Uso: node tools/legale.mjs profilo|controlla --app <cartella> [--json] [--bambini] [--commerciale]");
    process.exit(cmd ? 1 : 0);
  }
  const files = leggiApp(app), f = rileva(files, { bambini: process.argv.includes("--bambini"), commerciale: process.argv.includes("--commerciale") });
  if (cmd === "profilo") {
    const si = Object.entries(f).filter(([, v]) => v).map(([k]) => k);
    console.log(`Funzioni che contano: ${si.join(", ") || "nessuna oltre all'app sul dispositivo"}\nNorme:\n- ${norme(f).join("\n- ")}\nNon è un parere legale: per un uso commerciale fai rivedere i testi da un professionista.`);
  } else {
    const r = controlla(testiLegali(files), f, files);
    if (process.argv.includes("--json")) console.log(JSON.stringify({ funzioni: f, risultati: r }, null, 2));
    else console.log(r.length ? r.map(x => `${x.livello} ${x.lingua ? `[${x.lingua}] ` : ""}${x.cosa} — ${x.correzione}`).join("\n") : "Testi legali: nessun problema trovato (controllo a parole chiave)");
    process.exit(r.some(x => x.livello === "⚠️") ? 1 : 0);
  }
}
