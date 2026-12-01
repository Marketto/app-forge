// R01: __MASCOTTE__ (__ANIMALE__). UNICA fonte della mascotte: la usano la pagina (js/mascot-live.js) e tools/icons.mjs.
// Funzione pura (niente DOM): restituisce l'SVG. È un segnaposto tondo: ridisegnalo come __ANIMALE__ con la skill mascotte-e-icone
// (kawaii anni '90/2000, con volumi, ombre, riflessi e dettagli dell'animale), mantenendo i gruppi m-body, m-eyes, m-pupils,
// m-ground e mettendo class="m-sway" (con style="--d:-0.4s" sfalsato) sulle parti secondarie: orecchie, coda, braccia, pinne…
export const COLORS = {
  body: "__COLORE__", ink: "#4a3550", cheek: "#ff9fb8", shine: "#ffffff", iris: "#6b4a8f",
  iconBg: "", // R04: sfondo dell'icona; vuoto = calcolato da tools/icons.mjs per esaltare il colore della mascotte
};

// Tinta più chiara (k > 0) o più scura (k < 0) del colore: per luce e ombra del volume.
export function tint(hex, k) {
  const n = parseInt(hex.slice(1), 16), to = k > 0 ? 255 : 0, a = Math.abs(k);
  const ch = s => Math.round(((n >> s) & 255) + (to - ((n >> s) & 255)) * a);
  return `#${[16, 8, 0].map(s => ch(s).toString(16).padStart(2, "0")).join("")}`;
}

let n = 0;

export function mascotSVG({ mood = "happy", size = 140, uid } = {}) {
  const c = COLORS, id = uid || `m${++n}`;
  const wow = mood === "wow";
  const eyes = mood === "sleep"
    ? `<path d="M39 62q7 6 14 0M67 62q7 6 14 0" stroke="${c.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`
    : `<g class="m-eyes"><ellipse cx="46" cy="61" rx="8" ry="${wow ? 10 : 9}" fill="url(#${id}-iris)" stroke="${c.ink}" stroke-width="1.6"/><ellipse cx="74" cy="61" rx="8" ry="${wow ? 10 : 9}" fill="url(#${id}-iris)" stroke="${c.ink}" stroke-width="1.6"/>
       <g class="m-pupils" fill="${c.shine}"><ellipse cx="49" cy="56.8" rx="3.4" ry="3.8"/><ellipse cx="77" cy="56.8" rx="3.4" ry="3.8"/><circle cx="43.6" cy="65" r="1.6"/><circle cx="71.6" cy="65" r="1.6"/></g></g>`;
  const mouth = { happy: "M55 74q5 5 10 0", think: "M56 76q4-1.5 8 0", wow: "M57 74a3 4 0 1 0 6 0a3 4 0 1 0-6 0", sleep: "M57 76q3 2 6 0" }[mood] || "M55 74q5 5 10 0";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true" focusable="false" data-mood="${mood}">
  <defs>
    <radialGradient id="${id}-body" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="${tint(c.body, .55)}"/><stop offset=".45" stop-color="${c.body}"/><stop offset="1" stop-color="${tint(c.body, -.18)}"/></radialGradient>
    <radialGradient id="${id}-iris" cx=".5" cy=".7" r=".75"><stop offset="0" stop-color="${c.iris}"/><stop offset="1" stop-color="#22142a"/></radialGradient>
    <radialGradient id="${id}-cheek"><stop offset="0" stop-color="${c.cheek}" stop-opacity=".9"/><stop offset="1" stop-color="${c.cheek}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}-shine" cx=".4" cy=".4" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}-ground"><stop offset="0" stop-color="${c.ink}" stop-opacity=".28"/><stop offset="1" stop-color="${c.ink}" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse class="m-ground" cx="60" cy="110" rx="34" ry="6" fill="url(#${id}-ground)"/>
  <g class="m-body">
    <path d="M60 18c28 0 46 20 46 48s-18 40-46 40-46-12-46-40 18-48 46-48z" fill="url(#${id}-body)" stroke="${c.ink}" stroke-width="2.6"/>
    <ellipse cx="44" cy="34" rx="12" ry="7" transform="rotate(-28 44 34)" fill="url(#${id}-shine)"/>
    <path d="M94 74q-8 22-30 28" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".35"/>
    <ellipse cx="35" cy="76" rx="9" ry="6" fill="url(#${id}-cheek)"/><ellipse cx="85" cy="76" rx="9" ry="6" fill="url(#${id}-cheek)"/>
    ${eyes}
    <path d="${mouth}" stroke="${c.ink}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  </g>
</svg>`;
}
