import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { basename } from "node:path";

const [tomadasArquivo, ...traces] = process.argv.slice(2);
const tomadas = JSON.parse("[" + readFileSync(tomadasArquivo, "utf8").trim().split("\n").join(",") + "]")
  .filter(t => t.tipo === "tomada");
const mensagem = e => e.args?.data?.message ?? "";
const chave = e => e.pid + ":" + e.tid;
const mediana = dados => {
  const a = dados.toSorted((x, y) => x - y), n = a.length;
  return n ? (a[n >> 1] + a[(n - 1) >> 1]) / 2 : null;
};
const ms = x => Math.round(x / 10) / 100;
const quantil = (dados, q) => dados.toSorted((a, b) => a - b)[Math.ceil(dados.length * q) - 1];
const intervalos = (eventos, abre, fecha) => {
  let inicio;
  const out = [];
  for (const e of eventos) {
    if (mensagem(e).startsWith(abre)) inicio = e;
    if (mensagem(e).startsWith(fecha) && inicio) {
      out.push({ nome: mensagem(e), inicio: inicio.ts, fim: e.ts });
      inicio = undefined;
    }
  }
  return out;
};
const duracao = trechos => trechos.reduce((soma, t) => soma + t.fim - t.inicio, 0);
function uniao(eventos, de, ate) {
  let fim = de, soma = 0;
  for (const e of eventos) {
    if (e.ts >= ate) break;
    const a = Math.max(de, fim, e.ts), b = Math.min(ate, e.ts + e.dur);
    if (a >= b) continue;
    soma += b - a;
    fim = b;
  }
  return ms(soma);
}
for (const trace of traces) {
  const [_, perfil, c, par, id] = basename(trace).match(/^trace-([ab])-(.+)-(\d+)-(base|aa|candidata)\.json$/);
  const tomada = tomadas.find(t => t.perfil === perfil && t.caso.nome === c && t.par === Number(par) && t.id === id);
  assert(tomada, trace);
  const eventos = JSON.parse(readFileSync(trace)).traceEvents;
  const marcas = eventos.filter(e => e.name === "TimeStamp").sort((a, b) => a.ts - b.ts);
  const quadros = marcas.filter(e => mensagem(e).startsWith("f87-quadro:"));
  assert.equal(quadros.length, tomada.quadros.length, trace);
  const main = chave(quadros[0]);
  const nomes = new Map(eventos.filter(e => e.ph === "M" && e.name === "thread_name").map(e => [chave(e), e.args?.name]));
  const tarefas = eventos.filter(e => e.ph === "X" && e.dur > 0).sort((a, b) => a.ts - b.ts);
  const raster = tarefas.filter(e =>
    ((nomes.get(chave(e)) === "CrGpuMain" && /^(GPUTask|.*Raster.*|.*Skia.*|.*Flush.*)$/.test(e.name)) ||
    /^(RasterTask|RasterizerTaskImpl::RunOnWorkerThread)$/.test(e.name)));
  const comp = tarefas.filter(e => ["Compositor", "VizCompositorThread"].includes(nomes.get(chave(e))) && e.name === "RunTask");
  const raf = tarefas.filter(e => chave(e) === main && e.name === "FireAnimationFrame");
  const gc = tarefas.filter(e => chave(e) === main && /^(V8\.GC_|MinorGC|MajorGC)/.test(e.name));
  const medidas = quadros.slice(1).map((fim, i) => {
    const de = quadros[i].ts, ate = fim.ts;
    const trecho = marcas.filter(e => chave(e) === main && e.ts > de && e.ts <= ate);
    const passos = intervalos(trecho, "f87-passoI:", "f87-passoF:");
    const motor = intervalos(trecho, "f87-motorI", "f87-motorF");
    const pas = intervalos(trecho, "f87-pasI", "f87-pasF");
    const desenho = intervalos(trecho, "f87-desenhoI", "f87-desenhoF");
    const cortes = intervalos(trecho, "f87-corteI:", "f87-corteF:");
    assert.equal(passos.length, motor.length, `${trace} quadro ${i + 1}`);
    const passo = tomada.quadros[i + 1].passo;
    assert.equal(Number(mensagem(fim).split(":").at(-1)), passo);
    assert(Math.abs((ate - de) / 1000 - (tomada.quadros[i+1].fim - tomada.quadros[i].fim)) < 4);
    const desenhoEtapas = {};
    for (const d of desenho) {
      const etapas = trecho.filter(e => mensagem(e).startsWith("f69-") && e.ts >= d.inicio && e.ts < d.fim);
      for (const [j, e] of etapas.entries()) {
        const nome = mensagem(e).slice(4);
        desenhoEtapas[nome] = (desenhoEtapas[nome] ?? 0) + ms((etapas[j + 1]?.ts ?? d.fim) - e.ts);
      }
    }
    const corteAnterior = tomada.cortes.findLast(t => t.passo < passo);
    return {
      quadro: i + 1, passo, intervalo: ms(ate - de), tsDe: de, tsAte: ate,
      passos: passos.map((p, j) => ({ n: Number(p.nome.split(":").at(-1)), ms: ms(p.fim - p.inicio), motor: ms(motor[j].fim - motor[j].inicio) })),
      limite: trecho.some(e => mensagem(e).startsWith("f87-limite:")),
      fisica: ms(duracao(passos)), motor: ms(duracao(motor)), pas: ms(duracao(pas)), desenho: ms(duracao(desenho)),
      cortes: cortes.map(t => ({ id: Number(t.nome.split(":")[1]), passo: Number(t.nome.split(":")[2]), ms: ms(t.fim - t.inicio) })),
      ultimoCorte: corteAnterior && { id: corteAnterior.id, atraso: passo - corteAnterior.passo },
      raster: uniao(raster, de, ate), composicao: uniao(comp, de, ate),
      desenhoEtapas, callback: uniao(raf, de, ate), gc: uniao(gc, de, ate),
    };
  });
  const p95 = quantil(medidas.map(q => q.intervalo), .95);
  const cauda = medidas.filter(q => q.intervalo >= p95);
  const centro = frames => Object.fromEntries(["intervalo", "fisica", "motor", "desenho", "raster", "composicao", "gc", "callback"]
    .map(k => [k, mediana(frames.map(q => q[k]))]));
  console.log(JSON.stringify({ perfil, caso:c, par:Number(par), id, p95, passos:tomada.passos, quadros:medidas.length,
    peloMenosDoisPassos: medidas.filter(t => t.passos.length >= 2).length,
    total: centro(medidas), centroCauda: centro(cauda), cauda: cauda.toSorted((a,b) => b.intervalo-a.intervalo), medidas }));
}
