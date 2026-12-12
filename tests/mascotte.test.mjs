// tools/mascotte.mjs: criteri, profilo e controlli di mascotte e icone (skill verifica-mascotte).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CRITERI, profilo, controlla } from "../tools/mascotte.mjs";

// Cartelle temporanee dei test: si cancellano alla fine (chi le crea le toglie).
const creati = [];
test.after(() => { for (const d of creati) fs.rmSync(d, { recursive: true, force: true }); });

function repo(files) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "mascotte-"));
  creati.push(d);
  for (const [f, t] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), t); }
  return d;
}
const manifest = icons => JSON.stringify({ name: "x", icons });

test("criteri: chiavi uniche, comprese le regole del proprietario (viso libero, cosa indossa, cerchio)", () => {
  const k = CRITERI.map(c => c[0]);
  assert.equal(new Set(k).size, k.length);
  for (const c of ["viso-libero", "calza", "icona-cerchio", "icona-allineata", "personaggi"]) assert.ok(k.includes(c), c);
});

test("profilo: sorgenti dal nome, icone del manifest e di index.html, Android", () => {
  const d = repo({ "js/mascot.js": "x", "js/app.js": "x", "manifest.webmanifest": manifest([{ src: "icons/icon-192.png", sizes: "192x192" }]),
    "icons/icon-192.png": "x", "icons/icon.svg": "<svg/>", "index.html": '<link rel="icon" href="icons/icon.svg">',
    "android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png": "x" });
  const p = profilo(d, ["js/app.js"]);
  assert.deepEqual(p.sorgenti.sort(), ["js/app.js", "js/mascot.js"]);
  assert.deepEqual(p.manifest.map(i => [i.src, i.file]), [["icons/icon-192.png", "icons/icon-192.png"]]);
  assert.deepEqual(p.favicon, ["icons/icon.svg"]);
  assert.equal(p.android.length, 1);
});

test("controlla (senza browser): manifest senza 512 né maskable, icona mancante, «any maskable»", async () => {
  const d = repo({ "index.html": "<html></html>", "js/mascot.js": "x",
    "manifest.webmanifest": manifest([{ src: "icons/icon-192.png", sizes: "192x192", purpose: "any maskable" }, { src: "icons/manca.png", sizes: "96x96" }]), "icons/icon-192.png": "x" });
  const r = (await controlla(d, { misura: false })).map(x => `${x.livello} ${x.cosa}`).join("\n");
  assert.match(r, /⚠️ manifest senza icona 512x512/);
  assert.match(r, /icons\/manca\.png non trovata/);
  assert.match(r, /❔ la stessa immagine fa da icona e da maskable/);
  assert.match(r, /❔ nessuna favicon/);
  assert.doesNotMatch(r, /manifest senza icona maskable/, "any maskable conta come maskable");
});
