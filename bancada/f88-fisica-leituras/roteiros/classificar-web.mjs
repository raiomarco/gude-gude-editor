import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const pasta = join(process.env.F88_TMP, 'evidencias');
const ler = arquivo => readFileSync(join(pasta, arquivo),'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
const saida = [];
for (const fase of ['otimizada-a', 'v29-a', 'otimizada-b', 'v29-b']) {
  const inicial = ler(`resumo-${fase}.jsonl`);
  assert.equal(inicial.length, fase.startsWith('otimizada') ? 8 : 4, fase);
  for (const [caso, linhas] of Object.entries(Object.groupBy(inicial,t=>t.caso))) {
    const nome = caso.split(':')[1];
    const reteste = `resumo-camera-${fase}-${nome}.jsonl`;
    const agregado = `resumo-camera-agregado-${fase}-${nome}.jsonl`;
    const normal = fase.endsWith('-a') && linhas.some(t=>t.estado==='piora') && existsSync(join(pasta,reteste));
    const usarAgregado = existsSync(join(pasta,agregado));
    const camera = usarAgregado || normal || fase.endsWith('-b') ? 'passo' : 'relógio';
    const metricas = usarAgregado ? ler(agregado) : normal ? ler(reteste) : linhas;
    assert.deepEqual(metricas.map(t=>t.metrica).sort(), ['fps','p95']);
    assert(metricas.every(t=>t.caso===caso && t.pares >= 3));
    saida.push(...metricas.map(t=>({fase,camera,...t})));
  }
}
const resultados = saida.map(t=>JSON.stringify(t)).join('\n')+'\n';
writeFileSync(join(pasta,'classificacao-web.jsonl'),resultados);
const perdas = saida.filter(t=>t.estado==='piora');
for (const { fase, caso, metrica, camera, pares, delta, ruido } of perdas) console.log(JSON.stringify({fase,caso,metrica,camera,pares,delta,ruido}));
if (perdas.length) process.exitCode = 2;
