// Regole comuni (R00–R21) a pezzi: solo quelle chieste, con la riga di CONVENZIONI e il metodo. Costa pochi token
// a chi chiede «cosa dice R08?» invece di leggere tutta la skill regole-app più CONVENZIONI.
//   node tools/regole.mjs [R08 R14 …]     senza codici: tutto (regole-app + CONVENZIONI)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");

/** Normalizza «8», «r8», «R08» → «R08». */
export const codice = c => { const m = String(c).trim().match(/^r?(\d{1,2})$/i); return m ? `R${m[1].padStart(2, "0")}` : null; };

/** Testo delle regole chieste: metodo, righe della skill e righe di CONVENZIONI. Senza codici: tutto. */
export function regole(codici = []) {
  const skill = read(".claude/skills/regole-app/SKILL.md"), conv = read("docs/CONVENZIONI.md");
  const voluti = [...new Set(codici.map(codice).filter(Boolean))], scartati = codici.filter(c => !codice(c));
  if (!codici.length) return skill + "\n\n" + conv;
  if (!voluti.length) return `Codici non validi: ${scartati.join(", ")}. Usa R00–R21 (es. R08), oppure nessun codice per tutte le regole.`;
  const metodo = skill.match(/## Metodo[\s\S]*?(?=\n## )/)?.[0] ?? "";
  const riga = (testo, re) => testo.split("\n").filter(l => re.test(l));
  // La regola e i suoi sotto-punti rientrati («  - …») che la seguono.
  const blocco = (testo, re) => { const out = []; let on = false; for (const l of testo.split("\n")) { if (re.test(l)) { on = true; out.push(l); } else if (on && /^\s+\S/.test(l)) out.push(l); else on = false; } return out; };
  const parti = voluti.map(r => {
    const s = blocco(skill, new RegExp(`^- \\*\\*${r}\\b`)), c = riga(conv, new RegExp(`^\\| ${r}\\b`));
    return s.length ? [...s, ...c.map(l => `  Dove: ${l}`)].join("\n") : `- ${r}: regola inesistente (R00–R21)`;
  });
  return [metodo.trim(), "", "## Regole chieste", ...parti, ...(scartati.length ? [`(codici non validi ignorati: ${scartati.join(", ")})`] : []), "", "Tutte le regole: strumento «regole» senza codici, oppure .claude/skills/regole-app/SKILL.md."].join("\n");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.stdout.write(regole(process.argv.slice(2)) + "\n");
