import {densa,med} from "./densas.mjs";
import assert from "node:assert/strict";
const fs=await Promise.all(["c","c","e"].map(async (x,i)=>(await import('./'+x+'/blocos.js?'+i)).montarPista));
for(const curvas of [1,8,32,109]) for(const n of [1,4,8,16,32,64]) {
 const def=densa(n,curvas), montar=i=>fs[i](def,{lados:false,encontros:false});
 const a=montar(0);
 assert.deepStrictEqual(montar(2),a);
 const paredes=a.pista.paredes.length;
 const reps=curvas>32?2:curvas>8?4:10;
 const tempos=[];
 for(let j=-2;j<7;j++) {
   const row=[];
   for(const i of j%2?[0,1,2]:[2,1,0]) {
     const t=performance.now();
     for(let k=0;k<reps;k++) montar(i);
     row[i]=(performance.now()-t)/reps;
   }
   if(j>=0)tempos.push(row);
 }
 const ganho=med(tempos.map(([a,aa,b])=>(a+aa)/2-b)),aa=med(tempos.map(([a,aa])=>Math.abs(a-aa)));
 console.log(JSON.stringify({n,curvas,paredes,ganho,aa,tempos}));
}
