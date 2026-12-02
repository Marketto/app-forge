#!/usr/bin/env node
// Pagina delle proposte: per ogni proposta prima/dopo, varianti, scelta sì/no e indicazioni facoltative
// (con «sì»: migliorie; con «no»: cosa riprovare, senza indicazioni la proposta si scarta); alla fine genera il prompt di risposta da incollare a Claude. Un solo file HTML, senza dipendenze
// esterne: si apre dal PC o si pubblica (Artifact su claude.ai) per consultarla dal telefono.
//   node tools/proposte.mjs <spec.json> [-o proposte.html] [--app <cartella dell'app>]
// --app incorpora css/style.css, css/icons.css e il font di icone dell'app, così i «dopo» hanno l'aspetto vero.
// Formato di spec.json: vedi .claude/skills/proposte/SKILL.md.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif", svg: "image/svg+xml" };
const MAX_IMG = 2 * 1024 * 1024;
/**
 * Immagini locali → data: (la pagina resta un file unico): `img` e `src` di <img> e <source> dentro `html`,
 * con percorsi relativi a `base` (la cartella della spec). Solo file dentro `base`, al massimo 2 MB:
 * la pagina si pubblica, non deve portarsi dietro altro (R20). Così la spec non porta base64 a mano.
 */
export function incorporaImmagini(spec, base) {
  const root = path.resolve(base);
  const local = src => !/^(data:|[a-z][\w+.-]*:|\/\/|#)/i.test(src);
  const uri = src => {
    const clean = src.replace(/[?#].*$/, ""), f = path.resolve(root, clean), ext = path.extname(f).slice(1).toLowerCase();
    if (path.isAbsolute(clean) || (f !== root && !f.startsWith(root + path.sep))) throw new Error(`Immagine fuori dalla cartella della spec: ${src}`);
    if (!MIME[ext]) throw new Error(`Immagine non supportata: ${src}`);
    if (!fs.existsSync(f)) throw new Error(`Immagine non trovata: ${src} (relativa a ${root})`);
    if (fs.statSync(f).size > MAX_IMG) throw new Error(`Immagine troppo grande (max 2 MB): ${src}`);
    return `data:${MIME[ext]};base64,${fs.readFileSync(f).toString("base64")}`;
  };
  const tag = html => html.replace(/<(img|source)\b[^>]*>/gi, t => t.replace(/(\ssrc\s*=\s*)(["'])([^"']+)\2/i, (m, a, q, src) => local(src) ? `${a}${q}${uri(src)}${q}` : m));
  const walk = v => {
    if (Array.isArray(v)) return v.map(walk);
    if (!v || typeof v !== "object") return v;
    const o = {};
    for (const [k, x] of Object.entries(v)) o[k] = k === "img" && typeof x === "string" && local(x) ? uri(x) : k === "html" && typeof x === "string" ? tag(x) : walk(x);
    return o;
  };
  return walk(spec);
}

export function validaSpec(spec) {
  const err = [];
  if (!spec || typeof spec !== "object") return ["spec non è un oggetto"];
  if (!spec.titolo) err.push("manca «titolo»");
  if (!Array.isArray(spec.proposte) || !spec.proposte.length) err.push("serve almeno una proposta in «proposte»");
  const ids = new Set();
  for (const [i, p] of (spec.proposte || []).entries()) {
    const at = `proposte[${i}]`;
    if (!p.id || !/^[A-Za-z0-9_-]+$/.test(p.id) || ["__proto__", "constructor", "prototype", "_generali"].includes(p.id)) err.push(`${at}: «id» mancante, riservato o con caratteri non ammessi`);
    if (p.gruppo != null && (typeof p.gruppo !== "string" || !/^[A-Za-z0-9_-]+$/.test(p.gruppo))) err.push(`${at}: «gruppo» deve essere un testo (lettere, numeri, - e _)`);
    if (ids.has(p.id)) err.push(`${at}: id «${p.id}» ripetuto`);
    ids.add(p.id);
    if (!p.titolo) err.push(`${at}: manca «titolo»`);
    if (!p.dopo && !(p.varianti || []).length) err.push(`${at}: serve «dopo» oppure «varianti»`);
    for (const [j, v] of (p.varianti || []).entries()) if (!v.id || !v.titolo || !v.dopo) err.push(`${at}.varianti[${j}]: servono id, titolo e dopo`);
  }
  // «gruppo»: proposte alternative tra loro (stessa schermata o scelta). La pagina ammette un solo «sì» per gruppo.
  const gruppi = Object.create(null);
  for (const p of spec.proposte || []) if (p.gruppo != null) (gruppi[p.gruppo] ||= []).push(p.id);
  for (const [g, ids] of Object.entries(gruppi)) if (ids.length < 2) err.push(`gruppo «${g}»: servono almeno 2 proposte alternative (per una sola usa le «varianti»)`);
  return err;
}

/** Legge gli stili dell'app per mostrare i «dopo» con l'aspetto vero (font di icone incorporato). */
export function stiliApp(dir) {
  if (!dir) return "";
  const read = f => { try { return fs.readFileSync(path.join(dir, f), "utf8"); } catch { return ""; } };
  let css = read("css/icons.css") + "\n" + read("css/style.css");
  const font = path.join(dir, "fonts/app-icons.woff2");
  if (fs.existsSync(font)) css = css.replace(/url\(["']?\.\.\/fonts\/app-icons\.woff2["']?\)/g, `url(data:font/woff2;base64,${fs.readFileSync(font).toString("base64")})`);
  return css;
}

/** «colori» della spec: { "chiaro": {"--accent":"#…"}, "scuro": {…} } per dare alla pagina i colori dell'app invece di quelli predefiniti. */
export function coloriPagina(c) {
  if (!c) return "";
  const vars = o => Object.entries(o || {}).filter(([k, v]) => /^--[a-z-]+$/.test(k) && /^#[0-9a-f]{3,8}$/i.test(v)).map(([k, v]) => k + ":" + v).join(";");
  return (c.chiaro ? ":root{" + vars(c.chiaro) + "}" : "") + (c.scuro ? "@media (prefers-color-scheme: dark){:root{" + vars(c.scuro) + "}}" : "");
}

export function creaPagina(spec, { appCss = "" } = {}) {
  const errs = validaSpec(spec);
  if (errs.length) throw new Error("Spec non valida:\n- " + errs.join("\n- "));
  const data = JSON.stringify({ ...spec, appCss: (spec.css || "") + "\n" + appCss, creata: spec.data || new Date().toISOString().slice(0, 10) })
    .replace(/</g, "\\u003c"); // niente </script> dentro i dati
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Proposte · ${esc(spec.titolo)}</title>
<style>
:root { --bg:#fff7fb; --card:#fff; --ink:#3a2e4a; --muted:#6a5d7a; --line:#efd9e4; --accent:#c2416b; --on:#fff; --soft:#fde7ef;
  --ok:#2f7d4f; --mid:#9a5b00; --no:#b3261e; --r:20px; color-scheme: light; }
@media (prefers-color-scheme: dark) { :root { --bg:#1d1a2b; --card:#2b2540; --ink:#f6eefc; --muted:#c9bddc; --line:#3d3456; --accent:#ff9cbd; --on:#2b1530; --soft:#3b2f52;
  --ok:#7ad3a0; --mid:#f3c46b; --no:#ff9b8f; color-scheme: dark; } }
${coloriPagina(spec.colori)}
* { box-sizing: border-box; }
body { margin:0; background:var(--bg); color:var(--ink); font:16px/1.5 ui-rounded,"SF Pro Rounded","Nunito","Segoe UI",system-ui,sans-serif; }
:focus-visible { outline:3px solid var(--accent); outline-offset:2px; }
header, main, footer { max-width:1100px; margin:0 auto; padding:16px; }
header h1 { margin:0 0 4px; font-size:clamp(1.3rem,4vw,1.8rem); }
.muted { color:var(--muted); }
.ctx { background:var(--card); border:2px solid var(--line); border-radius:var(--r); padding:12px 16px; margin-top:12px; white-space:pre-line; }
.bar { position:sticky; top:0; z-index:5; background:var(--bg); border-bottom:2px solid var(--line); }
.bar-in { max-width:1100px; margin:0 auto; padding:8px 16px; display:flex; gap:12px; align-items:center; flex-wrap:wrap; }
.bar progress { flex:1; min-width:120px; height:10px; accent-color:var(--accent); }
.card { background:var(--card); border:2px solid var(--line); border-radius:var(--r); padding:16px; margin:16px 0; box-shadow:0 6px 18px rgb(120 60 100 / .1); }
.card h2 { margin:0; font-size:1.2rem; }
.tags { display:flex; flex-wrap:wrap; gap:6px; margin:6px 0; }
.tag { font-size:.75rem; font-weight:700; padding:2px 8px; border-radius:999px; background:var(--soft); }
.tag.alt { background:var(--card); color:var(--ink); border:2px solid var(--accent); }
.pc { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:8px; margin:8px 0; }
.pc div { border-radius:14px; padding:8px 12px; background:var(--bg); }
.pc ul { margin:4px 0 0; padding-left:1.1em; }
.seg { display:inline-flex; flex-wrap:wrap; gap:6px; margin:8px 0; }
.seg button, .dev button { min-height:44px; padding:0 14px; border-radius:12px; border:2px solid var(--line); background:var(--card); color:var(--ink); font:inherit; cursor:pointer; }
.seg button[aria-pressed=true], .dev button[aria-pressed=true] { background:var(--accent); color:var(--on); border-color:var(--accent); }
.dev { display:inline-flex; gap:6px; margin-left:8px; }
.views { display:grid; gap:12px; }
.views.side { grid-template-columns:1fr 1fr; }
@media (max-width:800px) { .views.side { grid-template-columns:1fr; } }
.view h3 { margin:0 0 6px; font-size:.95rem; }
.frame { border:2px solid var(--line); border-radius:16px; overflow:hidden; background:#fff; margin:0 auto; width:100%; }
.frame.phone { max-width:390px; }
.frame iframe { display:block; width:100%; height:560px; border:0; background:transparent; }
.frame img { display:block; width:100%; height:auto; }
.frame .txt { padding:12px; color:#3a2e4a; white-space:pre-line; }
fieldset { border:0; padding:0; margin:12px 0 0; }
legend { font-weight:700; margin-bottom:6px; }
.choices { display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:8px; }
.choices label { display:flex; gap:10px; align-items:flex-start; min-height:44px; padding:10px 12px; border:2px solid var(--line); border-radius:14px; cursor:pointer; }
.choices input { width:22px; height:22px; margin:2px 0 0; accent-color:var(--accent); flex:none; }
.choices label:has(input:checked) { border-color:var(--accent); background:var(--soft); }
.vlab { margin:10px 0 0; font-weight:700; font-size:.9rem; }
.ready { font-weight:700; color:var(--ok); }
.card.ask { border-color:var(--accent); }
.hint { display:block; margin-top:12px; font-weight:700; font-size:.95rem; }
textarea { width:100%; min-height:84px; margin-top:6px; padding:10px 12px; border-radius:14px; border:2px solid var(--line); background:var(--bg); color:var(--ink); font:inherit; resize:vertical; }
.btn { min-height:48px; padding:0 22px; border-radius:999px; border:2px solid var(--accent); background:var(--accent); color:var(--on); font:inherit; font-weight:700; cursor:pointer; }
.btn.ghost { background:transparent; color:var(--ink); border-color:var(--line); }
.btns { display:flex; flex-wrap:wrap; gap:8px; margin-top:12px; }
#out { min-height:220px; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:.9rem; }
.st-si { color:var(--ok); } .st-mod { color:var(--mid); } .st-no { color:var(--no); }
.toast { position:fixed; left:50%; bottom:20px; transform:translateX(-50%); background:var(--ink); color:var(--bg); padding:10px 16px; border-radius:12px; }
@media (prefers-reduced-motion: reduce) { * { transition:none !important; animation:none !important; } }
</style>
</head>
<body>
<header>
  <p class="muted" id="meta"></p>
  <h1 id="title"></h1>
  <div class="ctx" id="ctx" hidden></div>
</header>
<div class="bar"><div class="bar-in">
  <span id="count" aria-live="polite"></span>
  <progress id="prog" max="1" value="0" aria-label="Proposte decise"></progress>
  <a href="#finale">Vai al prompt ↓</a>
</div></div>
<main id="list"></main>
<footer>
  <section class="card" id="finale">
    <h2>Prompt di risposta</h2>
    <p class="muted">Per ogni proposta scegli sì o no; tra proposte alternative ne scegli una sola. Con «sì» puoi aggiungere migliorie; con «no» puoi dire cosa riprovare (senza indicazioni si scarta). Appena hai fatto tutte le scelte il prompt compare qui da solo e si aggiorna se cambi qualcosa.</p>
    <p class="ready" id="ready" hidden>✓ Tutte le scelte fatte: copia il prompt e incollalo a Claude.</p>
    <label for="general"><strong>Note generali</strong> <span class="muted">(facoltative)</span></label>
    <textarea id="general" placeholder="Indicazioni che valgono per tutte le proposte…"></textarea>
    <div class="btns"><button class="btn ghost" id="gen" type="button">Genera ora</button></div>
    <textarea id="out" readonly hidden aria-label="Prompt generato"></textarea>
    <div class="btns" id="outBtns" hidden>
      <button class="btn" id="copy" type="button">Copia</button>
      <button class="btn ghost" id="share" type="button">Condividi</button>
      <button class="btn ghost" id="reset" type="button">Ricomincia</button>
    </div>
  </section>
</footer>
<script id="data" type="application/json">${data}</script>
<script>
(() => {
  const S = JSON.parse(document.getElementById("data").textContent);
  const KEY = "proposte:" + (S.id || S.titolo);
  const $ = s => document.querySelector(s);
  const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === "text") e.textContent = v; else if (k.startsWith("on")) e[k] = v; else e.setAttribute(k, v); } e.append(...kids.filter(Boolean)); return e; };
  // Stato salvato: solo voci valide (pagine vecchie usavano «mod» o il sì per proposta anche nei gruppi).
  const st = Object.create(null);
  try {
    const old = JSON.parse(localStorage.getItem(KEY)) || {};
    if (typeof old._generali === "string") st._generali = old._generali;
    const ok = (key, v) => {
      if (!v || typeof v !== "object") return null;
      const s = { scelta: v.scelta === "si" || v.scelta === "no" ? v.scelta : "", variante: typeof v.variante === "string" ? v.variante : "", nota: typeof v.nota === "string" ? v.nota : "", prop: typeof v.prop === "string" ? v.prop : "" };
      if (v.scelta === "mod") s.scelta = "si"; // «sì con modifiche» di prima = sì con migliorie
      return s;
    };
    for (const p of S.proposte) {
      if (p.gruppo == null) { const s = ok(p.id, old[p.id]); if (s) st[p.id] = s; continue; }
      const k = "g:" + p.gruppo; let s = ok(k, old[k]);
      if (!s && old[p.id]?.scelta === "si") s = { scelta: "si", prop: p.id, variante: old[p.id].variante || "", nota: old[p.id].nota || "" }; // vecchio sì per proposta
      if (s && !st[k]) st[k] = s;
    }
  } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} refresh(); };
  const one = id => (st[id] ||= { scelta: "", variante: "", nota: "", prop: "" });
  let touched = false; // per il messaggio «prompt pronto» solo dopo una scelta dell'utente

  $("#title").textContent = S.titolo;
  $("#meta").textContent = [S.app, S.creata].filter(Boolean).join(" · ");
  if (S.contesto) { $("#ctx").hidden = false; $("#ctx").textContent = S.contesto; }

  // Contenuto di un «prima»/«dopo»: html (in un iframe isolato con gli stili dell'app), immagine o testo.
  function frame(c, mode) {
    const box = el("div", { class: "frame" + (mode === "phone" ? " phone" : "") });
    if (!c) { box.append(el("div", { class: "txt", text: "—" })); return box; }
    if (c.img) box.append(el("img", { src: c.img, alt: c.alt || "" }));
    else if (c.html != null) {
      const f = el("iframe", { title: c.alt || "anteprima", loading: "lazy", sandbox: "allow-same-origin" });
      f.srcdoc = '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>' + (S.appCss || "") + (c.css || "") + "</style><body>" + c.html;
      if (c.altezza) f.style.height = c.altezza + "px";
      box.append(f);
    } else box.append(el("div", { class: "txt", text: c.testo || "" }));
    return box;
  }

  const toast = t => { const d = el("div", { class: "toast", role: "status", text: t }); document.body.append(d); setTimeout(() => d.remove(), 2500); };
  const showVar = Object.create(null);
  const HINT = {
    "": ["Indicazioni (facoltative)", "Scegli, poi aggiungi indicazioni se vuoi…"],
    si: ["Indicazioni per migliorarla (facoltative)", "Es. «più spazio sopra», «colore più tenue»…"],
    no: ["Cosa provare invece (facoltativo: se lo lasci vuoto si scarta)", "Es. «prova con una lista a schede»…"],
  };
  // Domanda unica per proposte alternative: radio con lo stesso name, quindi se ne sceglie una sola.
  function groupCard(g, membri) {
    const key = "g:" + g, s = one(key), name = "g-" + g;
    const titolo = (S.gruppi && Object.hasOwn(S.gruppi, g) && S.gruppi[g]) || "Quale tieni tra " + membri.map(q => q.id).join(", ") + "?";
    const card = el("section", { class: "card ask", id: "g-" + g });
    const fs = el("fieldset", {}, el("legend", { text: titolo + (membri.every(q => q.facoltativa) ? " (facoltativa)" : "") }));
    const choices = el("div", { class: "choices" });
    const opt = (val, label, prop, variante) => {
      const i = el("input", { type: "radio", name, value: val + ":" + (prop || "") + ":" + (variante || "") });
      i.checked = s.scelta === val && (s.prop || "") === (prop || "") && (s.variante || "") === (variante || "");
      i.onchange = () => { touched = true; s.scelta = val; s.prop = prop || ""; s.variante = variante || ""; save(); if (prop && variante) showVar[prop]?.(variante); };
      return el("label", {}, i, el("span", { text: label }));
    };
    for (const q of membri) {
      if ((q.varianti || []).length) q.varianti.forEach(v => choices.append(opt("si", q.id + " · " + q.titolo + " — variante «" + v.titolo + "»", q.id, v.id)));
      else choices.append(opt("si", q.id + " · " + q.titolo, q.id));
    }
    choices.append(opt("no", "Nessuna di queste"));
    fs.append(choices, ...noteField(key, s, choices));
    card.append(fs);
    return card;
  }
  // Campo indicazioni: cambia senso con la scelta (migliorie se sì, nuovo tentativo se no).
  function noteField(id, s, choices) {
    const lab = el("label", { for: "t-" + id, class: "hint" });
    const ta = el("textarea", { id: "t-" + id });
    const hint = () => { const [l, ph] = HINT[s.scelta] || HINT[""]; lab.textContent = l; ta.placeholder = ph; };
    ta.value = s.nota || ""; ta.oninput = () => { touched = true; s.nota = ta.value; save(); };
    choices.addEventListener("change", hint); hint();
    return [lab, ta];
  }

  S.proposte.forEach((p, n) => {
    const s = one(p.id);
    const card = el("section", { class: "card", id: "p-" + p.id, "aria-labelledby": "h-" + p.id });
    card.append(el("p", { class: "muted", text: "Proposta " + (n + 1) + " di " + S.proposte.length }), el("h2", { id: "h-" + p.id, text: p.titolo }));
    const tags = el("div", { class: "tags" });
    const alt = p.gruppo != null ? S.proposte.filter(q => q.gruppo === p.gruppo && q.id !== p.id).map(q => q.id) : [];
    if (alt.length) tags.append(el("span", { class: "tag alt", text: "alternativa a " + alt.join(", ") + ": scegli sotto, una sola" }));
    for (const t of [...(p.regole || []), p.lavoro && "lavoro: " + p.lavoro].filter(Boolean)) tags.append(el("span", { class: "tag", text: t }));
    card.append(tags);
    if (p.descrizione) card.append(el("p", { text: p.descrizione }));
    if ((p.pro || []).length || (p.contro || []).length) {
      const list = arr => el("ul", {}, ...(arr || []).map(x => el("li", { text: x })));
      card.append(el("div", { class: "pc" }, el("div", {}, el("strong", { text: "Pro" }), list(p.pro)), el("div", {}, el("strong", { text: "Contro" }), list(p.contro))));
    }
    // Vista prima/dopo
    const variants = p.varianti || [];
    let view = matchMedia("(min-width: 801px)").matches && p.prima ? "side" : "dopo", dev = p.dispositivo || "phone";
    const views = el("div", { class: "views" });
    // Variante mostrata: si sfoglia con i pulsanti (senza scegliere); scegliendola diventa quella mostrata.
    let shown = s.variante || variants[0]?.id;
    if (p.gruppo != null) { const g = st["g:" + p.gruppo]; if (g && g.prop === p.id && g.variante) shown = g.variante; }
    const draw = () => {
      const v = variants.find(x => x.id === shown) || variants[0];
      const after = v ? v.dopo : p.dopo;
      views.className = "views" + (view === "side" ? " side" : "");
      views.replaceChildren();
      if ((view === "prima" || view === "side") && p.prima) views.append(el("div", { class: "view" }, el("h3", { text: "Prima" }), frame(p.prima, dev)));
      if (view === "dopo" || view === "side" || !p.prima) views.append(el("div", { class: "view" }, el("h3", { text: "Dopo" + (v ? " · " + v.titolo : "") }), frame(after, dev)));
    };
    const tabs = el("div", { class: "seg", role: "group", "aria-label": "Vista" });
    const mk = (id, label, group, get, set) => { const b = el("button", { type: "button", "aria-pressed": String(get() === id), text: label }); b.onclick = () => { set(id); [...group.children].forEach(x => x.setAttribute("aria-pressed", String(x === b))); draw(); }; return b; };
    if (p.prima) for (const [id, label] of [["prima", "Prima"], ["dopo", "Dopo"], ["side", "Affiancate"]]) tabs.append(mk(id, label, tabs, () => view, x => { view = x; }));
    const devs = el("div", { class: "dev", role: "group", "aria-label": "Dispositivo" });
    for (const [id, label] of [["phone", "Telefono"], ["pc", "Computer"]]) devs.append(mk(id, label, devs, () => dev, x => { dev = x; }));
    if (variants.length > 1) {
      const vt = el("div", { class: "seg", role: "group", "aria-label": "Varianti" });
      variants.forEach((v, k) => vt.append(mk(v.id, String.fromCharCode(65 + k) + " · " + v.titolo, vt, () => shown, x => { shown = x; })));
      card.append(el("p", { class: "vlab", text: variants.length + " varianti: toccale per vederle" }), vt);
    }
    card.append(el("div", {}, tabs, devs), views);
    if (p.gruppo != null) { // la variante scelta nella domanda del gruppo diventa quella mostrata
      showVar[p.id] = v => { shown = v; card.querySelectorAll('[aria-label="Varianti"] button').forEach((b, k) => b.setAttribute("aria-pressed", String(variants[k].id === v))); draw(); };
    }
    $("#list").append(card);
    draw();
    // Alternative (stesso «gruppo»): una sola domanda dopo l'ultima, con un solo gruppo di pulsanti.
    if (p.gruppo != null) {
      const membri = S.proposte.filter(q => q.gruppo === p.gruppo);
      if (membri[membri.length - 1] === p) $("#list").append(groupCard(p.gruppo, membri));
      return;
    }
    // Scelta (sì con le varianti e no: un solo gruppo di pulsanti per proposta)
    const name = "c-" + p.id, fs = el("fieldset", {}, el("legend", { text: "La tua scelta" + (p.facoltativa ? " (facoltativa)" : "") }));
    const choices = el("div", { class: "choices" });
    const opt = (val, label, extra) => {
      const i = el("input", { type: "radio", name, value: val });
      i.checked = s.scelta === val && (!extra || s.variante === extra);
      i.onchange = () => {
        touched = true; s.scelta = val; s.variante = extra || "";
        save();
        if (extra) { shown = extra; card.querySelectorAll('[aria-label="Varianti"] button').forEach((b, k) => b.setAttribute("aria-pressed", String(variants[k].id === extra))); }
        draw();
      };
      return el("label", {}, i, el("span", { text: label }));
    };
    if (variants.length) variants.forEach(v => choices.append(opt("si", "Sì, variante «" + v.titolo + "»", v.id)));
    else choices.append(opt("si", "Sì"));
    choices.append(opt("no", "No"));
    fs.append(choices);
    fs.append(...noteField(p.id, s, choices));
    card.append(fs);
  });

  const general = $("#general");
  general.value = st._generali || ""; general.oninput = () => { touched = true; st._generali = general.value; save(); };
  // Unità da decidere: ogni proposta senza gruppo e ogni gruppo (domanda unica).
  const units = [];
  for (const p of S.proposte) {
    if (p.gruppo == null) units.push({ key: p.id, req: !p.facoltativa, p });
    else if (!units.some(u => u.key === "g:" + p.gruppo)) {
      const membri = S.proposte.filter(q => q.gruppo === p.gruppo);
      units.push({ key: "g:" + p.gruppo, req: !membri.every(q => q.facoltativa), g: p.gruppo, membri });
    }
  }
  // Decisa: no, oppure sì con una proposta/variante valida.
  const decided = u => {
    const s = st[u.key]; if (!s || !s.scelta) return false;
    if (s.scelta === "no") return true;
    const p = u.g != null ? u.membri.find(q => q.id === s.prop) : u.p;
    return !!p && (!(p.varianti || []).length || p.varianti.some(v => v.id === s.variante));
  };
  let ready = false;
  function refresh() {
    if (!units.length) return; // ancora in costruzione
    const done = units.filter(decided).length, miss = units.filter(u => u.req && !decided(u)).length;
    $("#count").textContent = done + " di " + units.length + " scelte" + (miss ? " · " + (miss === 1 ? "ne manca 1" : "ne mancano " + miss) : " · prompt pronto");
    $("#prog").max = units.length; $("#prog").value = done;
    $("#gen").hidden = !miss;
    $("#gen").textContent = "Genera ora (" + (miss === 1 ? "manca 1 scelta" : "mancano " + miss + " scelte") + ")";
    // Appena tutte le scelte obbligatorie ci sono, il prompt si scrive da solo e si aggiorna a ogni modifica.
    if (!miss && (done || touched)) {
      show();
      if (!ready) { ready = true; $("#ready").hidden = false; if (touched) toast("Prompt pronto in fondo alla pagina"); }
    } else if (miss) { ready = false; $("#ready").hidden = true; if (!$("#out").hidden) $("#out").value = prompt(); }
  }

  function prompt() {
    const L = [];
    L.push("Risposte alle proposte «" + S.titolo + "»" + (S.app ? " per " + S.app : "") + (S.id ? " (" + S.id + ")" : "") + ".");
    L.push("Procedi con la skill «proposte» dal passo 7: SÌ = realizza (con le migliorie, se ci sono); RIPROVA = nuova proposta secondo le indicazioni; SCARTA e NON DECISA = non fare.", "");
    units.forEach((u, n) => {
      const s = st[u.key] || {};
      const nota = (s.nota || "").trim().replace(/\\n+/g, " / ");
      let r;
      if (u.g != null) {
        const tit = (S.gruppi && Object.hasOwn(S.gruppi, u.g) && S.gruppi[u.g]) || "alternative " + u.membri.map(q => q.id).join("/");
        const q = u.membri.find(x => x.id === s.prop), v = q && (q.varianti || []).find(x => x.id === s.variante);
        r = (n + 1) + ". [" + u.g + "] " + tit + ": " + (s.scelta === "si" && q ? "SÌ a [" + q.id + "] " + q.titolo + (v ? " — variante «" + v.titolo + "» (" + v.id + ")" : "") + " (le altre: no)" : s.scelta === "no" ? "NESSUNA, " + (nota ? "RIPROVA" : "SCARTA") : "NON DECISA");
      } else {
        const p = u.p, v = (p.varianti || []).find(x => x.id === s.variante);
        r = (n + 1) + ". [" + p.id + "] " + p.titolo + ": " + (s.scelta === "si" ? "SÌ" : s.scelta === "no" ? (nota ? "RIPROVA" : "SCARTA") : "NON DECISA");
        if (v && s.scelta === "si") r += " — variante «" + v.titolo + "» (" + v.id + ")";
      }
      if (nota && s.scelta) r += "\\n   " + (s.scelta === "si" ? "Migliorie: " : "Prova invece: ") + nota;
      L.push(r);
    });
    if (st._generali && st._generali.trim()) L.push("", "Note generali: " + st._generali.trim());
    return L.join("\\n");
  }
  function show() { const out = $("#out"); out.value = prompt(); out.hidden = false; $("#outBtns").hidden = false; }
  $("#gen").onclick = () => { show(); $("#out").focus(); $("#out").select(); };
  refresh();
  $("#copy").onclick = async () => {
    const out = $("#out");
    try { await navigator.clipboard.writeText(out.value); toast("Prompt copiato"); }
    catch { out.focus(); out.select(); try { document.execCommand("copy"); toast("Prompt copiato"); } catch { toast("Seleziona il testo e copialo"); } }
  };
  // Dove la condivisione di sistema non c'è o è bloccata (pagine pubblicate su claude.ai) si copia il testo.
  $("#share").onclick = async () => {
    try { if (!navigator.share) throw 0; await navigator.share({ title: S.titolo, text: $("#out").value }); }
    catch (e) { if (e?.name !== "AbortError") $("#copy").click(); }
  };
  // Conferma dentro la pagina (confirm() è bloccato in alcune viste): secondo tocco entro 4 s.
  let armed = 0;
  $("#reset").onclick = () => {
    if (Date.now() - armed > 4000) { armed = Date.now(); $("#reset").textContent = "Tocca di nuovo per cancellare tutto"; setTimeout(() => { $("#reset").textContent = "Ricomincia"; }, 4000); return; }
    for (const k of Object.keys(st)) delete st[k]; save(); location.reload();
  };
})();
</script>
</body>
</html>
`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const val = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const file = args.find((a, i) => !a.startsWith("-") && !["-o", "--app"].includes(args[i - 1]));
  if (!file) { console.error("Uso: node tools/proposte.mjs <spec.json> [-o proposte.html] [--app <cartella app>]"); process.exit(1); }
  let spec;
  try { spec = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { console.error(`Non riesco a leggere ${file}: ${e.message}`); process.exit(1); }
  try {
    const html = creaPagina(incorporaImmagini(spec, path.dirname(path.resolve(file))), { appCss: stiliApp(val("--app")) });
    const out = val("-o") || path.join(path.dirname(file), "proposte.html");
    fs.writeFileSync(out, html);
    console.log(`Proposte: ${spec.proposte.length} → ${out} (${Math.round(html.length / 1024)} KB)`);
  } catch (e) { console.error(e.message); process.exit(1); }
}
