// Quantas bolinhas passam por cada caminho de desenho, por passo da física (Maratona, 1.000, semente 123456789). Só node, sem Chrome.
import {montarPista,PISTAS_OFICIAIS} from '../../blocos.js';
import * as F from '../../fisica.js';
import * as R0 from '../../rapier2d-compat-0.14.0.es.js';
const R=R0.default?.init?R0.default:R0; await R.init();
const {pista}=montarPista(PISTAS_OFICIAIS.cima4,{quantas:1000});
const sim=F.criarSimulacao(R,pista,{quantas:1000,semente:123456789});
F.largar(sim);
console.log('passo vivasNoChao skin5 voando tubo quedasAtivas(no total) mortesAtivas chegadasAtivas');
for(let p=1;p<=500;p++){
  F.passo(sim);
  if(p%30) continue;
  const v=sim.bolinhas.filter(b=>b.viva), chao=v.filter(b=>!b.voo&&!b.tubo), dt=x=>(sim.passos-x)/60;
  console.log(sim.passos,chao.length,chao.filter(b=>b.skin===5).length,v.filter(b=>b.voo).length,v.filter(b=>b.tubo).length,
    sim.quedas.filter(q=>dt(q.passo)<=1.1).length+' ('+sim.quedas.length+')',(sim.mortes||[]).filter(m=>dt(m.passo)<=.7).length,sim.chegaram.filter(b=>b.chegada&&dt(b.chegada.passo)<=.35).length);
}
