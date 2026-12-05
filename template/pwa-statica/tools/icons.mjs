// R04: icone dell'app dalla mascotte (js/mascot.js) su uno sfondo pieno che ne esalta i colori.
// Sfondo: COLORS.iconBg se impostato, altrimenti calcolato (tinta vicina o complementare, contrasto ≥ 3:1 col corpo).
//   node tools/icons.mjs        CHROMIUM_PATH=/percorso/chrome se Playwright non trova il browser
import fs from "node:fs";
import { chromium } from "playwright";
import { mascotSVG, COLORS } from "../js/mascot.js";
import { iconBackground, contrast } from "./colors.mjs";

const bg = COLORS.iconBg || iconBackground(COLORS.body);
const inner = mascotSVG({ size: 120 }).replace(/<svg[^>]*>|<\/svg>/g, "");
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="28" fill="${bg}"/><g transform="translate(9 7) scale(.85)">${inner}</g></svg>`;
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="${bg}"/><g transform="translate(18 16) scale(.7)">${inner}</g></svg>`;
fs.mkdirSync("icons", { recursive: true });
fs.writeFileSync("icons/icon.svg", icon);
// Favicon: la versione mini (solo la testa) si legge meglio a 16–32 px della mascotte intera.
const miniInner = mascotSVG({ size: 120, mini: true, uid: "fav" }).replace(/<svg[^>]*>|<\/svg>/g, "");
fs.writeFileSync("icons/favicon.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="28" fill="${bg}"/><g transform="translate(6 6) scale(.9)">${miniInner}</g></svg>`);

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await browser.newPage();
// R17: icona piccola della barra di stato per le notifiche: sagoma bianca della versione mini (Android la vuole così).
const badge = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" style="filter:brightness(0) invert(1)">${miniInner}</svg>`;
for (const [name, svg, size] of [["icon-192.png", icon, 192], ["icon-512.png", icon, 512], ["maskable-512.png", maskable, 512], ["badge-96.png", badge, 96]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0;background:transparent">${svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body>`);
  await page.screenshot({ path: `icons/${name}`, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
}
await browser.close();
console.log(`Icone OK → icons/ (sfondo ${bg}, contrasto col corpo ${contrast(COLORS.body, bg).toFixed(1)}:1)`);
