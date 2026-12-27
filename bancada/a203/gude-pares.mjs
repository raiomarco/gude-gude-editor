import {comChromium} from './gude-chromium.mjs';
import {salvar} from './gude-comum.mjs';
import assert from 'node:assert/strict';

const tipos={A:'portal',R:'portal_saida',B:'botao',P:'porta',X:'bumper'};
await comChromium(async tomar=>{
  for(const lado of ['pura','limite'])await tomar(lado,async page=>{
    for(const ordem of ['BP','PB','AR','RA','AAR','ARA','RAA','BXP','AXR','BPRA','ABRP','B','A','P','R','AA','XX']){
      const extras=[...ordem];
      for(const [a,b] of ['BP','AR'])if(ordem.includes(a)!==ordem.includes(b))extras.push(ordem.includes(a)?b:a);
      const custo=extras.length;
      for(const vagas of [1,2,3,4]){
        const n=200-vagas;
        const lista=Array(n-extras.length).fill('X').concat(extras);
        const blocos=lista.map((t,i)=>({id:i+1,tipo:tipos[t],x:(i%20)*300,y:Math.floor(i/20)*300,params:{giro:0,canal:1,numero:t==='A'?i+1:1}}));
        const r=await page.evaluate(({blocos,ids})=>{
          ed.abrirDefinicao({blocos,nome:'Pares',tema:'classico'});
          ed.selecionar(ids);
          return ed.blocos.length;
        },{blocos,ids:blocos.slice(n-extras.length,n-extras.length+ordem.length).map(b=>b.id)});
        assert.equal(r,n);
        await page.keyboard.press('Control+c');await page.keyboard.press('Control+v');
        const resultado=await page.evaluate(n=>({n:ed.blocos.length,novos:ed.blocos.slice(n).map(b=>[b.tipo,b.params.canal,b.params.numero,b.x,b.y])}),n);
        if(lado==='limite'){
          assert(resultado.n<=200,ordem);
          if(custo<=vagas)assert.equal(resultado.n,n+custo,ordem);
          if(vagas===1&&ordem!=='XX')assert.equal(resultado.n,n,ordem);
        }
        salvar('pares',{lado,ordem,vagas,...resultado});
      }
    }
  });
});
