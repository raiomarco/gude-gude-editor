// Exercita portais e cortes da pista com a agenda de teste da bancada.
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { analisarPistaDaBancada } from '../pista.mjs';
import { agendaDaProva, opcoesDaProva } from '../queda/casos.mjs';
const [repoArg, id, variante] = process.argv.slice(2);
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
const analise = analisarPistaDaBancada(B, id), agenda = agendaDaProva(analise, B, F);
const sim = F.criarSimulacao(R, analise.pista, opcoesDaProva(id, analise.pista, F, 200, 123456789));
sim.anotarPortais = true;
F.largar(sim);
for (let k = 1; k <= agenda.total + 60; k++) { F.passo(sim); agenda.avancar(sim, F, k, true); }
console.log(JSON.stringify({pista:id, variante, passos:sim.passos, cortes:[...agenda.caidos],
  chegadas:sim.chegaram.map(b => [b.id,b.tempo]), saidas:sim.sairam.map(b => b.id),
  quedas:sim.quedas.map(({id,passo}) => [id,passo]), portais:sim.portadas || [], assinatura:F.assinatura(sim)}));
F.liberar(sim);
