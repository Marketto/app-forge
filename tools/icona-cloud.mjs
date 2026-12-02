// Icona per registrare un'app QUALSIASI su Dropbox (64 e 256 px) e Google (120 px): skill icona-dropbox, R18.
// Usa la stessa funzione del modello (template/pwa-statica/tools/box-icon.mjs, R19). Le app fatte dal modello
// hanno già `npm run icona-cloud`; questo serve alle altre (es. Kapibo).
//   node tools/icona-cloud.mjs --scatola "#rrggbb" --sfondo "#rrggbb" --simbolo <icona|file.svg> [--mascotte file.svg]
//        [--inchiostro "#rrggbb"] [--zampe "#rrggbb"] [--pieno] [--dest branding]
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { boxIconSVG, boxWarning, SIZES } from "../template/pwa-statica/tools/box-icon.mjs";
import { ICONS } from "../template/pwa-statica/tools/icons/icons.mjs";

const PX = [...SIZES.dropbox, ...SIZES.google];

/** Scrive cloud-icon.svg e, se sharp c'è, i PNG. Restituisce un messaggio; lancia un errore se mancano dati. */
export async function iconaCloud({ scatola, sfondo, simbolo, mascotte = "", inchiostro = "#4a3550", zampe = "", pieno = false, dest = "branding" }) {
  if (!scatola || !sfondo) throw new Error("Servono --scatola e --sfondo (#rrggbb): colore principale dell'app e sfondo della sua icona.");
  if (!simbolo) throw new Error(`Serve --simbolo: un'icona (${Object.keys(ICONS).join(", ")}) o un file .svg.`);
  const symbol = Object.hasOwn(ICONS, simbolo) ? ICONS[simbolo] : fs.existsSync(simbolo) ? fs.readFileSync(simbolo, "utf8") : "";
  if (!symbol) throw new Error(`Simbolo sconosciuto: ${simbolo}`);
  if (mascotte && !fs.existsSync(mascotte)) throw new Error(`Mascotte non trovata: ${mascotte}`);
  const svg = boxIconSVG({ mascot: mascotte ? fs.readFileSync(mascotte, "utf8") : "", box: scatola, bg: sfondo, ink: inchiostro, paw: mascotte ? zampe : "", symbol, symbolFill: pieno });
  fs.mkdirSync(dest, { recursive: true });
  fs.writeFileSync(path.join(dest, "cloud-icon.svg"), svg);
  const warn = boxWarning(scatola, sfondo) ? `\n⚠️  ${boxWarning(scatola, sfondo)}` : "";
  let sharp;
  try { sharp = (await import("sharp")).default; } catch {
    for (const s of PX) fs.rmSync(path.join(dest, `cloud-icon-${s}.png`), { force: true }); // i vecchi PNG non corrisponderebbero più
    return `Scritto ${dest}/cloud-icon.svg. Per i PNG (${PX.join(", ")} px) serve sharp: lancialo dal repo di app-forge dopo npm install, oppure converti l'SVG.${warn}`;
  }
  for (const s of PX) await sharp(Buffer.from(svg)).resize(s, s).png().toFile(path.join(dest, `cloud-icon-${s}.png`));
  return `Icona cloud OK → ${dest}/cloud-icon.svg e cloud-icon-{${PX.join(",")}}.png${warn}`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { values } = parseArgs({ options: Object.fromEntries(["scatola", "sfondo", "simbolo", "mascotte", "inchiostro", "zampe", "dest"].map(k => [k, { type: "string" }]).concat([["pieno", { type: "boolean" }]])) });
    console.log(await iconaCloud(values));
  } catch (e) { console.error(e.message); process.exit(1); }
}
