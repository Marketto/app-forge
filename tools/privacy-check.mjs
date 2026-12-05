// Blocca commit e pubblicazione se nei file finiscono dati sensibili (R20). Identico in app-forge e nel modello.
// Repo pubblico: l'unica identità ammessa è l'utente GitHub con indirizzo noreply.
//   node tools/privacy-check.mjs                 file tracciati e nuovi (npm test, CI)
//   node tools/privacy-check.mjs --staged        solo ciò che sta per essere committato (hook git pre-commit)
//   node tools/privacy-check.mjs --aggiungi "Mario Rossi"   termine da non pubblicare (salvato come impronta)
// Termini protetti: .privacy/termini.sha256, una impronta SHA-256 per riga del termine normalizzato
// (minuscolo, spazi singoli): la lista non rivela nulla. Si cercano come parole intere, da 1 a 5 parole.
import fs from "node:fs";
import crypto from "node:crypto";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const MAX_BYTES = 2 * 1024 * 1024;
export const RULES = [
  [/sk-ant-[A-Za-z0-9_-]{20,}/, "chiave API Anthropic"],
  [/\bsk-[A-Za-z0-9]{32,}\b/, "chiave API"],
  [/\b(ghp|gho|ghs|github_pat)_[A-Za-z0-9_]{20,}/, "token GitHub"],
  [/AIza[0-9A-Za-z_-]{30,}/, "chiave Google"],
  [/\bAKIA[0-9A-Z]{16}\b/, "chiave AWS"],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "chiave privata"],
  [/\bIT\d{2}[A-Z]\d{10}[0-9A-Z]{12}\b/, "IBAN"],
  [/\b[A-Z]{6}\d{2}[A-EHLMPR-T]\d{2}[A-Z]\d{3}[A-Z]\b/, "codice fiscale"],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/, "email"],
  [/"(access|refresh)_token"\s*:\s*"[^"]{20,}/, "token"],
];
const ALLOW_EMAIL = /@users\.noreply\.github\.com$|^noreply@anthropic\.com$|@example\.(com|org)$/i;
const BINARY = /\.(png|jpe?g|webp|gif|ico|woff2?|ttf|otf|pdf|mp[34]|m4a|ogg|wav|zip)$/i;
const SKIP = f => f.startsWith("vendor/") || f.startsWith("node_modules/") || /package-lock\.json$/.test(f) || f.endsWith("privacy-check.mjs");

export const norm = s => s.toLowerCase().normalize("NFKC").replace(/\s+/g, " ").trim();
export const hash = s => crypto.createHash("sha256").update(norm(s)).digest("hex");

/** Problemi di un testo: [{ what, sample }]. `terms` = Set di impronte dei termini protetti. */
export function scanText(txt, terms = new Set()) {
  const out = [];
  for (const [re, what] of RULES) {
    const hits = (txt.match(new RegExp(re, "g")) || []).filter(x => !(what === "email" && ALLOW_EMAIL.test(x)));
    if (hits.length) out.push({ what, sample: hits[0].slice(0, 10) + "…" });
  }
  if (terms.size) {
    const words = norm(txt).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    found: for (let i = 0; i < words.length; i++)
      for (let n = 1; n <= 5 && i + n <= words.length; n++)
        if (terms.has(hash(words.slice(i, i + n).join(" ")))) { out.push({ what: "termine protetto", sample: `parola ${i + 1}` }); break found; }
  }
  return out;
}

const git = cmd => execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
function listFiles(staged) {
  try { return git(staged ? "git diff --cached --name-only --diff-filter=ACMR" : "git ls-files -co --exclude-standard").split("\n").filter(Boolean); }
  catch { return git("find . -type f -not -path './node_modules/*' -not -path './.git/*' -not -path './_site/*'").split("\n").filter(Boolean).map(f => f.replace(/^\.\//, "")); }
}
const readFile = (f, staged) => staged ? execSync(`git show ":${f.replace(/"/g, '\\"')}"`, { maxBuffer: 64 * MAX_BYTES }) : fs.readFileSync(f);

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2), TERMS = ".privacy/termini.sha256";
  const add = args.indexOf("--aggiungi");
  if (add >= 0) {
    fs.mkdirSync(".privacy", { recursive: true });
    fs.appendFileSync(TERMS, hash(args[add + 1] || "") + "\n");
    console.log("Termine aggiunto (solo l'impronta) in " + TERMS);
    process.exit(0);
  }
  const staged = args.includes("--staged");
  const terms = new Set(fs.existsSync(TERMS) ? fs.readFileSync(TERMS, "utf8").split(/\s+/).filter(Boolean) : []);
  let bad = 0;
  for (const f of listFiles(staged).filter(f => !SKIP(f))) {
    if (!staged && (!fs.existsSync(f) || fs.statSync(f).isDirectory())) continue;
    let buf;
    try { buf = readFile(f, staged); } catch { continue; }
    if (buf.length > MAX_BYTES) { bad++; console.log(`${f}: file troppo grande (${(buf.length / 1048576).toFixed(1)} MB, max 2)`); }
    if (/^\.env/.test(f.split("/").pop())) { bad++; console.log(`${f}: file .env da non pubblicare`); }
    if (BINARY.test(f)) continue;
    for (const p of scanText(buf.toString("utf8"), f === TERMS ? new Set() : terms)) { bad++; console.log(`${f}: ${p.what} → ${p.sample}`); }
  }
  console.log(bad ? "Dati sensibili trovati!" : "Privacy OK");
  process.exit(bad ? 1 : 0);
}
