import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const [origem, modo] = process.argv.slice(2);
const ler = nome => readFileSync(join(origem, nome), "utf8").trim().split("\n");
const etapas = new Map(ler("etapas.tsv").map(l => l.split("\t").slice(1)));
const nomes = {
  "desenho-cache": { r5: 436, "seis-cortes": 188, casos: 16 },
  "diagnostico-testar": { r5: 392, "seis-cortes": 188, casos: 15 },
  "worker-testar-a4": { r5: 428, "seis-cortes": 282, casos: 18 },
};
const total = { r5: { perfis: 0, quadros: 0 }, "seis-cortes": { perfis: 0, quadros: 0 } };
const pendentes = [];
for (const grupo of Object.keys(total)) for (const perfil of ["rtx", "software"]) for (const dpr of [1, 2]) {
  for (const custo of [2, 9]) for (const worker of [0, 1]) {
    const etapa = `${grupo}-${perfil}-dpr${dpr}-${custo}ms-w${worker}`;
    const nome = etapa + ".log";
    const medido = etapas.get(etapa) === "0" && existsSync(join(origem, nome));
    if (!medido) { pendentes.push(etapa); continue; }
    const log = ler(nome).map(JSON.parse);
    const ambiente = log.find(r => ["ambiente", "perfil"].includes(r.tipo));
    assert.match(ambiente.renderer, perfil === "rtx" ? /ANGLE \(NVIDIA, Vulkan/ : /SwiftShader/);
    assert.equal(ambiente.canvas, perfil === "rtx" ? "enabled" : "disabled_software");
    if (grupo === "r5" && perfil === "rtx" && ambiente.intervaloRTX !== 200) { pendentes.push(etapa); continue; }
    const provas = log.filter(r => r.tipo === "prova");
    assert(!log.some(r => r.tipo === "erro"), etapa);
    for (const v of provas) {
      assert.deepEqual(v.rgba, [], etapa);
      assert.deepEqual(v.estados, [], etapa);
    }
    for (const [n, esperado] of Object.entries(nomes)) {
      const casos = provas.filter(v => v.nome === n);
      const quantidade = grupo === "r5" ? esperado.casos : n === "worker-testar-a4" ? 3 : 2;
      assert.equal(casos.length, quantidade, etapa + " " + n);
      assert.equal(casos.reduce((s, v) => s + v.quadros, 0), esperado[grupo], etapa + " " + n);
      if (grupo === "r5") {
        for (const caso of casos.filter(c => c.caso.startsWith("f52/"))) {
          assert.equal(caso.intervaloReal ?? 0, perfil === "rtx" ? 200 : 0);
        }
      }
    }
    if (grupo === "seis-cortes") {
      for (const fita of log.filter(r => r.tipo === "fita")) {
        assert.equal(fita.cortes.length, 6, etapa);
        assert.equal(fita.cameras.length, 93, etapa);
      }
    }
    total[grupo].perfis++;
    total[grupo].quadros += provas.reduce((s, v) => s + v.quadros, 0);
  }
}
const fisica = ["fisica13", "fisica-worker"].map(n => ler(n + ".log").filter(l => l.startsWith("IGUAL")));
assert.deepEqual(fisica.map(l => l.length), [50, 50]);
assert.deepEqual(fisica[1], fisica[0]);
const checkpoints = ["checkpoint-sincrono", "checkpoint-worker"].map(n => ler(n + ".log").map(JSON.parse));
assert.deepEqual(checkpoints.map(l => l.length), [6, 6]);
assert.deepEqual(checkpoints[1].map(q => [q.caso, q.passos, q.final]), checkpoints[0].map(q => [q.caso, q.passos, q.final]));
console.log(JSON.stringify({ total, pendentes }, null, 2));
if (modo !== "parcial") assert.deepEqual(pendentes, [], "A matriz não está completa");
