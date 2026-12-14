import {janela} from './janela.mjs';
import {B,defs,ids,fonte,montarFuncao,t} from './comum.mjs';
import {readFileSync,existsSync,appendFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {setTimeout as pausa} from 'node:timers/promises';
const confirmar=process.argv[3]==='confirmar',trios=confirmar?21:9;
const arq=t+'/evidencias/'+(confirmar?'ligacao':'tempos')+'.jsonl';
const chave=x=>[x.cpu,x.id,x.tipo,x.i].join('/');
const feitos=new Set(existsSync(arq)?readFileSync(arq,'utf8').trim().split('\n').filter(Boolean).map(x=>chave(JSON.parse(x))):[]);
const carga=()=>+readFileSync('/proc/loadavg','utf8').split(' ')[0];
const mhz=()=>Array.from({length:8},(_,i)=>+readFileSync('/sys/devices/system/cpu/cpu'+(4+i)+'/cpufreq/scaling_cur_freq','utf8')/1000);
const ambiente=()=>({hora:new Date().toISOString(),load:carga(),mhz:mhz()});
async function esperar(){
  if(process.env.F108_INTERCALAR&&carga()>=10)throw new Error("Retomar depois");
  while(carga()>=10)await pausa(5000);
}
const fontes=Object.fromEntries(['zoom','hover'].map(tipo=>[tipo,['base','base',tipo].map(id=>fonte(id,tipo))]));
try{
await esperar();
await janela(async page=>{
  const cdp=await page.context().newCDPSession(page);
  await page.evaluate(async ({fontes,f})=>{
    const preparar=eval('('+f+')');
    const bs=await Promise.all(['/base/blocos.js?A','/base/blocos.js?AA','/lados/blocos.js'].map(s=>import(s)));
    const cs=await Promise.all(['/pr/codigo.js?A','/pr/codigo.js?AA','/codificar/codigo.js'].map(s=>import(s)));
    window.preparar=(def)=>{
      const B=bs[0],p=B.montarPista(def,{lados:false});
      const blocos=B.emSequencia(def.blocos)?B.encadear(def.blocos):def.blocos;
      const {x1,y1,x2,y2}=p.pista.caixa;
      const pontos=Array.from({length:64},(_,i)=>[x1-200+(x2-x1+400)*(i%8)/7,y1-200+(y2-y1+400)*Math.floor(i/8)/7]);
      const funcoes={};
      funcoes.zoom=fontes.zoom.map(s=>{
        const {fn}=preparar('zoom',s,p,{blocos},B); return ()=>fn.zoomMinimoDoTeste();
      });
      funcoes.hover=fontes.hover.map(s=>{
        const {fn}=preparar('hover',s,p,{blocos},B);return i=>fn(...pontos[i%64])??0;
      });
      funcoes.lados=bs.map(b=>{
        let calc;
        window.guardar=(fn,...args)=>{calc=()=>fn(...args).length};
        b.montarPista(def,{lados:false});delete window.guardar;
        if(!calc)throw Error('Sem gancho');
        return calc;
      });
      funcoes.montar=bs.map(b=>()=>b.montarPista(def).pista.ladoDasParedes.length);
      funcoes.cascas=cs.map(c=>()=>c.paresQueSeEncostam(c.cascasDosBlocos(blocos)).length);
      funcoes.codificar=cs.map(c=>()=>c.codificar(def,'Bancada').length);
      window.medir=(tipo,j,n)=>{
        const f=funcoes[tipo][j];
        let soma=0;
        const ini=performance.now();
        for(let i=0;i<n;i++)soma+=f(i);
        return {soma,ms:(performance.now()-ini)/n};
      };
      return {pecas:blocos.length,vertices:p.pista.pisos.flat().length,paredes:p.pista.paredes.length};
    };
  },{fontes,f:montarFuncao.toString()});
  for(const cpu of [1,4]){
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:cpu});
    const alvos=confirmar?['ligacao']:cpu===1?[...ids,'ligacao']:['cima1','cima4','funis','tudo-caro','ligacao'];
    for(const id of alvos){
      const def=defs[id];
      const info=await page.evaluate(d=>preparar(d),def);
      const tipos=confirmar?['codificar']:id==='ligacao'?['cascas','codificar']:['zoom','hover','lados','montar','cascas','codificar'];
      for(const tipo of tipos){
        const caso={cpu,id,tipo},medir=(j,n)=>page.evaluate(v=>medir(...v),[tipo,j,n]);
        if(feitos.has(chave({...caso,i:trios-1})))continue;
        await esperar();
        let n=confirmar?2:tipo==='hover'?64:tipo==='zoom'?12:1;
        try{
          for(let j=0;j<3;j++)await medir(j,n);
        }catch(e){
          if(tipo!=='codificar'||!/campo|200 blocos/.test(e.message))throw e;
          console.log(JSON.stringify({...caso,erro:e.message.split('\n')[0]}));continue;
        }
        const ns=[];
        for(let j=0;j<3;j++){
          await esperar();
          const {ms}=await medir(j,n);
          const alvo=Math.min(10000,Math.ceil(12/Math.max(.001,ms)));
          ns.push(Math.max(n,Math.ceil(alvo/n)*n));
        }
        for(let i=0;i<trios;i++){
          if(feitos.has(chave({...caso,i})))continue;
          const ordem=[[0,1,2],[2,0,1],[1,2,0],[0,2,1],[1,0,2],[2,1,0]][i%6];
          await esperar();
          const linha={...caso,...info,i,ordem,ns,antes:ambiente(),ms:[],soma:[]};
          for(const j of ordem){
            if(carga()>=10)break;
            const r=await medir(j,ns[j]);
            linha.ms[j]=r.ms;linha.soma[j]=r.soma/ns[j];
          }
          linha.depois=ambiente();
          if(linha.antes.load>=10||linha.depois.load>=10||linha.ms.filter(Number.isFinite).length!==3){i--;continue}
          if(tipo!=='zoom')assert(linha.soma.every(x=>x===linha.soma[0]));
          appendFileSync(arq,JSON.stringify(linha)+'\n');
        }
        console.log(JSON.stringify({...caso,ns,fim:new Date().toISOString()}));
      }
    }
  }
});
appendFileSync(t+'/evidencias/'+(confirmar?'ligacao-medida':'medido'),new Date().toISOString()+'\n');
}catch(e){if(e.message!=='Retomar depois')throw e;console.log(JSON.stringify({pausa:ambiente()}))}
