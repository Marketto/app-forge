// R20, regola sulle firme dei commit (scelta alla creazione: tools/commit-policy.json; senza file nessun controllo).
//   { "autore": "noreply" | "libero", "firme": "nessuna" | "assisted-by" | "co-autore" }
//   noreply     → l'email dell'autore deve essere <utente>@users.noreply.github.com
//   nessuna     → vietate le righe Co-Authored-By e Assisted-by
//   assisted-by → ammessa solo Assisted-by (progetti che lo chiedono, es. GPL); vietata Co-Authored-By
//   co-autore   → nessun vincolo sulle righe di firma
// Uso: node tools/commit-policy.mjs --message <file>   (hook git commit-msg; l'autore lo legge da git)
import fs from "node:fs";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const NOREPLY = /@users\.noreply\.github\.com$/i;

/** Problemi di un commit rispetto alla regola: [] se va bene. */
export function checkCommit({ email = "", message = "" }, policy) {
  if (!policy) return [];
  const out = [];
  if (policy.autore === "noreply" && !NOREPLY.test(email.trim())) out.push(`Autore ${email || "(nessuna email)"} non ammesso: usa l'indirizzo …@users.noreply.github.com (git config user.email).`);
  const co = /^co-authored-by\s*:/im.test(message), ab = /^assisted-by\s*:/im.test(message);
  if (policy.firme === "nessuna" && (co || ab)) out.push("Righe Co-Authored-By / Assisted-by non ammesse in questo repo: toglile dal messaggio.");
  if (policy.firme === "assisted-by" && co) out.push("Riga Co-Authored-By non ammessa: qui si usa solo Assisted-by.");
  return out;
}

export function readPolicy(dir = process.cwd()) {
  try { return JSON.parse(fs.readFileSync(`${dir}/tools/commit-policy.json`, "utf8")); } catch { return null; }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const i = process.argv.indexOf("--message");
  const message = i > 0 ? fs.readFileSync(process.argv[i + 1], "utf8") : "";
  let email = process.env.GIT_AUTHOR_EMAIL || "";
  if (!email) try { email = execSync("git config user.email", { encoding: "utf8" }).trim(); } catch {}
  const bad = checkCommit({ email, message }, readPolicy());
  for (const b of bad) console.error(b);
  process.exit(bad.length ? 1 : 0);
}
