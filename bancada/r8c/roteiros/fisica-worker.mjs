import assert from "node:assert/strict";
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { isMainThread, Worker, workerData } from "node:worker_threads";

const trocar = (fonte, a, b) => {
  assert(fonte.includes(a), a);
  return fonte.replace(a, b);
};

if (isMainThread) {
  const [raiz, referencia] = process.argv.slice(2);
  const conferencia = join(raiz, "bancada295/bancada");
  const produto = join(raiz, "candidata");
  const arquivo = join(conferencia, `conferir-r6c-worker-${process.pid}.mjs`);
  const motor = join(produto, `motor-r6c-fisica-${process.pid}.mjs`);
  let fonte = readFileSync(join(produto, "teste-worker.js"), "utf8");
  fonte += `
let rodadaDaProva = 0;
let resposta, resolverPasso;
globalThis.postMessage = m => {
  if (m.acao === "falhou") throw Error(m.mensagem);
  resposta = m;
  if (m.acao === "passo") resolverPasso(m);
};
function enviar(m) {
  return self.onmessage({ data: { rodada: rodadaDaProva, ...m } });
}
export async function criar(pista, opcoes) {
  rodadaDaProva++;
  await enviar({ acao: "criar", pista, opcoes: structuredClone(opcoes) });
  if (resposta.acao !== "pronto" || sim.pista.jogo !== pista.jogo) throw Error("Versão/rodada divergente no Worker");
  return sim;
}
export function largarSimulacao() {
  enviar({ acao: "largar", revisao: 1, passo: 0, enviados: {}, marcos: false });
  if (resposta.acao !== "acao" || !resposta.largou) throw Error("O Worker não confirmou a largada");
}
export async function avancar() {
  const ate = sim.passos + 1;
  const pronto = new Promise(ok => { resolverPasso = ok; });
  enviar({ acao: "produzir", revisao: 1, ate });
  await pronto;
  if (resposta.acao !== "passo" || resposta.passos !== ate) throw Error("O Worker perdeu o passo");
}
export function assinaturaSimulacao() {
  enviar({ acao: "assinatura" });
  if (resposta.acao !== "assinatura" || resposta.passos !== sim.passos) throw Error("Assinatura de outro passo");
  return resposta.assinatura;
}
export function liberarSimulacao() {
  enviar({ acao: "liberar", sair: true });
  if (sim !== null) throw Error("O Worker reteve a simulação");
}
`;
  writeFileSync(motor, "globalThis.self = globalThis;\n" + fonte);
  let conferir = readFileSync(join(conferencia, "conferir.mjs"), "utf8");
  conferir = trocar(conferir, 'const blocos = await imp("blocos.js"), F = await imp("fisica.js");',
    'const blocos = await imp("blocos.js"), F = await imp("fisica.js");\nconst motor = await imp(`motor-r6c-fisica-${process.pid}.mjs`);');
  // A sonda consulta a identidade das peças dentro do Worker, na mesma cópia recebida pelo motor.
  conferir = trocar(conferir, "const p = analise.pista;", "const p = structuredClone(analise.pista);");
  conferir = trocar(conferir, "const sim = F.criarSimulacao(RAPIER, p, agenda", "const sim = await motor.criar(p, agenda");
  conferir = trocar(conferir, "  F.largar(sim);\n  sonda?.preparar", "  motor.largarSimulacao();\n  sonda?.preparar");
  conferir = trocar(conferir, "    F.passo(sim);\n    if (sonda", "    await motor.avancar();\n    if (sonda");
  conferir = trocar(conferir, "const assinatura = F.assinatura(sim);", "const assinatura = motor.assinaturaSimulacao();");
  conferir = trocar(conferir, "  F.liberar(sim);", "  motor.liberarSimulacao();");
  writeFileSync(arquivo, conferir);
  const checkpoint = new URL("./checkpoint.mjs", import.meta.url).pathname;
  const argumentos = referencia === "checkpoint"
    ? [checkpoint, raiz, "candidata", "worker"]
    : [arquivo, "comparar", produto, referencia];
  const worker = new Worker(new URL(import.meta.url), {
    workerData: argumentos, execArgv: ["--no-warnings"],
  });
  try {
    process.exitCode = await new Promise((ok, falhar) => {
      worker.once("error", falhar);
      worker.once("exit", ok);
    });
  } finally {
    unlinkSync(arquivo);
    unlinkSync(motor);
  }
} else {
  process.argv = [process.execPath, ...workerData];
  await import(workerData[0]);
  process.exit(0);
}
