import test from "node:test";
import assert from "node:assert/strict";
import { boxIconSVG, SIZES } from "../tools/box-icon.mjs";
import { mascotSVG } from "../js/mascot.js";

const base = { mascot: mascotSVG({ size: 120, uid: "t" }), box: "#c2416b", bg: "#3d6fb6", ink: "#4a3550", paw: "#ffd6a5", symbol: '<path d="M5 12h14"/>' };

test("cubo isometrico con mascotte, simbolo e colori dell'app", () => {
  const s = boxIconSVG(base);
  assert.match(s, /^<svg[^>]*viewBox="0 0 512 512"/);
  assert.match(s, /stop-color="#c2416b"/);                  // fianco destro nel colore dell'app
  const sticker = s.indexOf('clip-path="url(#bx-rf)"'), flap = s.lastIndexOf('url(#bx-ff)');
  assert.ok(sticker > 0 && sticker < flap);                 // adesivo sul fianco, sotto l'aletta anteriore
  assert.match(s, /M5 12h14/);                              // simbolo sull'etichetta
  assert.match(s, /scale\(2\.5000\)/);                      // mascotte 120 → 300 px
  assert.equal((s.match(/<svg/g) || []).length, 1);         // mascotte incorporata, non annidata
  assert.doesNotMatch(s, /dropbox|google/i);                // niente loghi altrui
});

test("app senza mascotte: solo scatola e simbolo", () => {
  const s = boxIconSVG({ ...base, mascot: "" });
  assert.doesNotMatch(s, /scale\(2\.5000\)/);
  assert.doesNotMatch(s, /bx-paw\)" stroke/);
});

test("errori chiari su colori e simbolo", () => {
  assert.throws(() => boxIconSVG({ ...base, box: "rosa" }), /box/);
  assert.throws(() => boxIconSVG({ ...base, symbol: " " }), /symbol/);
  assert.throws(() => boxIconSVG({ ...base, mascot: "<svg></svg>" }), /viewBox/);
});

test("misure di Dropbox e Google", () => assert.deepEqual(SIZES, { dropbox: [64, 256], google: [120] }));
