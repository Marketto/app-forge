// Profilo del proprietario (facoltativo): autore, elenco delle sue app, catalogo e funzioni da riusare.
// Gli strumenti di app-forge funzionano anche senza: ciò che dipende da un proprietario sta solo qui.
//   profilo/apps.json   autore, titolo del catalogo, app (id, nome, repo, url, mascotte, stato…)
//   profilo/APP.md      da dove copiare le funzioni già fatte (skill porta-funzione)
//   profilo/site/       pagina del catalogo (stile, mascotte del catalogo, icone e schermate delle app)
// Un altro profilo: variabile d'ambiente APP_FORGE_PROFILO=<cartella>.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const PROFILO = path.resolve(process.env.APP_FORGE_PROFILO || path.join(ROOT, "profilo"));
export const fileProfilo = (...parti) => path.join(PROFILO, ...parti);
export const haProfilo = () => fs.existsSync(fileProfilo("apps.json"));

/** { autore, titolo, sottotitolo, apps: [] }: vuoto se il profilo non c'è. */
export function profilo() {
  try { const p = JSON.parse(fs.readFileSync(fileProfilo("apps.json"), "utf8")); return { ...p, apps: p.apps || [] }; }
  catch { return { apps: [] }; }
}
export const appProfilo = () => profilo().apps;
