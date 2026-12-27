import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "dados");
const nomes = process.argv.slice(2);
const arquivos = nomes.length ? nomes : ["matriz.jsonl", "aa.jsonl", "isolar.jsonl"];

function ler(nome) {
  const arq = path.join(dir, nome);
  if (!existsSync(arq)) return [];
  return readFileSync(arq, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
}

function fmt(v, casas = 1) {
  return v == null || Number.isNaN(v) ? "-" : Number(v).toFixed(casas);
}

for (const nome of arquivos) {
  const linhas = ler(nome);
  if (!linhas.length) continue;
  console.log(`# ${nome} (${linhas.length} tomadas)`);
  if (nome.startsWith("isolar")) {
    console.log("pista n cpu fisica_ms/passo passos/s 2d_fps 2d_desenho_ms 3d_fps 3d_desenho_ms load1");
    for (const l of linhas) {
      console.log([
        l.pista, l.n, l.cpu,
        fmt(l.fisica_ms_por_passo, 2),
        fmt(l.fisica_passos_por_s, 1),
        fmt(l.desenho_2d?.fps, 1),
        fmt(l.desenho_2d?.desenho_ms_mediana, 1),
        fmt(l.desenho_3d?.fps, 1),
        fmt(l.desenho_3d?.desenho_ms_mediana, 1),
        fmt(l.load1_antes, 1),
      ].join(" "));
    }
    continue;
  }
  console.log("papel pista n modo cpu fps ritmo atraso fisica_ms desenho_ms passos/q load1");
  for (const l of linhas) {
    console.log([
      l.papel, l.pista, l.n, l.modo, l.cpu,
      fmt(l.fps, 1),
      fmt(l.ritmo, 3),
      fmt(l.atraso, 3),
      fmt(l.fisica_ms_mediana, 1),
      fmt(l.desenho_ms_mediana, 1),
      fmt(l.passos_por_quadro, 2),
      fmt(l.load1_antes, 1),
    ].join(" "));
  }
}
