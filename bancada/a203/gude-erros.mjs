import {comChromium} from './gude-chromium.mjs';
import {salvar} from './gude-comum.mjs';
import {readFileSync,writeFileSync,cpSync} from 'node:fs';
import assert from 'node:assert/strict';
const pasta='.gude-a203/gude-mutacao';
cpSync('.gude-a203/limite',pasta,{recursive:true});
const original=readFileSync(pasta+'/editor.js','utf8');
await comChromium(async tomar=>{
  for(const [erro,de,para,n,tipo] of [
    ['Botão sem reserva','ehBotao(b) && !numerosDeBotao.has','false && !numerosDeBotao.has',199,'botao'],
    ['Azul sem reserva','ehAzul(b) && !canais.has','false && !canais.has',199,'portal'],
    ['Porta cobrada duas vezes','paresQueVem--;','paresQueVem += 0;',198,'botao'],
    ['Recusa no limite','(comPar ? 2 : 1) > MAXIMO_DE_BLOCOS','(comPar ? 2 : 1) >= MAXIMO_DE_BLOCOS',198,'botao']
  ]){
    assert(original.includes(de));
    writeFileSync(pasta+'/editor.js',original.replace(de,para));
    const resultados=[];
    for(const lado of ['limite','gude-mutacao'])resultados.push(await tomar(lado,async page=>{
      await page.evaluate(({n,tipo})=>{
        const blocos=Array.from({length:n},(_,i)=>({id:i+1,x:i*70,y:0,tipo:i===n-2?tipo:i===n-1?(tipo==='portal'?'portal_saida':'porta'):'bumper',params:{giro:0,numero:1,canal:1}}));
        ed.abrirDefinicao({nome:'Limite',tema:'classico',blocos});
        ed.selecionar([n-1,n]);
      },{n,tipo});
      await page.keyboard.press('Control+d');
      return page.evaluate(()=>[ed.blocos.length,ed.ids.length,ed.blocos.at(-1).x]);
    }));
    assert.notDeepEqual(...resultados);
    salvar('erros',{erro,resultados});
  }
});
