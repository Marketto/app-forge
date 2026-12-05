// Skill proposte, passo 7: legge il prompt di risposta generato dalla pagina (tools/proposte.mjs) e scrive gli esiti
// nella spec («esito», «variante», «nota») senza che l'agente debba leggere la spec, che con le immagini pesa centinaia di KB.
//   node tools/proposte-esiti.mjs <spec.json> [risposta.txt | -]      (- o niente = risposta da stdin)
// Stampa solo il riassunto: cosa realizzare (SÌ), cosa riproporre (RIPROVA), cosa no.
import fs from "node:fs";
import { fileURLToPath } from "node:url";

/** Righe del prompt → [{ ids, esito, variante, nota, gruppo? }]. L'esito si legge solo alla fine della riga
 *  (un titolo può contenere «: SÌ»). Gruppo: «SÌ a [P2]» = P2 sì e le altre scartate. */
export function leggiRisposta(text) {
  const out = [];
  const lines = text.split(/\r?\n/);
  const VAR = "(?: — variante «.*» \\(([^)]+)\\))?";
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^\s*\d+\.\s*\[([^\]]+)\]\s*(.*?)\s*$/);
    if (!m) continue;
    const next = lines[i + 1]?.match(/^\s*(Migliorie|Prova invece):\s*(.*)$/);
    const nota = next ? next[2].trim() : "", corpo = m[2];
    let r;
    if ((r = corpo.match(new RegExp(`: SÌ a \\[([^\\]]+)\\] .*?${VAR} \\(le altre: no\\)$`)))) out.push({ gruppo: m[1], ids: [r[1]], esito: "si", variante: r[2] || null, nota });
    else if ((r = corpo.match(/: NESSUNA, (RIPROVA|SCARTA)$/))) out.push({ gruppo: m[1], ids: [], esito: r[1] === "RIPROVA" ? "riprova" : "scarta", variante: null, nota });
    else if ((r = corpo.match(new RegExp(`: (SÌ|RIPROVA|SCARTA|NON DECISA)${VAR}$`)))) {
      const esito = { "SÌ": "si", RIPROVA: "riprova", SCARTA: "scarta", "NON DECISA": null }[r[1]];
      out.push({ ids: [m[1]], esito, variante: r[2] || null, nota });
    }
  }
  // Note generali: tutto ciò che segue, anche su più righe.
  const generali = text.match(/^Note generali:\s*([\s\S]*)$/m)?.[1]?.trim() || "";
  return { righe: out, generali };
}

/** Applica gli esiti alla spec (la modifica) e restituisce il riassunto per l'agente. */
export function applicaEsiti(spec, text) {
  const { righe, generali } = leggiRisposta(text);
  if (!righe.length) throw new Error("Nessuna risposta riconosciuta: incolla il prompt generato dalla pagina delle proposte.");
  const byId = new Map(spec.proposte.map(p => [p.id, p])), fare = [], riprova = [], no = [];
  const set = (p, esito, variante, nota) => {
    if (esito) p.esito = esito; else delete p.esito;
    if (variante) p.variante = variante; else delete p.variante;
    if (nota) p.nota = nota; else delete p.nota;
    const label = `[${p.id}] ${p.titolo}${variante ? ` (variante ${variante})` : ""}${nota ? ` — ${nota}` : ""}`;
    (esito === "si" ? fare : esito === "riprova" ? riprova : no).push(label);
  };
  for (const r of righe) {
    if (r.gruppo !== undefined) { // alternative: la scelta è sì, le altre scartate; «NESSUNA» vale per tutte
      const membri = spec.proposte.filter(p => p.gruppo === r.gruppo);
      if (!membri.length) throw new Error(`Gruppo ${r.gruppo} non trovato nella spec`);
      for (const p of membri) {
        if (!r.ids.length) set(p, r.esito, null, r.nota);
        else if (r.ids.includes(p.id)) set(p, "si", r.variante, r.nota);
        else set(p, "scarta", null, "");
      }
      continue;
    }
    const p = byId.get(r.ids[0]);
    // «[g] …: NON DECISA» per un gruppo: nessun esito a tutti i suoi membri.
    if (!p && r.esito === null && spec.proposte.some(q => q.gruppo === r.ids[0])) { for (const q of spec.proposte.filter(q => q.gruppo === r.ids[0])) set(q, null, null, ""); continue; }
    if (!p) throw new Error(`Proposta ${r.ids[0]} non trovata nella spec`);
    set(p, r.esito, r.esito === "si" ? r.variante : null, r.nota);
  }
  if (generali) spec.noteGenerali = generali;
  return [
    `Esiti scritti in «${spec.id || spec.titolo || "spec"}».`,
    fare.length ? `Da realizzare (SÌ):\n- ${fare.join("\n- ")}` : "Da realizzare: niente.",
    riprova.length ? `Da riproporre in una pagina -v2 (RIPROVA):\n- ${riprova.join("\n- ")}` : "",
    no.length ? `Non fare: ${no.length} (scartate o non decise).` : "",
    generali ? `Note generali: ${generali}` : "",
  ].filter(Boolean).join("\n");
}

/** Legge la spec, scrive gli esiti conservando il rientro, restituisce il riassunto. Usata da CLI e MCP. */
export function scriviEsiti(file, text) {
  const raw = fs.readFileSync(file, "utf8"), indent = raw.match(/^\{\n( +)"/)?.[1].length || 2, spec = JSON.parse(raw);
  const msg = applicaEsiti(spec, text);
  fs.writeFileSync(file, JSON.stringify(spec, null, indent) + "\n");
  return msg;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [file, risposta] = process.argv.slice(2);
  if (!file) { console.error("Uso: node tools/proposte-esiti.mjs <spec.json> [risposta.txt | -]"); process.exit(1); }
  try { console.log(scriviEsiti(file, fs.readFileSync(!risposta || risposta === "-" ? 0 : risposta, "utf8"))); }
  catch (e) { console.error(e.message); process.exit(1); }
}
