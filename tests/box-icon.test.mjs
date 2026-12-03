// Si porta insieme a tools/box-icon.mjs: nessun'altra dipendenza.
import test from "node:test";
import assert from "node:assert/strict";
import { boxIconSVG, symbol24, prefixIds, splitSVG, boxWarning, boxPalettes, svgColors, mascotBody, SIZES } from "../tools/box-icon.mjs";

const MASCOT = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><radialGradient id="bx-l"/></defs><circle cx="60" cy="60" r="40" fill="url(#bx-l)"/></svg>';
const base = { mascot: MASCOT, box: "#c2416b", bg: "#3d6fb6", ink: "#4a3550", paw: "#ffd6a5", symbol: '<path d="M5 12h14"/>' };
const count = (s, re) => (s.match(re) || []).length;

test("cubo isometrico con mascotte, adesivo e colori dell'app", () => {
  const s = boxIconSVG(base);
  assert.match(s, /^<svg[^>]*viewBox="0 0 512 512"/);
  assert.match(s, /stop-color="#c2416b"/);                  // fianco destro nel colore dell'app
  const sticker = s.indexOf('clip-path="url(#bx-rf)"'), flap = s.lastIndexOf("url(#bx-ffr)");
  assert.ok(sticker > 0 && sticker < flap);                 // adesivo sul fianco, sotto l'aletta anteriore
  assert.match(s, /M5 12h14/);
  assert.match(s, /scale\(2\.5000\)/);                      // mascotte 120 → 300 px
  assert.equal(count(s, /<svg/g), 1);                       // mascotte incorporata, non annidata
  assert.doesNotMatch(s, /dropbox|google/i);                // niente loghi altrui
});

test("gli id della mascotte non si scontrano con quelli della scatola", () => {
  const s = boxIconSVG(base);
  assert.equal(count(s, /id="bx-l"/g), 1);
  assert.match(s, /id="m-bx-l"/);
  assert.match(s, /url\(#m-bx-l\)/);
  assert.equal(prefixIds(`<g id='a'><use href="#a"/></g>`, "p-"), `<g id='p-a'><use href="#p-a"/></g>`);
  // un solo passaggio: niente doppi prefissi, data-id intatto, stili e animazioni aggiornati
  assert.equal(prefixIds(`<g id="a"/><g id="m-a" data-id="a"/><style>#a{fill:red}</style><animate begin="a.click"/>`, "m-"),
    `<g id="m-a"/><g id="m-m-a" data-id="a"/><style>#m-a{fill:red}</style><animate begin="m-a.click"/>`);
});

test("mascotte con viewBox non standard e attributi sulla radice", () => {
  const s = boxIconSVG({ ...base, mascot: `<svg viewBox='-10,-10 240 240' fill="#123456"><path d="M0 0"/></svg>` });
  assert.match(s, /scale\(1\.2500\) translate\(10 10\)" fill="#123456"/);
  const t = splitSVG('<svg viewBox="0 0 10 10" transform="rotate(5)"><path/></svg><!-- fine -->');
  assert.equal(t.attrs, "");
  assert.equal(t.inner, "<path/>");
});

test("simbolo: pieni senza attributi doppi, SVG completo scalato a 24, loghi pieni", () => {
  assert.equal(symbol24(`<path class='f' fill="red" stroke="blue" d="M1"/>`, "#111111"), `<path d="M1" fill="#111111" stroke="none"/>`);
  assert.match(symbol24('<svg viewBox="0 -960 960 960" fill="currentColor"><path d="M1"/></svg>', "#111111"),
    /^<g transform="scale\(0\.025\) translate\(0 960\)" fill="#111111" stroke="none">/);
  assert.throws(() => symbol24("<svg><path/></svg>", "#111111"), /viewBox/);
  // Material Symbols scaricate: grigio chiaro e senza tratti → colore del tratto, pieno
  const mat = symbol24('<svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 -960 960 960" width="24" fill="#e3e3e3"><path d="M1"/></svg>', "#111111");
  assert.doesNotMatch(mat, /e3e3e3/);
  assert.match(mat, /fill="#111111" stroke="none"><path/);
  // a tratto con viewBox grande: spessore riscalato
  assert.match(symbol24('<svg viewBox="0 0 240 240" stroke="#000" fill="none"><path d="M1"/></svg>', "#111111"), /stroke-width="23"/);
  assert.match(boxIconSVG({ ...base, symbolFill: true }), /fill="#\w{6}" stroke="none"><path d="M5 12h14"/);
});

test("app senza mascotte: il simbolo esce dalla scatola, niente adesivo", () => {
  const s = boxIconSVG({ ...base, mascot: "" });
  assert.doesNotMatch(s, /scale\(2\.5000\)|bx-paw|m-bx-l|clip-path="url\(#bx-rf\)"><g transform/);
  assert.match(s, /scale\(4\.6\)[^>]*><path d="M5 12h14"/);
  assert.ok(s.indexOf("scale(4.6)") < s.indexOf("url(#bx-l)\""));   // dietro i fianchi: esce dalla scatola
});

test("colori proposti dai colori dell'app e della mascotte", () => {
  const colors = svgColors('<svg><path fill="#4a3550"/><path fill="#ffd6a5"/><path fill="#ffd6a5" stroke="#ffffff"/><stop stop-color="#ff9fb8"/></svg>');
  assert.deepEqual(colors, ["#ffd6a5", "#4a3550", "#ff9fb8"]);         // più usato per primo, niente bianco
  assert.equal(mascotBody(colors), "#ffd6a5");                          // non l'inchiostro
  const p = boxPalettes({ app: ["#c2416b", "#3d6fb6"], mascot: colors, body: "#ffd6a5", iconBg: "#3d6fb6" });
  assert.equal(p.length, 3);
  assert.deepEqual(p.map(x => x.id), ["A", "B", "C"]);
  assert.equal(p[0].box, "#c2416b");                                    // prima il colore dell'app…
  assert.equal(p[0].bg, "#3d6fb6");                                     // …sullo sfondo della sua icona
  for (const x of p) {
    assert.equal(boxWarning(x.box, x.bg), "");
    assert.notEqual(x.box, "#ffd6a5");                                  // la mascotte deve risaltare
  }
  assert.equal(new Set(p.map(x => x.box)).size, 3);
  assert.deepEqual(boxPalettes({}), []);
});

test("errori chiari", () => {
  assert.throws(() => boxIconSVG({ ...base, box: "rosa" }), /box/);
  assert.throws(() => boxIconSVG({ ...base, paw: "#abc" }), /paw/);
  assert.throws(() => boxIconSVG({ ...base, symbol: " " }), /symbol/);
  assert.throws(() => boxIconSVG({ ...base, mascot: "<svg></svg>" }), /viewBox/);
});

test("avviso se scatola e sfondo non si staccano", () => {
  assert.match(boxWarning("#c2416b", "#c84a70"), /distinguono poco/);
  assert.equal(boxWarning("#c2416b", "#2b65ab"), "");             // stessa luce ma tinte lontane: va bene
  assert.equal(boxWarning("#f7b45c", "#3d6fb6"), "");
});

test("misure di Dropbox e Google", () => assert.deepEqual(SIZES, { dropbox: [64, 256], google: [120] }));

test("simbolo con stroke-width sulla radice: nessun attributo doppio", () => {
  const svg = boxIconSVG({ box: "#ffe36e", bg: "#2f3b86", ink: "#4a3550", symbol: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round"><path d="M6 3h9v18H6z"/></svg>' });
  for (const tag of svg.match(/<[a-z][^>]*>/gi)) {
    const names = [...tag.matchAll(/\s([\w:-]+)\s*=/g)].map(m => m[1]);
    assert.equal(new Set(names).size, names.length, tag);
  }
});
