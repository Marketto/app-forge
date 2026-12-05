// Hook di Claude Code (PreToolUse su Bash): prima di git commit o git push controlla i dati sensibili
// e la regola sulle firme dei commit (tools/commit-policy.json, se c'è), nel repo su cui agisce il comando.
// Se qualcosa non va, il comando non parte (exit 2). La garanzia piena resta l'hook git (.githooks/, npm install).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { checkCommit, readPolicy } from "../commit-policy.mjs";

/** Divide una riga di shell in parole (virgolette semplici e doppie, \n nelle stringhe ANSI-C non serve). */
export function words(cmd) {
  const out = []; let cur = "", q = null, has = false;
  for (let i = 0; i < cmd.length; i++) {
    const c = cmd[i];
    if (q) { if (c === q) q = null; else if (c === "\\" && q === '"' && i + 1 < cmd.length) cur += cmd[++i]; else cur += c; continue; }
    if (c === "'" || c === '"') { q = c; has = true; continue; }
    if (/\s/.test(c)) { if (cur || has) out.push(cur); cur = ""; has = false; continue; }
    if (";&|".includes(c)) { if (cur || has) out.push(cur); cur = ""; has = false; out.push(c); continue; }
    cur += c;
  }
  if (cur || has) out.push(cur);
  return out;
}

/** Le chiamate a git del comando: { cwd, sub, args } con il sottocomando vero (non una parola qualsiasi). */
export function gitCalls(cmd, base = process.cwd()) {
  const w = words(cmd), calls = [];
  let cwd = base;
  for (let i = 0; i < w.length; i++) {
    if (w[i] === "cd" && w[i + 1]) { cwd = path.resolve(cwd, w[i + 1]); i++; continue; }
    if (w[i] !== "git") continue;
    let j = i + 1, dir = cwd;
    const conf = [];
    while (j < w.length && w[j].startsWith("-")) {
      if (w[j] === "-C") { dir = path.resolve(dir, w[++j] || "."); }
      else if (w[j] === "-c") conf.push(w[++j] || "");
      j++;
    }
    const sub = w[j] || "", args = [];
    for (j++; j < w.length && !";&|".includes(w[j]); j++) args.push(w[j]);
    calls.push({ cwd: dir, sub, args, conf });
    i = j;
  }
  return calls;
}

/** Messaggio di un git commit (-m ripetuti, -F file) e autore indicato con --author. */
export function commitInfo({ cwd, args }) {
  const msg = []; let author = "";
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "-m" || a === "--message") msg.push(args[++i] || "");
    else if (a.startsWith("--message=")) msg.push(a.slice(10));
    else if (/^-[a-z]*m$/.test(a) && a !== "-m") msg.push(args[++i] || ""); // -am "…"
    else if (a === "-F" || a === "--file") { try { msg.push(fs.readFileSync(path.resolve(cwd, args[++i] || ""), "utf8")); } catch {} }
    else if (a === "--author") author = args[++i] || "";
    else if (a.startsWith("--author=")) author = a.slice(9);
  }
  return { message: msg.join("\n\n"), author: /<([^>]*)>/.exec(author)?.[1] || author };
}

const run = (args, cwd) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
const ident = (v, cwd, conf) => { try { return /<([^>]*)>/.exec(run([...conf.flatMap(c => ["-c", c]), "var", v], cwd))?.[1] || ""; } catch { return ""; } };

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  let input = "";
  process.stdin.on("data", d => (input += d));
  process.stdin.on("end", () => {
    let cmd = "", base = process.cwd();
    try { const j = JSON.parse(input); cmd = j.tool_input?.command || ""; base = j.cwd || base; } catch {}
    const calls = gitCalls(cmd, base).filter(c => c.sub === "commit" || c.sub === "push");
    if (!calls.length) process.exit(0);
    const fail = m => { process.stderr.write(m.trim() + "\n"); process.exit(2); };
    // Se nello stesso comando si aggiunge qualcosa (git add …, commit -a), l'indice non è ancora pronto: controllo completo.
    const adds = gitCalls(cmd, base).some(c => c.sub === "add") || calls.some(c => c.sub === "commit" && c.args.some(a => /^-[a-z]*a[a-z]*$/.test(a) || a === "--all"));
    for (const c of calls) {
      let root;
      try { root = run(["rev-parse", "--show-toplevel"], c.cwd); } catch { continue; } // non è un repo git: lo dirà git
      const policy = readPolicy(root);
      if (c.sub === "commit" && policy) {
        const { message, author } = commitInfo(c);
        const bad = checkCommit({ email: author || ident("GIT_AUTHOR_IDENT", root, c.conf), committer: ident("GIT_COMMITTER_IDENT", root, c.conf), message }, policy);
        if (bad.length) fail(bad.join("\n"));
      }
      const tool = path.join(root, "tools/privacy-check.mjs");
      if (!fs.existsSync(tool)) continue;
      try { execFileSync("node", [tool, ...(c.sub === "commit" && !adds ? ["--staged"] : [])], { cwd: root, stdio: "pipe" }); }
      catch (e) { fail(`${String(e.stdout || "")}${String(e.stderr || "")}` || e.message); }
    }
    process.exit(0);
  });
}
