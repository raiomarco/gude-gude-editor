// Registra as consequências da troca de motor fora do cronômetro.
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { analisarPistaDaBancada, SEMENTE } from '../pista.mjs';
import { agendaDaProva, opcoesDaProva } from '../queda/casos.mjs';
const [repoArg, id, variante, modo = 'cortes', n = '200', s = '180'] = process.argv.slice(2);
const quantas = Number(n), segundos = Number(s);
if (!['original', 'deterministic', 'simd'].includes(variante) || !['corrida', 'cortes', 'final'].includes(modo) ||
    !Number.isInteger(quantas) || quantas < 1 || quantas > 1000 || !Number.isInteger(segundos) || segundos < 1) {
  throw new Error('Uso: compatibilidade-2.7.mjs REPO PISTA VARIANTE [corrida|cortes|final] [BOLINHAS] [SEGUNDOS]');
}
const repo = path.resolve(repoArg), imp = f => import(pathToFileURL(path.resolve(repo, f)).href);
const modulo = 'rapier2d-compat-0.14.0.es.js';
if (variante !== 'original') {
  const fisica = pathToFileURL(path.join(repo, 'fisica.js')).href;
  registerHooks({load(url, ctx, next) {
    const r = next(url, ctx);
    if (url !== fisica) return r;
    const padrao = /mundo\.colliders,\s*mundo\.impulseJoints/;
    if (!padrao.test(String(r.source))) throw Error('Assinatura inesperada');
    return {...r, source: String(r.source).replace(padrao, 'mundo.colliders, mundo.softBodies, mundo.impulseJoints')};
  }});
}
const arquivo = variante === 'original' ? path.join(repo, modulo) : fileURLToPath(new URL(`./${variante}/${modulo}`, import.meta.url));
const R = (await import(pathToFileURL(arquivo).href)).default;
await R.init();
const B = await imp('blocos.js'), F = await imp('fisica.js');
const analise = analisarPistaDaBancada(B, id), { pista } = analise;
const agenda = modo === 'cortes' ? agendaDaProva(analise, B, F) : null;
const opcoes = agenda ? opcoesDaProva(id, pista, F, quantas, SEMENTE) : { quantas, semente: SEMENTE };
if (modo === 'final') {
  const { entrada } = pista.blocos.find((b) => B.BLOCOS[b.tipo].final);
  const [x, y] = entrada.p;
  opcoes.lugares = F.lugaresNoCheckpoint(pista, [x - 100 * Math.cos(entrada.t), y - 100 * Math.sin(entrada.t)], quantas);
}
const sim = F.criarSimulacao(R, pista, opcoes);
if (sim.faltaram) throw new Error(`Faltaram ${sim.faltaram} bolinhas em ${id}`);
sim.anotarPortais = true;
F.largar(sim);
const limite = agenda ? agenda.total + 60 : Math.round(segundos / F.PASSO);
for (let k = 1; k <= limite; k++) {
  F.passo(sim);
  agenda?.avancar(sim, F, k, true);
  if (!agenda && sim.chegaram.length + sim.sairam.length === quantas) break;
}
const portais = [];
for (let i = 0; i < (sim.portadas?.length ?? 0); i += 3) {
  portais.push(sim.portadas.slice(i, i + 3)); // [bolinha, passo, bloco azul]
}
const chegadas = sim.chegaram.map(b => [b.id, b.tempo]).sort((a, b) => a[1] - b[1]);
console.log(JSON.stringify({
  pista: id, variante, modo, bolinhas: quantas, passos: sim.passos, limite,
  cortes: agenda ? [...agenda.caidos] : [],
  chegadas, saidas: sim.sairam.map(b => b.id),
  quedas: sim.quedas.map(({ id, passo }) => [id, passo]), portais, assinatura: F.assinatura(sim),
}));
F.liberar(sim);
