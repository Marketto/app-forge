// Icona per registrare un'app presso un servizio cloud (Dropbox 64 e 256 px, Google 120 px): skill icona-cloud, R18.
// Si usa solo se l'app ha la condivisione su un servizio cloud e il proprietario la chiede: nelle app non si copia niente.
//   node tools/icona-cloud.mjs --app ../mia-app --simbolo <icona|file.svg> --varianti        # anteprime A/B/C per le proposte (R00)
//   node tools/icona-cloud.mjs --app ../mia-app --simbolo <icona|file.svg> --scatola "#…" --sfondo "#…"   # icona scelta → branding/
// Con --app legge da sola mascotte e colori delle app fatte dal modello; per le altre: --mascotte m.svg e --colori "#a,#b".
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";
import { boxIconSVG, boxWarning, boxPalettes, svgColors, mascotBody, SIZES } from "./box-icon.mjs";
import { ICONS } from "../template/pwa-statica/tools/icons/icons.mjs";
import { iconBackground } from "../template/pwa-statica/tools/colors.mjs";

const PX = [...SIZES.dropbox, ...SIZES.google];
const HEX = /#[0-9a-f]{6}\b/gi;

/** Mascotte e colori di un'app: da js/mascot.js e css/style.css (app fatte dal modello), altrimenti da --mascotte/--colori. */
export async function leggiApp({ app = "", mascotte = "", colori = "" }) {
  const r = { svg: "", app: (colori.match(HEX) || []).map(c => c.toLowerCase()), ink: "", body: "", iconBg: "" };
  if (app) {
    const js = path.join(app, "js/mascot.js"), cfg = path.join(app, "js/config.js"), css = path.join(app, "css/style.css");
    if (fs.existsSync(js)) {
      try {
        const m = await import(pathToFileURL(path.resolve(js)).href);
        const C = fs.existsSync(cfg) ? (await import(pathToFileURL(path.resolve(cfg)).href)).CONFIG : {};
        if (C?.mascot !== false && m.mascotSVG) r.svg = m.mascotSVG({ size: 120, uid: "cm" });
        Object.assign(r, { ink: m.COLORS?.ink || "", body: m.COLORS?.body || "", iconBg: m.COLORS?.iconBg || "" });
      } catch { /* mascotte non leggibile: si usa --mascotte */ }
    }
    if (fs.existsSync(css)) { // solo il tema chiaro: la prima definizione di ogni variabile (gli altri temi la ripetono)
      const seen = new Map();
      for (const m of fs.readFileSync(css, "utf8").matchAll(/(--(?:accent|primary|brand|app)[\w-]*):\s*(#[0-9a-f]{6})\b/gi)) if (!seen.has(m[1])) seen.set(m[1], m[2].toLowerCase());
      r.app.push(...seen.values());
    }
  }
  if (mascotte) {
    if (!fs.existsSync(mascotte)) throw new Error(`Mascotte non trovata: ${mascotte}`);
    r.svg = fs.readFileSync(mascotte, "utf8");
  }
  r.mascot = svgColors(r.svg);
  if (!/^#[0-9a-f]{6}$/i.test(r.body)) r.body = mascotBody(r.mascot);
  r.ink ||= r.mascot.find(c => !mascotBody([c])) || "#4a3550";
  if (!r.iconBg && r.body) r.iconBg = iconBackground(r.body); // R04: lo stesso sfondo dell'icona dell'app
  r.app = [...new Set(r.app)];
  return r;
}

async function scrivi(svg, dest) {
  fs.mkdirSync(dest, { recursive: true });
  fs.writeFileSync(path.join(dest, "cloud-icon.svg"), svg);
  let sharp;
  try { sharp = (await import("sharp")).default; } catch {
    for (const s of PX) fs.rmSync(path.join(dest, `cloud-icon-${s}.png`), { force: true }); // i vecchi PNG non corrisponderebbero più
    return false;
  }
  for (const s of PX) await sharp(Buffer.from(svg)).resize(s, s).png().toFile(path.join(dest, `cloud-icon-${s}.png`));
  return true;
}

/**
 * Con `varianti`: scrive le anteprime A, B, C (colori proposti da boxPalettes) in dest/A… e le restituisce.
 * Senza: scrive l'icona con scatola e sfondo scelti in dest (default <app>/branding).
 */
export async function iconaCloud({ app = "", mascotte = "", colori = "", scatola = "", sfondo = "", simbolo = "", pieno = false, varianti = false, dest = "" }) {
  if (!simbolo) throw new Error(`Serve --simbolo: un'icona (${Object.keys(ICONS).join(", ")}) o un file .svg che ricorda l'app.`);
  const symbol = Object.hasOwn(ICONS, simbolo) ? ICONS[simbolo] : fs.existsSync(simbolo) ? fs.readFileSync(simbolo, "utf8") : "";
  if (!symbol) throw new Error(`Simbolo sconosciuto: ${simbolo}`);
  const a = await leggiApp({ app, mascotte, colori });
  const make = (box, bg) => boxIconSVG({ mascot: a.svg, box, bg, ink: a.ink, paw: a.svg ? a.body : "", symbol, symbolFill: pieno });
  dest ||= varianti ? path.join(app || ".", `docs/proposte/${new Date().toISOString().slice(0, 10)}-icona`) : path.join(app || ".", "branding"); // come nella skill

  if (varianti) {
    const pal = boxPalettes({ app: a.app, mascot: a.mascot, body: a.body, iconBg: a.iconBg });
    if (!pal.length) throw new Error("Non trovo colori dell'app o della mascotte: passa --colori \"#a,#b\" (e --mascotte se l'app non è fatta dal modello).");
    let png = true;
    for (const p of pal) png = (await scrivi(make(p.box, p.bg), path.join(dest, p.id))) && png;
    return `Varianti per la pagina di proposte (R00) in ${dest}:\n${pal.map(p => `  ${p.id}: --scatola "${p.box}" --sfondo "${p.bg}"`).join("\n")}${png ? "" : "\nSolo SVG: per i PNG serve sharp (npm install nel repo di app-forge)."}`;
  }
  if (!scatola || !sfondo) throw new Error("Servono --scatola e --sfondo: prima proponi le varianti con --varianti e falle scegliere (R00).");
  const png = await scrivi(make(scatola, sfondo), dest);
  const warn = boxWarning(scatola, sfondo);
  return `Icona cloud OK → ${dest}/cloud-icon.svg${png ? ` e cloud-icon-{${PX.join(",")}}.png` : ` (per i PNG ${PX.join(", ")} px serve sharp)`}${warn ? `\n⚠️  ${warn}` : ""}`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const str = ["app", "mascotte", "colori", "scatola", "sfondo", "simbolo", "dest"].map(k => [k, { type: "string" }]);
    const { values } = parseArgs({ options: Object.fromEntries([...str, ["pieno", { type: "boolean" }], ["varianti", { type: "boolean" }]]) });
    console.log(await iconaCloud(values));
  } catch (e) { console.error(e.message); process.exit(1); }
}
