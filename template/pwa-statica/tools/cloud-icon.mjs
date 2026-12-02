// Icona per registrare l'app su Dropbox (Branding: 64 e 256 px) e Google (consenso: 120 px). Regola R18.
//   npm run icona-cloud -- --simbolo <nome in tools/icons/icons.mjs | file.svg> [--scatola #rrggbb] [--sfondo #rrggbb]
// Default: scatola = --accent del tema chiaro, sfondo = sfondo dell'icona dell'app (R04).
import fs from "node:fs";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { mascotSVG, COLORS } from "../js/mascot.js";
import { CONFIG } from "../js/config.js";
import { iconBackground } from "./colors.mjs";
import { ICONS } from "./icons/icons.mjs";
import { boxIconSVG, SIZES } from "./box-icon.mjs";

const { values: o } = parseArgs({ options: { simbolo: { type: "string" }, scatola: { type: "string" }, sfondo: { type: "string" }, dest: { type: "string", default: "branding" } } });
if (!o.simbolo) {
  console.error(`Manca --simbolo: un'icona che richiama l'app (${Object.keys(ICONS).join(", ")}) oppure un file .svg 24×24.`);
  process.exit(1);
}
const symbol = ICONS[o.simbolo] ?? (fs.existsSync(o.simbolo) ? fs.readFileSync(o.simbolo, "utf8").replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, "") : "");
if (!symbol) { console.error(`Simbolo sconosciuto: ${o.simbolo}`); process.exit(1); }
const accent = /--accent:\s*(#[0-9a-f]{6})/i.exec(fs.readFileSync("css/style.css", "utf8"))?.[1];

const svg = boxIconSVG({
  mascot: CONFIG.mascot ? mascotSVG({ size: 120, uid: "bx" }) : "",
  box: o.scatola || accent, bg: o.sfondo || COLORS.iconBg || iconBackground(COLORS.body),
  ink: COLORS.ink, paw: COLORS.body, symbol,
});
fs.mkdirSync(o.dest, { recursive: true });
fs.writeFileSync(`${o.dest}/cloud-icon.svg`, svg);
for (const s of [...SIZES.dropbox, ...SIZES.google]) await sharp(Buffer.from(svg)).resize(s, s).png().toFile(`${o.dest}/cloud-icon-${s}.png`);
console.log(`Icona cloud OK → ${o.dest}/cloud-icon.svg e cloud-icon-{${[...SIZES.dropbox, ...SIZES.google].join(",")}}.png
Dropbox: App Console → la tua app → Branding → 64 e 256 px. Google: schermata di consenso → logo 120 px.`);
