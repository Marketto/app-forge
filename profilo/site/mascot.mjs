// Forgino, il leone di app-forge (R01). UNICA fonte: la usano tools/build-catalog.mjs (pagina, favicon) e la pagina.
// Disegnato con il kit delle app (template/pwa-statica/js/mascot-kit.js), stile soft scelto nella pagina di proposte
// del 2026-12-05. Gruppi animati dal CSS del catalogo: m-body, m-lids, m-head, m-ear, m-tail, m-crown, m-look, m-shine.
import { buildMascot } from "../../template/pwa-statica/js/mascot-kit.js";
export const ICON_BG = "#3d6fb6"; // R04: blu che esalta l'arancio (contrasto ≥ 3:1)
export const NOME = "Forgino";
export const FRASI = [
  "Ciao! Sono Forgino, le ho costruite io 🦁",
  "Un'app alla volta, con il mio martellino!",
  "Vuoi crearne una? Apri «Cos'è app-forge»!",
  "Tutte gratuite e senza server. Ruggito di gioia!",
  "Toccami ancora, mi fa il solletico!",
];

/** Scheda di Forgino: fabbro allegro, paziente, orgoglioso; criniera arancio, coda lunga, martellino. */
export const SPEC = {
  style: "soft", ears: "round", tail: "long", crown: "mane", muzzle: true,
  colors: { body: "#ffd27f", crown: "#f29a3e", cheek: "#ff9fb3", iris: "#6b3fd0" },
  accessory: (c, { L, W }) => `<g transform="translate(88 104) rotate(32) scale(.9)"><rect x="-2.2" y="-4" width="4.4" height="22" rx="2.2" fill="#c08a58" ${L(W.det)}/><rect x="-10" y="-12" width="20" height="10" rx="3.2" fill="#cfc9dc" ${L(W.part)}/><path d="M-7-10h9" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".8"/></g>`,
};

/** Forgino in SVG. mood: happy, joy, wow, think, sleep, oops, sad, love; mini = solo la testa (favicon, 28 px). */
export function lionSVG({ size = 160, mood = "happy", uid = "fg", mini = false } = {}) {
  return buildMascot(SPEC, { size, mood, uid, mini, label: "" });
}

/** Icona/favicon: la versione mini di Forgino su sfondo pieno arrotondato. */
export const iconSVG = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="27" fill="${ICON_BG}"/><g transform="translate(6 6) scale(.9)">${lionSVG({ uid: "fi", mini: true }).replace(/<svg[^>]*>|<\/svg>/g, "")}</g></svg>`;
