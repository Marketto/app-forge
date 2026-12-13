import test from "node:test";
import assert from "node:assert/strict";
import { buildMascot, MOODS, palette, tint, COATS, coat, celTones, VOL } from "../js/mascot-kit.js";
import { mascotSVG } from "../js/mascot.js";
import { checkMascot } from "../tools/mascotte-check.mjs";

const SPECS = [
  { style: "soft", ears: "round", tail: "puff" },
  { style: "cel", ears: "pointy", tail: "long", crown: "mane", muzzle: true, whiskers: true },
  { style: "soft", ears: "long", crown: "tuft", pattern: "spots" },
  { style: "cel", ears: "feline", tail: "long", muzzle: "feline", cheeks: "ruff", pattern: "rosettes", depth: true, whiskers: true },
  { style: "soft", ears: "feline", tail: "long", muzzle: "feline", pattern: "cheetah", depth: true },
];
const COL = { body: "#ffd6a5", cheek: "#ff9eb5", iris: "#6a5acd" };

test("il modello passa il controllo della mascotte (anche col colore segnaposto)", () => {
  assert.deepEqual(checkMascot(mascotSVG({ uid: "t1" }), mascotSVG({ uid: "t2", mini: true })), []);
});

test("ogni combinazione del kit passa il controllo, in tutti gli umori", () => {
  for (const [i, spec] of SPECS.entries()) for (const mood of MOODS) {
    const full = buildMascot({ ...spec, colors: COL }, { mood, uid: `s${i}${mood}` });
    const mini = buildMascot({ ...spec, colors: COL }, { mood, uid: `m${i}${mood}`, mini: true });
    assert.deepEqual(checkMascot(full, mini), [], `${spec.style}/${spec.ears}/${mood}`);
    assert.match(full, new RegExp(`data-mood="${mood}"`));
  }
});

test("due mascotte nella stessa pagina non condividono id (anche senza uid)", () => {
  const ids = s => [...s.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  for (const [a, b] of [[mascotSVG({ uid: "a" }), mascotSVG({ uid: "b" })], [mascotSVG(), mascotSVG()], [mascotSVG({ mini: true }), mascotSVG()]]) {
    const x = ids(a), y = ids(b);
    assert.ok(x.length > 0);
    assert.equal(x.filter(i => y.includes(i)).length, 0);
  }
});

test("la palette ricava tinte coerenti e un contorno non nero", () => {
  const p = palette(COL);
  assert.match(p.line, /^#[0-9a-f]{6}$/i);
  assert.notEqual(p.line.toLowerCase(), "#000000");
});

test("il controllo trova ogni difetto", () => {
  const full = mascotSVG({ uid: "d1" }), mini = mascotSVG({ uid: "d2", mini: true });
  const cases = [
    ["gruppo mancante", full.replace(/class="m-look"/g, 'class="x"'), mini, /m-look/],
    ["stato spento", full.replace(/\[data-mood="joy"\] \.m-st-joy/g, ""), mini, /«joy» non si accende/],
    ["stato mancante", full.replace(/m-st-sad/g, "x"), mini, /«sad»/],
    ["due stili", full.replace(/m-(soft|cel)"/, "m-soft m-cel\""), mini, /un solo stile/],
    ["id doppio", full.replace("</svg>", '<g id="dup"/><g id="dup"/></svg>'), mini, /id ripetuti/],
    ["contorno nero", full.replace(/--m-line,\s*#[0-9a-f]+/gi, "--m-line, #000000"), mini, /nero puro/],
    ["senza contorno", full.replace(/--m-line/g, "--x"), mini, /m-ol/],
    ["riflessi", full.replace(/<g class="m-shine">[\s\S]*?<\/g>/g, '<g class="m-shine"></g>'), mini, /due riflessi/],
    ["senza mini", full, null, /versione mini/],
    ["mini con zampe", full, mini.replace("</svg>", '<g class="m-paws"/></svg>'), /non deve avere \.m-paws/],
    ["mini sottile", full, mini.replace(/(class="m-ol"[^>]*stroke-width=")[\d.]+/g, "$11"), /troppo sottili/],
  ];
  assert.deepEqual(checkMascot(full, mini), [], "la mascotte del modello è a posto");
  for (const [name, f, m, re] of cases) assert.ok(checkMascot(f, m).some(b => re.test(b)), name);
  assert.ok(checkMascot(full, mini, { iris: "red" }).some(b => /colore «iris»/.test(b)), "colore non valido");
  assert.deepEqual(checkMascot(full, mini, { body: "__COLORE__", iris: "#abc" }), [], "segnaposto e #rgb vanno bene");
});

test("ogni frase usata dalla mascotte esiste in italiano e in inglese", async () => {
  const fs = await import("node:fs");
  const src = fs.readFileSync(new URL("../js/mascot-live.js", import.meta.url), "utf8");
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const keys = new Set([...src.matchAll(/mascot\.ev\.(\w+)/g), ...(src + app).matchAll(/\bsay\("(\w+)"/g)].map(m => m[1]));
  for (const k of src.match(/REACT = \{([\s\S]*?)\};/)[1].matchAll(/(\w+):\s*\[/g)) keys.add(k[1]);
  assert.ok(["hug", "done", "cheer", "hello"].every(k => keys.has(k)), "chiavi lette dal sorgente (anche da say)");
  for (const lang of ["it", "en"]) {
    const loc = JSON.parse(fs.readFileSync(new URL(`../locales/${lang}.json`, import.meta.url)));
    for (const k of keys) assert.ok(loc[`mascot.ev.${k}`], `${lang}: manca mascot.ev.${k}`);
  }
});

test("tint accetta #rgb e #rrggbb", () => {
  assert.equal(tint("#fc8", 0), "#ffcc88");
  assert.equal(tint("#ffcc88", 0), "#ffcc88");
  assert.equal(tint("#000000", 1), "#ffffff");
  const a = palette({ body: "#fc8" }).line, b = palette({ body: "#ffcc88" }).line;
  assert.equal(a, b, "il contorno non cambia tra #rgb e #rrggbb");
});

test("felini: manto ritagliato su testa, corpo e coda; muso e orecchie feline", () => {
  for (const pattern of ["cheetah", "rosettes"]) {
    const svg = buildMascot({ colors: COL, ears: "feline", tail: "long", muzzle: "feline", cheeks: "ruff", pattern, depth: true }, { uid: "f" + pattern });
    for (const zone of ["ch", "cb", "tl"]) assert.match(svg, new RegExp(`clip-path="url\\(#f${pattern}-${zone}\\)"`), `${pattern} ${zone}`);
    assert.ok(svg.includes(coat(pattern, "head", palette(COL))), "manto della testa");
  }
  const p = palette(COL);
  // ogni rosetta = un centro + 5 macchie; il ghepardo ha solo macchie piene
  assert.equal((coat("rosettes", "body", p).match(/<ellipse/g) || []).length, COATS.rosettes.body.length * 5);
  assert.equal((coat("cheetah", "head", p).match(/<circle/g) || []).length, COATS.cheetah.head.length);
  assert.equal(coat("nessuno", "head", p), "");
  // le macchie della testa stanno lontane da occhi (44/76, 54) e muso (60, 65)
  for (const [x, y] of [...COATS.cheetah.head, ...COATS.rosettes.head, ...COATS.rosettes.dots]) {
    for (const [ex, ey, r] of [[44, 54, 12], [76, 54, 12], [60, 65, 11]]) assert.ok(Math.hypot(x - ex, y - ey) > r, `${x},${y}`);
  }
});

test("senza le opzioni nuove il disegno non cambia (compatibile con le mascotte già fatte)", () => {
  const old = buildMascot({ colors: COL, ears: "round", tail: "long", muzzle: true }, { uid: "o" });
  assert.ok(!/-tl\)|M56\.2 59\.6|M24 54l-7 3/.test(old));
});

test("forma «volume»: ogni combinazione passa il controllo, in tutti gli umori, anche mini", () => {
  for (const [i, spec] of [...SPECS, { style: "cel", ears: "round", crown: "spikes", tail: "none" }].entries()) for (const mood of MOODS) {
    const full = buildMascot({ ...spec, forma: "volume", colors: COL }, { mood, uid: `v${i}${mood}` });
    const mini = buildMascot({ ...spec, forma: "volume", colors: COL }, { mood, uid: `w${i}${mood}`, mini: true });
    assert.deepEqual(checkMascot(full, mini), [], `volume ${spec.style}/${spec.ears}/${mood}`);
  }
});

test("forma «volume»: nessun id doppio nello stesso disegno (un ritaglio doppio taglia via le cosce)", () => {
  for (const [i, spec] of SPECS.entries()) for (const mini of [false, true]) {
    const svg = buildMascot({ ...spec, forma: "volume", colors: COL }, { uid: `d${i}`, mini });
    const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(ids.filter((x, j) => ids.indexOf(x) !== j), [], `${spec.ears} mini=${mini}`);
    for (const m of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(m[1]), `riferimento a #${m[1]} senza definizione`);
  }
});

test("forma «volume»: una sagoma sola e luce cel moderna", () => {
  const cel = buildMascot({ ...SPECS[3], forma: "volume", colors: COL }, { uid: "c" });
  const soft = buildMascot({ ...SPECS[0], forma: "volume", colors: COL }, { uid: "s" });
  assert.doesNotMatch(cel, /c-vs/, "cel: bordi netti, niente sfocature");
  assert.match(soft, /filter="url\(#s-vs\)"/, "soft: bordo luce/ombra appena sfumato");
  // corpo e cosce nello stesso ritaglio: una forma, non pezzi
  const cb = /<clipPath id="c-cb">([\s\S]*?)<\/clipPath>/.exec(cel)[1];
  assert.equal((cb.match(/<path/g) || []).length, 3, "corpo + 2 cosce nello stesso ritaglio");
  for (const zone of ["ch", "cb", "tl"]) assert.match(cel, new RegExp(`clip-path="url\\(#c-${zone}\\)"`), `manto ritagliato su ${zone}`);
  // ombra fredda: più scura del colore ma non nera, con la tinta spostata verso il blu
  const t = celTones("#ffad6b"), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), [r, g, b] = rgb(t.shade), [R, G, B] = rgb("#ffad6b");
  assert.ok(r < R && g < G, "ombra più scura");
  assert.ok(b / (r + g + b) > B / (R + G + B), "ombra più fredda (più blu in proporzione)");
  assert.ok(Math.max(r, g, b) > 60, "mai nera");
  // gruppi animati intatti e testa inclinata su un gruppo interno (le animazioni CSS di .m-head restano libere)
  assert.match(cel, /<g class="m-head" style="transform-origin:60px 80px"><g transform="rotate\(-4 60 80\)">/);
  for (const g of ["m-body", "m-feet", "m-paws", "m-ear l", "m-ear r", "m-tail"]) assert.ok(cel.includes(`class="${g}"`), g);
  assert.ok(VOL.head && VOL.body, "forme esportate");
});

test("senza forma: resta la classica, identica a prima (mascotte già fatte invariate)", async () => {
  const { createHash } = await import("node:crypto");
  const h = x => createHash("sha256").update(x).digest("hex").slice(0, 16);
  // impronte del disegno classico prima della forma «volume» (kit 0.29.0): se cambiano, le app già fatte cambiano aspetto
  const IMPRONTE = [["31dab5c24186939a", "50fc1136cb8deaa6"], ["1e4fe24e796aa8ff", "c650fe0894106b4a"], ["aaffdcec6b48202d", "1c6613e617d50cff"],
    ["174c826fa8b7e9a7", "710ae5d45a94271e"], ["ac104ddf5e47f940", "832404d3e58a22a6"], ["c7efafd4061171ed", "b4d5bd8962a06c88"]];
  const tutte = [...SPECS, { style: "cel", ears: "round", crown: "spikes", tail: "none" }];
  tutte.forEach((sp, i) => [false, true].forEach((mini, j) =>
    assert.equal(h(buildMascot({ ...sp, colors: COL }, { uid: "k" + i, mini })), IMPRONTE[i][j], `classica ${i} mini=${mini}`)));
  assert.equal(buildMascot({ ...SPECS[1], colors: COL }, { uid: "k" }), buildMascot({ ...SPECS[1], forma: "classica", colors: COL }, { uid: "k" }));
});

test("forma «volume»: uid con caratteri speciali, ombre di contatto fuori dal contorno", () => {
  for (const uid of ["a+b", "m(1", "x.y"]) {
    const svg = buildMascot({ ...SPECS[0], forma: "volume", colors: COL }, { uid });
    const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(ids.filter((x, j) => ids.indexOf(x) !== j), [], uid);
  }
  // la base di orecchie e coda prende l'ombra della forma davanti ingrandita (oltre il contorno), non spostata dentro
  const svg = buildMascot({ ...SPECS[1], forma: "volume", colors: COL }, { uid: "o" });
  assert.ok((svg.match(/scale\(1\.0[89]\)/g) || []).length >= 3, "ombre di contatto di orecchie, criniera e coda");
  // il contorno della sagoma si riconosce dal controllo (class prima dello spessore)
  assert.match(svg, /<g class="m-ol" stroke-width="4\.2"/);
  const full = buildMascot({ ...SPECS[1], forma: "volume", colors: COL }, { uid: "p" }), mini = buildMascot({ ...SPECS[1], forma: "volume", colors: COL }, { uid: "q", mini: true });
  assert.deepEqual(checkMascot(full, mini), []);
  const sottile = mini.replace(/stroke-width="[\d.]+"/g, 'stroke-width="0.2"').replace(/<g class="m-ol" stroke-width="0\.2"/, '<g stroke-width="0.2" class="m-ol"');
  assert.ok(checkMascot(full, sottile).some(b => /troppo sottili/.test(b)), "il controllo misura il contorno anche con gli attributi in altro ordine");
});

