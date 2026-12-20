import {execFileSync} from 'node:child_process';
import * as B from '/tmp/gude-f119-base/blocos.js';
for(const id of ['tudo-caro','canhoes-198','cima4']){
  const def=B.ehOficial(id)?B.PISTAS_OFICIAIS[id]:JSON.parse(execFileSync('git',['show','240b7872:bancada/pistas-estresse/'+id+'.json']));
  const {pista:{caixa:{x1,x2,y1,y2}}}=B.montarPista(def,{quantas:id==='canhoes-198'?200:1000});
  const w=x2-x1+2800,h=y2-y1+2800,s=Math.min(.6,Math.sqrt(9e6/(w*h))),W=Math.round(w*s),H=Math.round(h*s);
  console.log({id,x0:x1-1400,y0:y1-1400,w,h,s,W,H,ax:w/W,ay:h/H});
}
