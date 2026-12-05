// Amostras exclusivas por função dentro da chamada passo(); sem contar preparo.
import fs from 'node:fs';
for (const arquivo of process.argv.slice(2)) {
 const p=JSON.parse(fs.readFileSync(arquivo)), nos=new Map(p.nodes.map(n=>[n.id,n])), pais=new Map();
 for(const n of p.nodes) for(const id of n.children||[]) pais.set(id,n.id);
 const tempos=new Map(), origensWasm=new Map(); let total=0,wasm=0,cola=0;
 p.samples.forEach((id,i)=>{let a=id,dentro=false;while(a){if(nos.get(a)?.callFrame.functionName==='passo' && nos.get(a)?.callFrame.url.endsWith('/fisica.js')) {dentro=true;break;}a=pais.get(a);}if(!dentro)return;let dt=p.timeDeltas[i]||0,n=nos.get(id).callFrame,k=`${n.functionName||'(anônimo)'} ${n.url}`;total+=dt;tempos.set(k,(tempos.get(k)||0)+dt);if(n.url.startsWith('wasm:')) { wasm+=dt; let x=id, origem='(desconhecida)'; while(pais.has(x)) { x=pais.get(x); const a=nos.get(x).callFrame; if(a.url.includes('rapier2d-compat')) { origem=a.functionName||'(anônima)'; break; } } origensWasm.set(origem,(origensWasm.get(origem)||0)+dt); } else if(n.url.includes('rapier2d-compat'))cola+=dt;});
 console.log(JSON.stringify({arquivo,total_us:total,wasm_pct:100*wasm/total,cola_js_pct:100*cola/total,wasm_por_origem:[...origensWasm].sort((a,b)=>b[1]-a[1]).map(([nome,t])=>({nome,pct_wasm:100*t/wasm,pct_passo:100*t/total})),top:[...tempos].sort((a,b)=>b[1]-a[1]).slice(0,20).map(([nome,t])=>({nome,pct:100*t/total}))}));
}
