import { test } from "node:test";
import assert from "node:assert/strict";
import { pick, cmp, STEPS } from "../js/tour.js";

test("confronto di versioni", () => {
  assert.ok(cmp("0.10.0", "0.9.9") > 0);
  assert.equal(cmp("1.2.0", "1.2"), 0);
});

test("wizard: tutto al primo avvio, solo novità dopo un aggiornamento, niente se già visto", () => {
  const steps = [...STEPS, { id: "nuova", v: "0.2.0", sel: "#x" }];
  assert.deepEqual(pick("", "0.1.0", steps).map(s => s.id), STEPS.map(s => s.id));
  assert.deepEqual(pick("0.1.0", "0.2.0", steps).map(s => s.id), ["news", "nuova", "end"]);
  assert.deepEqual(pick("0.2.0", "0.2.0", steps), []);
});

import { place } from "../js/tour.js";
const V = { w: 390, h: 800, top: 60 };
test("wizard: riquadro attorno all'elemento e scheda che non lo copre", () => {
  const r = { left: 20, top: 300, right: 370, bottom: 360, width: 350, height: 60 };
  const { hole, card } = place(r, V, { w: 350, h: 220 });
  assert.deepEqual([hole.left, hole.top, hole.width, hole.height], [12, 292, 366, 76]);
  assert.equal(card.side, "below");
  assert.ok(card.top >= hole.bottom, "sotto il riquadro");
});
test("wizard: elemento in basso → scheda sopra; mai sotto le barre fisse", () => {
  const r = { left: 20, top: 640, right: 370, bottom: 700, width: 350, height: 60 };
  const { hole, card } = place(r, V, { w: 350, h: 220 });
  assert.equal(card.side, "above");
  assert.ok(card.top + 220 <= hole.top && card.top >= V.top);
  const alto = place({ left: 0, top: 10, right: 390, bottom: 50, width: 390, height: 40 }, V, { w: 350, h: 220 });
  assert.ok(alto.hole.top >= V.top, "il riquadro non finisce sotto la barra fissa");
});
