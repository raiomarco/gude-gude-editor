// Prova de física que não se repete: se nenhum arquivo dela mudou desde a última vez que deu IGUAL, responde na hora.
// uso: node bancada/conferir-cache.mjs <repo> <ref.json> [...ref.json] [--refazer]     (o mesmo que `conferir.mjs comparar`, uma referência por vez)
//      node bancada/conferir-cache.mjs --autoteste <repo>                               (a lista de arquivos bate com o que o Node carrega?)
// A chave junta o conteúdo do que a prova lê (módulos do repo, roteiros e pistas da bancada, a referência) e a versão do Node, o sistema e o processador.
// Só guarda resultado IGUAL. Com variável de ambiente que mude a prova, roda sempre e não guarda.
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
const AQUI = import.meta.dirname, PASTA = process.env.GUDE_CACHE || path.join(homedir(), ".cache/gude-fisica");
const args = process.argv.slice(2), refazer = args.includes("--refazer"), autoteste = args.includes("--autoteste");
const [repoArg, ...refs] = args.filter((a) => !a.startsWith("--"));
if (!repoArg || (!refs.length && !autoteste)) { console.error("uso: conferir-cache.mjs <repo> <ref.json> [...] [--refazer]"); process.exit(2); }
const repo = realpathSync(repoArg), conferir = path.join(AQUI, "conferir.mjs");

// os arquivos que a prova carrega, seguindo os imports; o conferir.mjs puxa os do repo com imp("arquivo.js")
export function arquivos() {
  const vistos = new Set(), fila = [conferir];
  while (fila.length) {
    const f = realpathSync(fila.pop());
    if (vistos.has(f)) continue;
    vistos.add(f);
    const t = readFileSync(f, "utf8");
    for (const m of t.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["'](\.[^"']+)["']/g)) { const g = path.resolve(path.dirname(f), m[1]); if (existsSync(g)) fila.push(g); }
    if (f === realpathSync(conferir)) for (const m of t.matchAll(/\bimp\("([^"]+)"\)/g)) fila.push(path.join(repo, m[1]));
  }
  return [...vistos].sort();
}
const pistas = () => readdirSync(AQUI, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name.startsWith("pistas-"))
  .flatMap((d) => readdirSync(path.join(AQUI, d.name), { recursive: true }).filter((f) => f.endsWith(".json")).map((f) => path.join(AQUI, d.name, f))).sort();

if (autoteste) {   // (o Node diz o que carregou de verdade; o que a lista não tiver é defeito)
  const gancho = `import{registerHooks}from"node:module";import{appendFileSync}from"node:fs";registerHooks({load(u,c,n){if(u.startsWith("file:"))appendFileSync(process.env.LISTA,u+"\\n");return n(u,c)}});`;
  const lista = path.join(PASTA, `lista-${process.pid}.txt`); mkdirSync(PASTA, { recursive: true }); writeFileSync(lista, "");
  const curta = path.join(PASTA, `curta-${process.pid}.json`);
  const r = spawnSync(process.execPath, ["--import", "data:text/javascript," + encodeURIComponent(gancho), conferir, "gravar", repo, curta, "cima1", "10", "1"], { env: { ...process.env, LISTA: lista }, encoding: "utf8" });
  const real = [...new Set(readFileSync(lista, "utf8").trim().split("\n").map((u) => realpathSync(new URL(u))))], nossa = new Set(arquivos()), faltam = real.filter((f) => !nossa.has(f));
  console.log(`${r.status === 0 && real.length > 5 && !faltam.length ? "OK" : "FALHOU"}: o Node carregou ${real.length}, a lista tem ${nossa.size}, faltam ${faltam.length}`, faltam.join(" "), r.status ? r.stderr.slice(-400) : "");
  process.exit(r.status === 0 && real.length > 5 && !faltam.length ? 0 : 1);
}

const partes = arquivos(), textos = partes.map((f) => readFileSync(f));
// (o package.json mais perto decide se o Node lê um .js como módulo)
const pacotes = [...new Set(partes.map((f) => { let d = path.dirname(f); while (!existsSync(path.join(d, "package.json")) && d !== path.dirname(d)) d = path.dirname(d); return path.join(d, "package.json"); }))].filter((f) => existsSync(f)).sort();
const mudaAProva = [...new Set(textos.flatMap((t) => [...t.toString().matchAll(/process\.env\.(\w+)/g)].map((m) => m[1])))].concat("NODE_OPTIONS").filter((v) => process.env[v]);
const nome = (f) => (f.startsWith(repo + path.sep) && !f.startsWith(realpathSync(AQUI) + path.sep) ? "repo/" + path.relative(repo, f) : "bancada/" + path.relative(realpathSync(AQUI), f));
const somar = (h, n, conteudo) => h.update(`${n}\0${conteudo.length}\0`).update(conteudo);
function chaveDe(r) {   // (lê tudo do disco a cada vez)
  const h = createHash("sha256");
  for (const f of arquivos()) somar(h, nome(f), readFileSync(f));
  for (const f of pacotes) somar(h, "pacote de " + nome(f), readFileSync(f));
  for (const f of pistas()) somar(h, nome(f), readFileSync(f));
  h.update([process.version, process.platform, process.arch].join());
  return somar(h, "referência", readFileSync(r)).digest("hex");
}
let falhou = false;
for (const r of refs) {
  const chave = chaveDe(r), guardado = path.join(PASTA, chave + ".json"), n = path.basename(r);
  if (!refazer && !mudaAProva.length && existsSync(guardado)) {
    const g = JSON.parse(readFileSync(guardado, "utf8"));
    console.log(`IGUAL (já provado em ${g.quando}, ${g.casos} casos, ${g.segundos} s) ${n} ${chave.slice(0, 12)}`);
    continue;
  }
  const t0 = Date.now(), p = spawnSync(process.execPath, [conferir, "comparar", repo, r], { encoding: "utf8", maxBuffer: 1 << 28 });
  process.stdout.write(p.stdout); process.stderr.write(p.stderr);
  const casos = (p.stdout.match(/^IGUAL/gm) || []).length;
  if (p.status !== 0 || !casos) { falhou = true; console.log(`NÃO PASSOU ${n}`); continue; }
  if (mudaAProva.length) { console.log(`IGUAL ${n}, não guardado: ${mudaAProva.join(", ")}`); continue; }
  if (chaveDe(r) !== chave) { console.log(`IGUAL ${n}, não guardado: algum arquivo mudou durante a prova`); continue; }
  mkdirSync(PASTA, { recursive: true });
  const tmp = `${guardado}.${process.pid}`;
  writeFileSync(tmp, JSON.stringify({ quando: new Date().toISOString(), ref: n, casos, segundos: Math.round((Date.now() - t0) / 1000), node: process.version }));
  renameSync(tmp, guardado);
}
process.exit(falhou ? 1 : 0);
