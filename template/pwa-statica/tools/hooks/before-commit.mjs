// Hook di Claude Code (PreToolUse su Bash): prima di git commit o git push controlla dati sensibili
// e la regola sulle firme dei commit (tools/commit-policy.json, se c'è). Se qualcosa non va, il comando non parte.
import { execSync } from "node:child_process";
import { checkCommit, readPolicy } from "../commit-policy.mjs";
let input = "";
process.stdin.on("data", d => (input += d));
process.stdin.on("end", () => {
  let cmd = "";
  try { cmd = JSON.parse(input).tool_input?.command || ""; } catch {}
  const calls = [...cmd.matchAll(/\bgit\b([^;&|\n]*)/g)].map(m => m[1]);
  const commit = calls.some(c => /(^|\s)commit(\s|$)/.test(c)), push = calls.some(c => /(^|\s)push(\s|$)/.test(c));
  if (!commit && !push) process.exit(0);
  const fail = m => { process.stderr.write(m + "\n"); process.exit(2); };
  if (commit) {
    let email = /user\.email=("[^"]*"|'[^']*'|\S+)/.exec(cmd)?.[1]?.replace(/^["']|["']$/g, "") || "";
    if (!email) try { email = execSync("git config user.email", { encoding: "utf8" }).trim(); } catch {}
    const bad = checkCommit({ email, message: cmd.replace(/\\n/g, "\n") }, readPolicy());
    if (bad.length) fail(bad.join("\n"));
  }
  try { execSync(`node tools/privacy-check.mjs${commit ? " --staged" : ""}`, { stdio: "pipe" }); }
  catch (e) { fail(String(e.stdout || e.message)); }
  process.exit(0);
});
