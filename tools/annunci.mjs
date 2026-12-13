// Skill pubblicita: punti per gli annunci AdSense proposti con mockup (R00) e poi applicati solo dove approvati.
//   node tools/annunci.mjs proponi --app <cartella> [--dest docs/proposte/<data>-annunci] [--min 48] [--dati esempio.json]
//   node tools/annunci.mjs applica --app <cartella> --spec <spec.json> --client ca-pub-… [--eta 0|1|2]
// Regole (lette dal regolamento AdSense, fonti nella skill): lontano da pulsanti, link e campi (soglia di app-forge: 48 px),
// mai in finestre, wizard o schermate senza contenuto, etichetta «Pubblicità», unità a misura fissa (320×100, 728×90).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const MIN_GAP = 48; // px tra annuncio ed elementi da toccare (scelta di app-forge, non di Google)
export const MAX_SHARE = 0.3; // quota massima dello schermo occupata dall'annuncio
export const MASCOT_FACTOR = 1.5; // la mascotte si tocca spesso e attira lo sguardo: più distanza (niente attenzione sugli annunci)
export const MIN_TESTO = 80; // caratteri di contenuto vero (senza pulsanti, campi, intestazione e piè)
const SIZES = [[728, 90], [320, 100]]; // le stesse di template/pwa-statica/js/ads.js
const ME = path.dirname(fileURLToPath(import.meta.url));

/** Id stabile di un punto, ricavato dall'ancora (non dall'ordine): «#lista» → «lista», «</main>» → «fine». */
export function slotId(ancora) {
  return ancora === "</main>" ? "fine" : ancora.slice(1).replace(/[^\w-]/g, "").toLowerCase() || "punto";
}

/** Distanza minima tra due rettangoli (0 se si toccano o si sovrappongono). */
export function distanza(a, b) {
  const dx = Math.max(0, b.left - a.right, a.left - b.right), dy = Math.max(0, b.top - a.bottom, a.top - b.bottom);
  return Math.hypot(dx, dy);
}

/** Esito di un punto misurato nel browser: ammesso o scartato con il motivo (in italiano, per la pagina). */
export function giudica({ ad, controls, viewport, testo }, min = MIN_GAP) {
  if (testo < MIN_TESTO) return { ok: false, motivo: "schermata con poco contenuto (vietato: annunci su schermate senza contenuto)" };
  const lim = c => (c.mascotte ? Math.round(min * MASCOT_FACTOR) : min);
  const misure = controls.map(c => ({ ...c, d: distanza(ad, c) }));
  const troppo = misure.filter(c => c.d < lim(c)).sort((x, y) => x.d - y.d)[0];
  if (troppo) return { ok: false, motivo: `a ${Math.round(troppo.d)} px da «${troppo.nome}» (servono ${lim(troppo)} px${troppo.mascotte ? ": la mascotte non deve attirare l'attenzione sugli annunci" : ": rischio di clic accidentali"})` };
  const vicino = misure.sort((x, y) => x.d - y.d)[0];
  const quota = (ad.bottom - ad.top) / viewport.height;
  if (quota > MAX_SHARE) return { ok: false, motivo: `occupa il ${Math.round(quota * 100)}% dello schermo (troppa pubblicità rispetto al contenuto)` };
  return { ok: true, motivo: vicino ? `a ${Math.round(vicino.d)} px dal controllo più vicino («${vicino.nome}»)` : "nessun controllo vicino" };
}

/** Riquadro inserito in index.html prima dell'ancora (tag di apertura con id o classe, oppure </main>). */
export function inserisciSlot(html, ancora, nome) {
  // <aside> con nome accessibile: chi usa un lettore di schermo riconosce l'annuncio e lo salta (R09).
  const div = `<aside class="ad-slot" data-slot="${nome}" data-i18n-aria="ads.label" aria-label="Pubblicità"></aside>\n  `;
  if (html.includes(`data-slot="${nome}"`)) return html;
  if (ancora === "</main>") {
    if (!/<\/main>/.test(html)) throw new Error("index.html senza </main>");
    return html.replace(/(\s*)<\/main>/, `\n  ${div.trim()}$1</main>`);
  }
  const nome0 = ancora.slice(1).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = ancora.startsWith("#") ? new RegExp(`<[a-z]+[^>]*\\sid="${nome0}"`, "g") : new RegExp(`<[a-z]+[^>]*\\sclass="(?:[^"]*\\s)?${nome0}[\\s"]`, "g");
  // Una classe vale come ancora solo se è unica: altrimenti il riquadro potrebbe finire in un blocco annidato.
  if (!ancora.startsWith("#") && (html.match(m) || []).length > 1) throw new Error(`ancora ${ancora} non unica in <main>: dai un id al blocco`);
  m.lastIndex = 0;
  const i = html.search(m);
  if (i < 0) throw new Error(`ancora ${ancora} non trovata in index.html`);
  return html.slice(0, i) + div + html.slice(i);
}

/** CONFIG.ads già scritto in js/config.js (null se spento). Errore se non si può leggere: i numeri delle unità non vanno persi. */
export function leggiAds(src) {
  const line = src.match(/^(\s*)"?ads"?:.*$/m);
  if (!line) throw new Error("js/config.js senza la voce «ads» (app non dal modello recente): aggiungi «ads: null,» in CONFIG");
  const v = line[0].match(/^\s*"?ads"?:\s*(null|\{.*?\})\s*,?\s*(\/\/.*)?$/);
  if (!v) throw new Error("js/config.js: la voce «ads» deve stare su una riga sola («ads: null,» o «ads: {…},»)");
  if (v[1] === "null") return null;
  try { return JSON.parse(v[1]); } catch { throw new Error("js/config.js: la voce «ads» non è JSON valido (chiavi tra virgolette): correggila a mano, i numeri delle unità non vanno persi"); }
}

/** CONFIG.ads in js/config.js: unità da creare in AdSense (numero vuoto finché non c'è). */
export function configAds(src, { client, slots, age }) {
  const re = /^(\s*)"?ads"?:.*$/m; // anche nel formato JSON scritto da nuova-app («"ads": null»)
  const prima = leggiAds(src) || {};
  // I numeri delle unità già create restano; i punti nuovi entrano vuoti; senza --eta resta l'età già scelta.
  const val = `ads: ${JSON.stringify({ client, slots: { ...Object.fromEntries(slots.map(s => [s, ""])), ...(prima.slots || {}) }, age: age ?? prima.age ?? 0 })},`;
  return src.replace(re, `$1${val} // pubblicità AdSense (skill pubblicita): numeri delle unità in slots`);
}

const TESTI = {
  it: {
    summary: "L'app mostra annunci di Google AdSense: in Europa, nel Regno Unito e in Svizzera è Google a chiederti il consenso, e puoi cambiarlo da «Impostazioni privacy e cookie».",
    privacy: "L'app mostra annunci di Google AdSense. Fornitori terzi, tra cui Google, usano cookie per mostrare annunci in base alle visite precedenti a questa e ad altre app o siti; i cookie pubblicitari permettono a Google e ai suoi partner di mostrare annunci in base a queste visite. Puoi disattivare gli annunci personalizzati da Impostazioni annunci di Google (adssettings.google.com) e i cookie di altri fornitori su www.aboutads.info/choices. I fornitori e le reti pubblicitarie terze che possono mostrare annunci sono elencati, con i link ai loro siti, nel messaggio di consenso di Google («Gestisci opzioni» → «Fornitori»). Nello Spazio economico europeo, nel Regno Unito e in Svizzera cookie e annunci personalizzati si usano solo con il tuo consenso, chiesto con il messaggio di Google, che puoi rivedere o revocare quando vuoi da «Impostazioni privacy e cookie» in fondo all'app. Google può trattare questi dati anche fuori dall'UE, ad esempio negli Stati Uniti; come li usa è spiegato su policies.google.com/technologies/partner-sites.",
    bambini: "L'app mostra annunci di Google AdSense adatti ai minori: gli annunci non sono personalizzati e non si basano sulle visite precedenti. Google può usare dati tecnici del dispositivo (es. indirizzo IP) e cookie per mostrare gli annunci, limitare la frequenza e prevenire frodi; come li usa è spiegato su policies.google.com/technologies/partner-sites. Nello Spazio economico europeo, nel Regno Unito e in Svizzera il consenso è chiesto con il messaggio di Google, che puoi rivedere o revocare da «Impostazioni privacy e cookie» in fondo all'app.",
    chi: [[/ a titolo non professionale/, ""], [/[^.]*finalità personali o domestiche[\s\S]*?2016\/679[^)]*\)\.?/, " Lo sviluppatore non riceve e non conserva i dati che inserisci, che restano sul tuo dispositivo. L'app è sostenuta dalla pubblicità di Google AdSense (vedi «A chi possono arrivare i dati»)."]],
    diritti: "Il consenso alla pubblicità lo rivedi o lo revochi da «Impostazioni privacy e cookie» in fondo all'app.",
    piede: "I dati che inserisci restano su questo dispositivo.",
  },
  en: {
    summary: "The app shows Google AdSense ads: in Europe, the UK and Switzerland Google asks for your consent, and you can change it from «Privacy and cookie settings».",
    privacy: "The app shows Google AdSense ads. Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this and other apps or websites; advertising cookies enable Google and its partners to serve ads based on those visits. You can opt out of personalised advertising in Google Ads Settings (adssettings.google.com) and out of other vendors' cookies at www.aboutads.info/choices. The third-party vendors and ad networks that may serve ads are listed, with links to their websites, in Google's consent message («Manage options» → «Vendors»). In the European Economic Area, the UK and Switzerland cookies and personalised ads are used only with your consent, collected through Google's message, which you can review or withdraw at any time from «Privacy and cookie settings» at the bottom of the app. Google may process this data outside the EU, for example in the United States; how it uses it is explained at policies.google.com/technologies/partner-sites.",
    bambini: "The app shows Google AdSense ads suitable for children: ads are not personalised and are not based on prior visits. Google may use technical device data (e.g. IP address) and cookies to serve ads, cap frequency and prevent fraud; how it uses it is explained at policies.google.com/technologies/partner-sites. In the European Economic Area, the UK and Switzerland consent is collected through Google's message, which you can review or withdraw from «Privacy and cookie settings» at the bottom of the app.",
    chi: [[/ on a non-professional basis/, ""], [/[^.]*personal or household[\s\S]*?2016\/679[^)]*\)\.?/, " The developer does not receive or keep the data you enter, which stays on your device. The app is supported by Google AdSense ads (see \"Who may receive data\")."]],
    diritti: "You can review or withdraw your advertising consent from «Privacy and cookie settings» at the bottom of the app.",
    piede: "The data you enter stays on this device.",
  },
};

/** Testi legali con la pubblicità: riassunto, chi è responsabile (non più «non professionale»), servizi esterni, diritti.
 *  Lingue diverse da it ricevono il testo inglese, da tradurre con la skill traduzioni. Idempotente. */
export function legaleAds(legal, lang, { age = 0 } = {}) {
  const t = TESTI[lang] || TESTI.en;
  if (JSON.stringify(legal).includes("AdSense")) {
    // Rilancio: solo il paragrafo dei servizi esterni segue l'età scelta (personalizzati o per minori).
    const out = structuredClone(legal), voluto = age > 0 ? t.bambini : t.privacy;
    const k = out.privacy.findIndex(([, v]) => v === t.privacy || v === t.bambini);
    if (k >= 0) out.privacy[k][1] = voluto;
    return { legal: out, avvisi: k >= 0 ? [] : [`${lang}: paragrafo AdSense modificato a mano: controlla che corrisponda all'età scelta`] };
  }
  const out = structuredClone(legal), avvisi = [];
  const i = out.summary.findIndex(s => /pubblicit|\bads\b|advert/i.test(s));
  if (i >= 0) out.summary[i] = t.summary; else out.summary.push(t.summary);
  // Sezioni per chiave (modello dal 2026-12-08: "titolare", "destinatari", "diritti"…), altrimenti per numero (testi vecchi).
  const sez = (n, chiave) => { const i = out.privacy.findIndex(b => b[0] === "h" && b[2] === chiave); return i >= 0 ? i : out.privacy.findIndex(([k, v]) => k === "h" && new RegExp(`^${n}\\.`).test(v)); };
  const h1 = sez(1, "titolare");
  if (h1 >= 0 && out.privacy[h1 + 1]?.[0] === "p") {
    let p = out.privacy[h1 + 1][1];
    for (const [re, by] of t.chi) p = p.replace(re, by);
    out.privacy[h1 + 1][1] = p;
    if (/non professional|non-professional|art\. 2|Art\. 2\(2\)/i.test(p)) avvisi.push(`${lang}: paragrafo 1 ancora «non professionale» o con l'esenzione domestica: riscrivilo a mano`);
  } else avvisi.push(`${lang}: paragrafo 1 non trovato`);
  const h3 = sez(3, "destinatari");
  out.privacy.splice(h3 >= 0 ? h3 + 2 : out.privacy.length, 0, ["p", age > 0 ? t.bambini : t.privacy]);
  const h4 = sez(4, "diritti");
  if (h4 >= 0) out.privacy.splice(h4 + 2, 0, ["p", t.diritti]); else avvisi.push(`${lang}: sezione 4 (diritti) non trovata: aggiungi la revoca del consenso alla pubblicità`);
  if (h3 < 0) avvisi.push(`${lang}: sezione 3 non trovata: paragrafo AdSense messo in fondo`);
  return { legal: out, avvisi };
}

/** Frase delle Impostazioni (`ui.privacy`) «I tuoi dati restano su questo dispositivo»: con la pubblicità vale solo per i dati inseriti. */
export function piedeAds(loc, lang) {
  const t = TESTI[lang];
  if (!t || !loc["ui.privacy"]) return loc;
  return { ...loc, "ui.privacy": t.piede };
}

// ---------- proponi: misure e schermate nel browser ----------

/** Pacchetti per il browser: dallo strumento o, usato dal plugin o con npx, dall'app (devDependencies del modello). */
async function carica(nome, app) {
  try { return await import(nome); } catch {}
  try {
    const { createRequire } = await import("node:module");
    const { pathToFileURL } = await import("node:url");
    return await import(pathToFileURL(createRequire(path.join(path.resolve(app), "package.json")).resolve(nome)).href);
  } catch { throw new Error(`Serve il pacchetto «${nome}»: npm install nell'app (il modello lo ha già tra le devDependencies)`); }
}

async function proponi(app, dest, min, dati) {
  const { chromium } = await carica("playwright", app);
  const sharp = (await carica("sharp", app)).default;
  const { createServer } = await import("node:http");
  const ROOT = path.resolve(app), MIME = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
  const srv = createServer((q, s) => {
    const p = decodeURIComponent(new URL(q.url, "http://x").pathname), f = path.resolve(path.join(ROOT, p.endsWith("/") ? p + "index.html" : p));
    if (!f.startsWith(ROOT + path.sep)) { s.writeHead(403); return s.end(); }
    fs.readFile(f, (e, b) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": MIME[path.extname(f)] || "text/html" }); s.end(b); });
  });
  await new Promise(r => srv.listen(0, "127.0.0.1", r));
  const url = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ["--disable-dev-shm-usage"] });
  fs.mkdirSync(dest, { recursive: true });
  // Dati di esempio (chiavi di localStorage): gli annunci si giudicano sulla schermata piena, non su quella vuota.
  const seed = dati ? JSON.parse(fs.readFileSync(dati, "utf8")) : null;
  const cand = new Map(), LARG = [390, 1280];
  for (const w of LARG) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 700 ? 780 : 900 }, reducedMotion: "reduce", locale: "it-IT" });
    await ctx.route(/googlesyndication|doubleclick|adservice|fundingchoices|googleads|goatcounter/, r => r.abort()); // niente impressioni vere
    if (seed) await ctx.addInitScript(d => { if (!sessionStorage.getItem("seeded")) { for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v)); sessionStorage.setItem("seeded", "1"); } }, seed);
    const page = await ctx.newPage();
    await page.goto(url); await page.waitForTimeout(500);
    while (await page.locator("dialog#gate[open]").count()) { await page.check("#gateOk"); await page.check("#gateDisc"); await page.click("#gateGo"); await page.waitForTimeout(300); }
    for (let k = 0; k < 6; k++) { await page.waitForTimeout(400); if (await page.locator(".tour").count()) await page.keyboard.press("Escape"); }
    // Punti candidati: prima di ogni blocco figlio diretto di <main> (con id o classe) e in fondo; non accanto a un riquadro già messo.
    const punti = await page.evaluate(() => {
      const main = document.querySelector("main"); if (!main) return [];
      const out = [], kids = [...main.children];
      kids.forEach((b, i) => {
        if (b.matches(".ad-slot") || kids[i - 1]?.matches(".ad-slot") || b.hidden || !b.getClientRects().length) return;
        const cls = b.classList[0], unica = cls && main.querySelectorAll(`.${CSS.escape(cls)}`).length === 1;
        const sel = b.id ? `#${b.id}` : unica ? `.${cls}` : null; // classe ripetuta: senza id il punto non si può applicare con sicurezza
        if (sel) out.push({ ancora: sel, nome: `prima di ${b.querySelector("h2,h1")?.textContent.trim() || sel}` });
      });
      if (!kids.at(-1)?.matches(".ad-slot")) out.push({ ancora: "</main>", nome: "in fondo al contenuto" });
      return out;
    });
    for (const p of punti) {
      const id = slotId(p.ancora);
      const m = await page.evaluate(({ ancora, SIZES }) => {
        document.querySelectorAll(".ad-prova").forEach(e => e.remove());
        const main = document.querySelector("main"), box = document.createElement("div");
        // Stessa scelta di js/ads.js: la misura più grande che entra nella colonna (larghezza di <main>).
        const cs = getComputedStyle(main), utile = main.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const [aw, ah] = SIZES.find(([sw]) => sw <= utile) || SIZES.at(-1);
        box.className = "ad-slot ad-prova"; box.dataset.filled = "1";
        box.innerHTML = `<span class="ad-label">Pubblicità</span><div style="display:inline-grid;place-items:center;width:${aw}px;height:${ah}px;border:2px dashed #9a8fb0;border-radius:12px;font:600 14px system-ui;color:#6a5d7a;background:repeating-linear-gradient(45deg,#f6f2fb,#f6f2fb 10px,#efe8f7 10px,#efe8f7 20px)">Annuncio di esempio · ${aw}×${ah}</div>`;
        if (ancora === "</main>") main.append(box); else main.insertBefore(box, main.querySelector(`:scope > ${ancora}`));
        box.scrollIntoView({ block: "center" });
        const R = e => { const r = e.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; };
        const ad = R(box);
        const sel = "a[href],button,input,select,textarea,label,summary,[role=button],[tabindex]:not([tabindex='-1'])";
        const controls = [...document.querySelectorAll(`${sel},#bubble,.bubble`)]
          .filter(e => !box.contains(e) && e.getClientRects().length && !e.closest("dialog:not([open]),[hidden]"))
          .map(e => ({ ...R(e), mascotte: !!e.closest("#mascot,.mascot,#bubble,.bubble"), nome: (e.getAttribute("aria-label") || e.textContent || e.id || e.tagName).trim().slice(0, 30) }));
        // Contenuto vero: testo di <main> senza annunci, controlli, titoli dell'interfaccia e stati vuoti.
        const copy = main.cloneNode(true);
        copy.querySelectorAll(`.ad-slot,${sel},[hidden],.muted,.empty`).forEach(e => e.remove());
        const testo = copy.textContent.replace(/\s+/g, " ").trim().length;
        return { ad, controls, viewport: { width: innerWidth, height: innerHeight }, testo, misura: `${aw}×${ah}` };
      }, { ...p, SIZES });
      const g = giudica(m, min);
      const c = cand.get(id) || { id, ...p, ok: true, motivi: [], larg: [], misure: [] };
      c.ok &&= g.ok; c.motivi.push(`${w} px (${m.misura}): ${g.motivo}`); c.larg.push(w); c.misure.push(m.misura);
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(dest, `${id}-${w}.png`) });
      await page.evaluate(() => document.querySelectorAll(".ad-prova").forEach(e => e.remove()));
      await page.screenshot({ path: path.join(dest, `${id}-${w}-prima.png`) });
      cand.set(id, c);
    }
    await ctx.close();
  }
  await browser.close(); srv.close();
  // Solo i punti misurati a tutte e due le larghezze (stessa ancora).
  for (const c of cand.values()) if (c.larg.length < LARG.length) { c.ok = false; c.motivi.push("non presente a tutte le larghezze"); }
  const ok = [...cand.values()].filter(c => c.ok), no = [...cand.values()].filter(c => !c.ok);
  const rel = f => path.relative(path.dirname(dest), f).split(path.sep).join("/");
  for (const c of cand.values()) for (const w of LARG) {
    for (const suf of ["", "-prima"]) {
      const f = path.join(dest, `${c.id}-${w}${suf}.png`);
      if (!fs.existsSync(f)) continue;
      if (c.ok) { const out = path.join(dest, `${c.id}-${w < 700 ? "telefono" : "computer"}${suf}.png`); await sharp(f).toFile(out); }
      fs.rmSync(f);
    }
  }
  const spec = {
    id: `annunci-${new Date().toISOString().slice(0, 10)}`, titolo: "Dove mettere la pubblicità", app: path.basename(ROOT),
    contesto: `Punti per gli annunci AdSense (unità a misura fissa: ${[...new Set([...cand.values()].flatMap(c => c.misure))].join(", ")}, scelta dall'app in base alla larghezza della colonna), misurati nel browser a 390 e 1280 px${seed ? " con dati di esempio" : ""}. Ammessi solo quelli che rispettano il regolamento: lontani da pulsanti, link, campi e mascotte (almeno ${min} px, ${Math.round(min * MASCOT_FACTOR)} dalla mascotte), non in finestre o wizard, su schermate con contenuto vero. Scegli SÌ per ogni punto da usare: con pochi utenti conviene un punto, al massimo due.${no.length ? ` Scartati: ${no.map(c => `${c.nome} (${c.motivi.find(x => !/controllo più vicino|nessun controllo/.test(x)) || c.motivi[0]})`).join("; ")}.` : ""}`,
    proposte: ok.flatMap(c => [["telefono", "phone"], ["computer", "pc"]].map(([n, disp]) => ({
      id: `${c.id}-${n}`, punto: c.id, titolo: `${c.nome} (${n})`, regole: ["R14", "R15"], lavoro: "piccolo", dispositivo: disp, ancora: c.ancora,
      descrizione: `Riquadro «Pubblicità» ${c.nome}. ${c.motivi.join("; ")}. Il punto è lo stesso su telefono e computer: basta un SÌ su una delle due schede.`,
      pro: ["Lontano dai controlli e dalla mascotte", "Etichetta «Pubblicità» come chiede AdSense"], contro: [`Spinge in basso il contenuto di circa ${Number(c.misure[n === "telefono" ? 0 : 1].split("×")[1]) + 30} px`],
      prima: { img: rel(path.join(dest, `${c.id}-${n}-prima.png`)), alt: `Schermata senza annuncio (${n})` },
      dopo: { img: rel(path.join(dest, `${c.id}-${n}.png`)), alt: `Annuncio di esempio ${c.nome} (${n})` },
    }))),
  };
  if (!ok.length) { console.log(`Nessun punto ammesso.${seed ? "" : " Se la schermata era vuota, rilancia con --dati esempio.json (chiavi di localStorage con dati realistici)."}\n- ${no.map(c => `${c.nome}: ${c.motivi.join("; ")}`).join("\n- ")}`); return; }
  const specFile = `${dest}.json`;
  fs.writeFileSync(specFile, JSON.stringify(spec, null, 2) + "\n");
  console.log(`${ok.length} punti ammessi, ${no.length} scartati → ${specFile}\nPagina: node ${path.join(ME, "proposte.mjs")} ${specFile} --app ${app}`);
}

// ---------- applica: solo i punti con esito SÌ ----------

/** Scrive riquadri, CONFIG.ads e testi legali (tutto o niente). Restituisce l'elenco «Da fare» da stampare. */
export function applica(app, specFile, client, eta) {
  if (!/^ca-pub-\d{10,}$/.test(client || "")) throw new Error("--client: l'ID editore di AdSense, es. ca-pub-1234567890123456");
  if (eta != null && ![0, 1, 2].includes(Number(eta))) throw new Error("--eta: 0 (normale), 1 (bambini) o 2 (adolescenti)");
  const spec = JSON.parse(fs.readFileSync(specFile, "utf8"));
  const si = [...new Map(spec.proposte.filter(p => p.esito === "si").map(p => [p.punto || p.id, p])).values()];
  if (!si.length) throw new Error("Nessun punto con esito SÌ nella spec: prima proposte-esiti.mjs con il prompt di risposta.");
  const id = p => p.punto || p.id;
  // Tutto o niente: si preparano tutti i file, si scrivono solo se nessuno dà errore.
  const f = n => path.join(app, n), out = new Map(), avvisi = [];
  const manca = ["js/ads.js"].filter(n => !fs.existsSync(f(n)));
  if (manca.length || !/id="adsPrivacy"/.test(fs.readFileSync(f("index.html"), "utf8"))) throw new Error("App senza i pezzi della pubblicità del modello (js/ads.js, pulsante #adsPrivacy nelle Impostazioni, CSS .ad-slot, chiavi ads.*): portali dal modello con la skill porta-funzione");
  let html = fs.readFileSync(f("index.html"), "utf8");
  const [, main = ""] = html.match(/<main[\s\S]*<\/main>/) ? [null, html.match(/<main[\s\S]*<\/main>/)[0]] : [];
  for (const p of si) {
    if (html.includes(`data-slot="${id(p)}"`)) { avvisi.push(`${id(p)} c'era già`); continue; }
    if (p.ancora !== "</main>" && !main.includes(p.ancora.startsWith("#") ? `id="${p.ancora.slice(1)}"` : p.ancora.slice(1))) throw new Error(`ancora ${p.ancora} non trovata dentro <main>`);
    const pre = html.indexOf("<main"), nuovo = html.slice(0, pre) + inserisciSlot(html.slice(pre), p.ancora, id(p));
    if (nuovo === html) throw new Error(`riquadro ${id(p)} non inserito`);
    html = nuovo;
  }
  out.set("index.html", html);
  const cfg = fs.readFileSync(f("js/config.js"), "utf8");
  const age = eta == null ? (leggiAds(cfg)?.age ?? 0) : Number(eta);
  out.set("js/config.js", configAds(cfg, { client, slots: si.map(id), age }));
  const legali = fs.existsSync(f("locales/legal")) ? fs.readdirSync(f("locales/legal")).filter(n => n.endsWith(".json")) : [];
  for (const n of legali) {
    const src = fs.readFileSync(f(`locales/legal/${n}`), "utf8"), lang = n.replace(/\.json$/, ""), r = legaleAds(JSON.parse(src), lang, { age });
    out.set(`locales/legal/${n}`, JSON.stringify(r.legal, null, 2) + "\n"); avvisi.push(...r.avvisi);
    if (!["it", "en"].includes(lang) && !src.includes("AdSense")) avvisi.push(`${lang}: riassunto, paragrafo 1 e paragrafo AdSense da riscrivere nella lingua (ora c'è il testo inglese accanto al vecchio)`);
  }
  for (const lang of ["it", "en"]) {
    const n = `locales/${lang}.json`;
    if (fs.existsSync(f(n))) out.set(n, JSON.stringify(piedeAds(JSON.parse(fs.readFileSync(f(n), "utf8")), lang), null, 2) + "\n");
  }
  for (const [n, t] of out) fs.writeFileSync(f(n), t);
  const user = ((cfg.match(/repo"?:\s*"([^/"]+)\//) || [])[1] || "<utente>").toLowerCase();
  const altre = legali.filter(n => !/^(it|en)\.json$/.test(n));
  return { fatto: [...out.keys()], avvisi, daFare: [
    `AdSense → Siti: aggiungi ${user}.github.io. Serve una home con contenuto in https://${user}.github.io/ (repo ${user}/${user}.github.io) con il codice di verifica di AdSense`,
    `ads.txt nella radice del sito (repo ${user}/${user}.github.io, o nel tuo dominio) con la riga: google.com, ${client.replace(/^ca-/, "")}, DIRECT, f08c47fec0942fa0`,
    `AdSense → Annunci → Per unità pubblicitaria: un'unità display «Responsive» per ${si.map(id).join(", ")} (la misura esatta la sceglie js/ads.js); i numeri in CONFIG.ads.slots`,
    "AdSense → Privacy e messaggi → Regolamenti europei: attiva il messaggio di consenso di Google (obbligatorio in EEA, UK, CH); il pulsante «Impostazioni privacy e cookie» è già nelle Impostazioni dell'app",
    "AdSense → Controllo bloccante → reti pubblicitarie: se le reti terze restano attive sono elencate nel messaggio di Google (la privacy rimanda lì)",
    ...(altre.length ? [`Testi legali di ${altre.length} lingue con il testo inglese: riassunto, paragrafo 1, paragrafo AdSense e diritti, più «ui.privacy» e «ads.*» in locales/<lingua>.json, con la skill traduzioni (legal-check --tutte) nello stesso commit`] : []),
    "Rileggi la privacy (paragrafi 1, 3 e 4) e la frase sui dati nelle Impostazioni: devono dire il vero (skill verifica-testi)",
    "Rilascio con npm run versione (POLICY_VERSION sale: gli utenti riaccettano)",
  ] };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [cmd, ...a] = process.argv.slice(2), arg = n => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : null; };
  const app = arg("--app") || ".";
  try {
    if (cmd === "proponi") await proponi(app, arg("--dest") || path.join(app, `docs/proposte/${new Date().toISOString().slice(0, 10)}-annunci`), Number(arg("--min")) || MIN_GAP, arg("--dati"));
    else if (cmd === "applica") {
      const r = applica(app, arg("--spec"), arg("--client"), arg("--eta"));
      console.log(`Fatto: ${r.fatto.join(", ")}${r.avvisi.length ? `\nAttenzione:\n- ${r.avvisi.join("\n- ")}` : ""}\nDa fare:\n- ${r.daFare.join("\n- ")}`);
    }
    else console.log("Uso: node tools/annunci.mjs proponi --app <cartella> [--dati esempio.json] | applica --app <cartella> --spec <spec.json> --client ca-pub-… [--eta 0|1|2]");
  } catch (e) { console.error(e.message); process.exit(1); }
}
