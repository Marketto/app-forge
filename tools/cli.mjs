#!/usr/bin/env node
// Riga di comando di app-forge. Senza clonare:  npx github:Marketto/app-forge <comando>
//   nuova-app --id … --nome … --mascotte … --animale … --colore …   crea un'app in ./<id> (o --dest)
//   app                                                              elenco delle app del catalogo
//   mascotte                                                         animali già usati
//   mascotte criteri | profilo|controlla --app . | foglio --app . --out f.png   verifica di mascotte e icone (skill verifica-mascotte)
//   finestre --app . | rapporto --app a --app b --out f.html       alert/confirm/prompt da sostituire (R22)
//   barra [cartella]                                               niente sotto la barra in basso (R07/R11)
//   agentica misura|controlla --app .                                token e qualità della soluzione agentica (skill agentica)
//   regole [R08 R14 …]                                               regole comuni R00–R22 (solo quelle indicate)
//   controlla [cartella]                                             cosa manca a un'app esistente
//   proposte <spec.json> [-o out.html] [--app .]                     pagina delle proposte da scegliere (prima/dopo)
//   esiti <spec.json> [risposta.txt]                                 scrive nella spec gli esiti del prompt di risposta
//   annunci proponi --app . | applica --app . --spec … --client ca-pub-…   pubblicità AdSense con i punti scelti
//   legale profilo|controlla --app . [--bambini] [--commerciale]   privacy, condizioni e norme dei paesi (skill legale)
//   segna <immagine> [-o pagina.html]  pagina per indicare un punto disegnando sull'immagine
//   docs [cartella]           percorsi sbagliati nei documenti per gli agenti
//   icona-cloud --app <cartella> --simbolo … --varianti | --scatola … --sfondo …   icona per registrare l'app presso un servizio cloud
//   attiva-plugin [cartella]                                         attiva il plugin in un repo esistente
//   revisione                                                        revisione in 2 giri con Claude Code (modello opus)
//   mcp                                                              avvia il server MCP (stdio)
//   catalogo | schermate                                             solo dentro il repo app-forge
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { profilo } from "./profilo.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [cmd, ...rest] = process.argv.slice(2);
const node = (file, args) => process.exit(spawnSync(process.execPath, [path.join(ROOT, file), ...args], { stdio: "inherit" }).status ?? 1);
const catalog = () => profilo(); // profilo del proprietario: vuoto se non c'è

switch (cmd) {
  case "nuova-app": node("tools/nuova-app.mjs", rest); break;
  case "catalogo": node("tools/build-catalog.mjs", rest); break;
  case "schermate": node("tools/screenshots.mjs", rest); break;
  case "mcp": await import("./mcp-server.mjs"); break;
  case "revisione": {
    // Carica il plugin direttamente da questa copia di app-forge: niente da installare nel progetto.
    const r = spawnSync("claude", ["--model", "opus", "--plugin-dir", ROOT, "/app-forge:revisione", ...rest], { stdio: "inherit" });
    if (r.error) { console.error("Serve Claude Code: https://claude.com/claude-code (poi rilancia questo comando)."); process.exit(1); }
    process.exit(r.status ?? 0);
  }
  case "proposte": node("tools/proposte.mjs", rest); break;
  case "esiti": node("tools/proposte-esiti.mjs", rest); break;
  case "annunci": node("tools/annunci.mjs", rest); break;
  case "legale": node("tools/legale.mjs", rest); break;
  case "agentica": node("tools/agentica.mjs", rest); break;
  case "finestre": node("tools/finestre.mjs", rest); break;
  case "barra": node("tools/barra-basso.mjs", rest); break;
  case "icona-cloud": node("tools/icona-cloud.mjs", rest); break;
  case "segna": node("tools/segna.mjs", rest); break;
  case "docs": node("tools/docs-check.mjs", rest.length ? rest : [process.cwd()]); break;
  case "controlla": node("tools/controlla-app.mjs", rest.length ? rest : [process.cwd()]); break;
  case "attiva-plugin": node("tools/attiva-plugin.mjs", rest.length ? rest : [process.cwd()]); break;
  case "app":
    for (const a of catalog().apps) console.log(`${a.nome.padEnd(18)} ${a.url}`);
    break;
  case "mascotte":
    if (rest.length) node("tools/mascotte.mjs", rest);
    for (const a of catalog().apps) console.log(`${a.mascotte.animale.padEnd(20)} ${a.mascotte.nome} (${a.nome})`);
    break;
  case "regole":
    node("tools/regole.mjs", rest); // regole [R08 R14 …]: solo quelle
    break;
  default:
    console.log(`app-forge — comandi: nuova-app, controlla, proposte, esiti, annunci, legale, agentica, finestre, barra, icona-cloud, segna, docs, revisione, attiva-plugin, app, mascotte, regole, mcp, catalogo, schermate
Esempio: npx github:Marketto/app-forge nuova-app --id volpe-note --nome "Volpe Note" --mascotte Kitsu --animale volpe --colore "#ffd6a5"`);
    process.exit(cmd ? 1 : 0);
}
