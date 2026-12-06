// Licenze proposte da nuova-app (skill nuova-app, domanda «Licenza») e quella di app-forge.
//   mit           MIT: chiunque può usare l'app, anche a scopo commerciale (il LICENSE del modello)
//   polyform-nc   PolyForm Noncommercial 1.0.0: gratis per uso non commerciale ed enti non profit;
//                 per l'uso commerciale si contatta l'autore (riga «Required Notice» in cima)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "licenze");
export const LICENZE = { mit: "MIT", "polyform-nc": "PolyForm-Noncommercial-1.0.0" };

/** Avviso obbligatorio della PolyForm: chi riceve una copia deve riceverlo insieme alla licenza. */
export function avviso({ anno, autore, progetto, contatto }) {
  return [
    `Required Notice: Copyright (c) ${anno} ${autore} (https://github.com/${autore})`,
    `Required Notice: ${progetto} is free for noncommercial use under the PolyForm Noncommercial License 1.0.0 below.`,
    `Required Notice: Any commercial use needs a separate license from the author: ${contatto}`,
    `Required Notice: Gratis per uso non commerciale; per ogni uso commerciale serve una licenza dall'autore: ${contatto}`,
  ].join("\n");
}

/** Testo completo del file LICENSE con la PolyForm Noncommercial e l'avviso. */
export function polyformNC(opts) {
  return `${avviso(opts)}\n\n${fs.readFileSync(path.join(DIR, "PolyForm-Noncommercial-1.0.0.md"), "utf8")}`;
}
