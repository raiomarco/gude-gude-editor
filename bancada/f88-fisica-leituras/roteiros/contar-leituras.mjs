import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const raiz = process.env.F88_TMP;
const imp = (arv, arq) => import(pathToFileURL(resolve(raiz, arv, arq)));
const { montarPistaDaBancada, SEMENTE } = await imp('bancada-base', 'bancada/pista.mjs');
for (const arvore of process.argv.slice(2)) {
  const { default: R } = await imp(arvore, 'rapier2d-compat-0.14.0.es.js');
  await R.init();
  const F = await imp(arvore, 'fisica.js');
  const B = await imp(arvore, 'blocos.js');
  for (const pista of ['cima4', 'tudo-caro']) {
    const sim = F.criarSimulacao(R, montarPistaDaBancada(B, pista), { quantas: 1000, semente: SEMENTE });
    F.largar(sim);
    const proto = R.RigidBody.prototype;
    const originais = Object.fromEntries(['linvel','translation','rotation'].map(k=>[k,proto[k]]));
    const leituras = Object.fromEntries(Object.keys(originais).map(k=>[k,0]));
    for (const [k, fn] of Object.entries(originais)) {
      proto[k] = function () { leituras[k]++; return fn.call(this); };
    }
    const amostras = [];
    for (let passo = 1; passo <= 360; passo++) {
      F.passo(sim);
      if ([1,120,240,360].includes(passo)) {
        const vivos = sim.bolinhas.filter(b=>b.viva);
        const ativos = new Set();
        sim.mundo.forEachActiveRigidBody(b=>ativos.add(b.handle));
        amostras.push({passo,bolinhasVivas:vivos.length,bolinhasAtivas:vivos.filter(b=>ativos.has(b.corpo.handle)).length});
      }
    }
    Object.assign(proto, originais);
    const assinatura = F.assinatura(sim);
    F.liberar(sim);
    console.log(JSON.stringify({arvore,pista,passos:360,leituras,amostras,assinatura}));
  }
}
