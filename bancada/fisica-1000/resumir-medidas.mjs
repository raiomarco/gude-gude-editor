import fs from 'node:fs';
const linhas=fs.readFileSync(process.argv[2]||new URL('./tomadas.jsonl',import.meta.url),'utf8').trim().split('\n').map(JSON.parse);
const mediana=a=>{a=[...a].sort((x,y)=>x-y);return a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2;};
for(const pista of [...new Set(linhas.map(x=>x.pista))]) {
 const l=linhas.filter(x=>x.pista===pista), grupos={};
 for(const v of ['A','AA','B','C']) grupos[v]=l.filter(x=>x.variante===v&&x.resultado).map(x=>x.resultado.ms_passo_med);
 const pares=[1,2,3,4,5].map(r=>{let a=l.find(x=>x.rodada===r&&x.variante==='A'),b=l.find(x=>x.rodada===r&&x.variante==='AA');return a?.resultado&&b?.resultado?100*(b.resultado.ms_passo_med/a.resultado.ms_passo_med-1):null;}).filter(x=>x!==null);
 const ganhos={}; for(const v of ['B','C']) { const valores=[1,2,3,4,5].map(r=>{const par=l.filter(x=>x.rodada===r), a=par.find(x=>x.variante==='A')?.resultado?.ms_passo_med, aa=par.find(x=>x.variante==='AA')?.resultado?.ms_passo_med, b=par.find(x=>x.variante===v)?.resultado?.ms_passo_med;return a&&aa&&b?100*(1-b/((a+aa)/2)):null;}).filter(x=>x!==null); ganhos[v]={pares_pct:valores,mediana_pct:valores.length?mediana(valores):null}; }
 console.log(JSON.stringify({pista,ganhos,n:Object.fromEntries(Object.entries(grupos).map(([k,v])=>[k,v.length])),medianas:Object.fromEntries(Object.entries(grupos).filter(([,v])=>v.length).map(([k,v])=>[k,mediana(v)])),aa_por_par_pct:pares,aa_mediana_abs_pct:pares.length?mediana(pares.map(Math.abs)):null,aa_max_abs_pct:pares.length?Math.max(...pares.map(Math.abs)):null,ruidosas:l.filter(x=>x.ruidosa).length,assinaturas:[...new Set(l.filter(x=>x.resultado).map(x=>x.resultado.assinatura))]}));
}
