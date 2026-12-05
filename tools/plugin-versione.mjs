// Versione del plugin: se skill, agenti, comandi, strumenti (tools/, anche MCP) o il modello cambiano, la «version» in .claude-plugin/plugin.json
// deve salire, altrimenti chi ha il plugin non riceve l'aggiornamento. L'impronta dei file è salvata con la versione.
//   node tools/plugin-versione.mjs                    controllo (in npm test): fallisce se i file sono cambiati
//   node tools/plugin-versione.mjs patch|minor|major  alza la versione (una volta per commit), salva l'impronta, valida il plugin
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PLUGIN = path.join(ROOT, ".claude-plugin/plugin.json"), STAMP = path.join(ROOT, ".claude-plugin/impronta.json");
// Tutto ciò che il plugin distribuisce: skill, agenti, comandi, strumenti (MCP e CLI) e il modello che nuova_app copia.
export const WATCH = [".claude/skills", ".claude/agents", ".claude/commands", "tools", "template/pwa-statica", "docs/CONVENZIONI.md", "docs/APP.md"];
const SKIP = /(^|\/)(node_modules|icons|docs\/proposte)(\/|$)|\.DS_Store$/; // generati o locali: non contano

const walk = p => SKIP.test(p) ? [] : fs.statSync(p).isDirectory() ? fs.readdirSync(p).sort().flatMap(f => walk(path.join(p, f))) : [p];

/** File osservati: quelli tracciati da git (niente file locali come .DS_Store); senza git, tutta la cartella. */
function files(root) {
  try {
    const out = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", ...WATCH], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    return out.split("\0").filter(f => f && !SKIP.test(f) && fs.existsSync(path.join(root, f))).sort();
  } catch { return WATCH.flatMap(w => fs.existsSync(path.join(root, w)) ? walk(path.join(root, w)) : []).map(f => path.relative(root, f).replaceAll("\\", "/")).sort(); }
}

/** Impronta sha256 dei file del plugin (percorso + contenuto con fine riga \n, in ordine). */
export function impronta(root = ROOT) {
  const h = crypto.createHash("sha256");
  for (const f of files(root)) h.update(f + "\0").update(fs.readFileSync(path.join(root, f), "utf8").replaceAll("\r\n", "\n")).update("\0");
  return h.digest("hex").slice(0, 16);
}

/** Nuova versione semver. */
export const sali = (v, parte) => { const [a, b, c] = v.split(".").map(Number); return parte === "major" ? `${a + 1}.0.0` : parte === "minor" ? `${a}.${b + 1}.0` : `${a}.${b}.${c + 1}`; };

/** null se va bene, altrimenti il problema. */
export function controlla({ version, saved, now }) {
  if (!saved) return "manca .claude-plugin/impronta.json: node tools/plugin-versione.mjs patch";
  if (saved.impronta === now) return saved.version === version ? null : "versione cambiata a mano: salva con node tools/plugin-versione.mjs (patch|minor|major) invece di modificarla";
  return saved.version === version
    ? `skill, agenti, comandi, strumenti o modello cambiati senza alzare la versione del plugin (${version}): node tools/plugin-versione.mjs patch|minor|major`
    : "impronta da aggiornare: node tools/plugin-versione.mjs patch|minor|major (non a mano)";
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const plugin = JSON.parse(fs.readFileSync(PLUGIN, "utf8")), parte = process.argv[2];
  if (["patch", "minor", "major"].includes(parte)) {
    const saved = fs.existsSync(STAMP) ? JSON.parse(fs.readFileSync(STAMP, "utf8")) : null;
    // Non la alza due volte nello stesso lavoro: se è già più alta di quella dell'ultimo commit, salva solo l'impronta.
    let head = null;
    try { head = JSON.parse(execFileSync("git", ["show", "HEAD:.claude-plugin/plugin.json"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })).version; } catch {}
    // La versione più alta tra quella attuale e quella chiesta partendo dall'ultimo commit (minor dopo un patch: sale).
    const want = sali(head || plugin.version, parte), gt = (a, b) => { const x = a.split(".").map(Number), y = b.split(".").map(Number); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };
    if (gt(want, plugin.version) > 0) plugin.version = want;
    fs.writeFileSync(PLUGIN, fs.readFileSync(PLUGIN, "utf8").replace(/"version":\s*"[^"]*"/, `"version": "${plugin.version}"`));
    fs.writeFileSync(STAMP, JSON.stringify({ version: plugin.version, impronta: impronta() }, null, 2) + "\n");
    console.log(`Plugin ${plugin.version}, impronta salvata`);
    try { console.log(execFileSync("claude", ["plugin", "validate", "."], { cwd: ROOT, encoding: "utf8" }).trim().split("\n").pop()); }
    catch (e) {
      if (e.code === "ENOENT") console.log("claude non installato: valida il plugin a mano (claude plugin validate .)");
      else { console.log(`Validazione fallita:\n${e.stdout || e.message}`); process.exitCode = 1; }
    }
  } else {
    const saved = fs.existsSync(STAMP) ? JSON.parse(fs.readFileSync(STAMP, "utf8")) : null;
    const bad = controlla({ version: plugin.version, saved, now: impronta() });
    console.log(bad ? `Plugin: ${bad}` : `Plugin OK (${plugin.version})`);
    process.exitCode = bad ? 1 : 0;
  }
}
