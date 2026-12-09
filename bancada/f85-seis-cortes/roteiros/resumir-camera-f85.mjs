import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const [pasta] = process.argv.slice(2);
for (const etapa of ["camera-bruta", "camera-congelada", "camera-gancho-antigo"]) {
  const base = join(pasta, etapa + "-rtx-w0-2.jsonl");
  const arquivo = existsSync(base) ? base : base + ".gz";
  if (!existsSync(arquivo)) continue;
  const dados = readFileSync(arquivo);
  const linhas = (arquivo.endsWith(".gz") ? gunzipSync(dados) : dados).toString().trim().split("\n").filter(Boolean).map(JSON.parse);
  for (const t of linhas.filter(t => ["tomada", "revalidacao", "erro"].includes(t.tipo))) {
    const { caso, quadros, camerasPintadas, camerasOriginais, erro } = t;
    const camerasDistintas = camerasOriginais?.flatMap((cam, i) =>
      JSON.stringify(cam) === JSON.stringify(camerasPintadas[i]) ? [] : [i]);
    console.log(JSON.stringify({ etapa, caso: caso.nome, quadros, erro,
      rgba: t.rgba ?? t.candidata?.rgba, camerasDistintas,
      primeiraDiferenca: camerasDistintas?.length ? {
        quadro: camerasDistintas[0],
        v29: camerasOriginais[camerasDistintas[0]],
        otimizada: camerasPintadas[camerasDistintas[0]],
      } : undefined }));
  }
}
