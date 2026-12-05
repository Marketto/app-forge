import test from "node:test";
import assert from "node:assert/strict";
import { lufs, peakDb } from "../tools/loudness.mjs";

const sine = (amp, f, rate, secs) => Float32Array.from({ length: rate * secs }, (_, i) => amp * Math.sin(2 * Math.PI * f * i / rate));

test("LUFS come BS.1770: seno a 1 kHz a −20 dBFS ≈ −23 LUFS", () => {
  const L = lufs([sine(0.1, 997, 48000, 5)], 48000);
  assert.ok(Math.abs(L - -23) < 0.2, `L=${L}`);
  assert.ok(Math.abs(peakDb([sine(0.1, 997, 48000, 1)]) - -20) < 0.05);
});

test("due canali uguali: +3 LU; silenzio: −Infinity", () => {
  const s = sine(0.1, 997, 48000, 3);
  assert.ok(Math.abs(lufs([s, s], 48000) - lufs([s], 48000) - 3.01) < 0.05);
  assert.equal(lufs([new Float32Array(48000)], 48000), -Infinity);
});
