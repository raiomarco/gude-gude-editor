import {B,fonte,montarFuncao} from './comum.mjs';
import assert from 'node:assert/strict';
globalThis.innerWidth=1280;globalThis.innerHeight=720;
for(const n of [6,11,14]){
  const blocos=[B.blocoNovo('comeco_reto',1,-14000,-13500,0)];
  for(let j=0;j<n;j++)for(let i=0;i<(n===14?14:18);i++){
    const b=B.blocoNovo('ligacao',blocos.length+1,-13000+i*(n===14?2000:1500),-11200+j*1800,0);
    Object.assign(b.params,{fim_x:n===14?2000:1500,fim_y:0,fim_giro:0,corredor:i%2?800:40});
    blocos.push(b);
  }
  blocos.push(B.blocoNovo('final',blocos.length+1,13000,14000,0));
  const a=B.montarPista({blocos},{campo:B.TAMANHO_DO_CAMPO});
  assert(a.ok,JSON.stringify(a.erros.slice(0,2)));
  const vertices=a.pista.pisos.flat().length;
  const testar=id=>{
    const {fn,cam}=montarFuncao('zoom',fonte(id,'zoom'),a,null,B);
    try{fn.verPistaToda();return {cam,min:fn.zoomMinimoDoTeste()}}catch(e){return {erro:e.name,mensagem:e.message}}
  };
  const base=testar('base'),zoom=testar('zoom');
  console.log(JSON.stringify({blocos:blocos.length,caixa:a.pista.caixa,vertices,base,zoom}));
  assert.deepEqual(zoom,base);
}
