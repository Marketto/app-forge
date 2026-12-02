// Icona per registrare l'app su Dropbox (Branding: 64 e 256 px) e Google (consenso: 120 px). Regola R18, skill icona-dropbox.
//   npm run icona-cloud -- --simbolo <nome in tools/icons/icons.mjs | file.svg> [--pieno] [--scatola #rrggbb] [--sfondo #rrggbb] [--dest cartella]
// Default: scatola = --accent del tema chiaro, sfondo = sfondo dell'icona dell'app (R04), file in branding/.
import fs from "node:fs";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { mascotSVG, COLORS } from "../js/mascot.js";
import { CONFIG } from "../js/config.js";
import { iconBackground, contrast, hex2rgb } from "./colors.mjs";
import { ICONS } from "./icons/icons.mjs";
import { boxIconSVG, SIZES } from "./box-icon.mjs";

const fail = msg => { console.error(msg); process.exit(1); };
let o;
try {
  ({ values: o } = parseArgs({ options: { simbolo: { type: "string" }, pieno: { type: "boolean" }, scatola: { type: "string" }, sfondo: { type: "string" }, dest: { type: "string", default: "branding" } } }));
} catch (e) { fail(e.message); }
if (!o.simbolo) fail(`Manca --simbolo: un'icona che richiama l'app (${Object.keys(ICONS).join(", ")}) oppure un file .svg.`);
const symbol = Object.hasOwn(ICONS, o.simbolo) ? ICONS[o.simbolo] : fs.existsSync(o.simbolo) ? fs.readFileSync(o.simbolo, "utf8") : "";
if (!symbol) fail(`Simbolo sconosciuto: ${o.simbolo}`);
const box = o.scatola || /--accent:\s*(#[0-9a-f]{6})\b/i.exec(fs.existsSync("css/style.css") ? fs.readFileSync("css/style.css", "utf8") : "")?.[1];
if (!box) fail("Manca il colore della scatola: aggiungi --scatola #rrggbb (non ho trovato --accent in css/style.css).");
const bg = o.sfondo || COLORS.iconBg || iconBackground(COLORS.body);

let svg;
try {
  svg = boxIconSVG({ mascot: CONFIG.mascot ? mascotSVG({ size: 120, uid: "cm" }) : "", box, bg, ink: COLORS.ink, paw: COLORS.body, symbol, symbolFill: !!o.pieno });
} catch (e) { fail(e.message); }
fs.mkdirSync(o.dest, { recursive: true });
fs.writeFileSync(`${o.dest}/cloud-icon.svg`, svg);
for (const s of [...SIZES.dropbox, ...SIZES.google]) await sharp(Buffer.from(svg)).resize(s, s).png().toFile(`${o.dest}/cloud-icon-${s}.png`);
console.log(`Icona cloud OK → ${o.dest}/cloud-icon.svg e cloud-icon-{${[...SIZES.dropbox, ...SIZES.google].join(",")}}.png`);
// Scatola e sfondo devono staccarsi: per luce (contrasto) o per tinta (distanza tra i colori).
const dist = Math.hypot(...hex2rgb(box).map((v, i) => (v - hex2rgb(bg)[i]) * 255));
if (contrast(box, bg) < 1.5 && dist < 110) console.warn(`⚠️  Scatola ${box} e sfondo ${bg} si distinguono poco: prova un'altra --scatola o --sfondo.`);
if (o.dest === "branding") console.log("Dropbox: App Console → la tua app → Branding → 64 e 256 px. Google: schermata di consenso → logo 120 px.");
