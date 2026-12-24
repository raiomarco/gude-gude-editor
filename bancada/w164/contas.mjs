import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dados=readFileSync('dados.jsonl','utf8').trim().split('\n').map(JSON.parse);
const linhas=dados.filter(d=>d.valida);
const med=a=>{
  const v=a.toSorted((a,b)=>a-b);
  return (v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2;
};
const f=x=>x.toFixed(3).replace('.',',');
const tabela=[],tomadas=[],checagem=[];
for(const d of linhas){
  const q=d.q.filter(([t])=>t>=3000&&t<8000);
  assert(d.ok&&d.controle===500&&d.cpuAlheia<=25&&q.length>1&&d.q.at(-1)[0]>=8000);
  const dt=q.slice(1).map(([t],i)=>t-q[i][0]).sort((a,b)=>a-b);
  d.valores=[med(dt),dt[Math.ceil(.95*dt.length)-1],med(q.map(x=>x[2]))];
  tomadas.push([d.id,q.length,...d.valores,d.passos,d.cpuAlheia].join(','));
}
for(const cel of new Set(linhas.map(d=>d.cel))){
  const l=linhas.filter(d=>d.cel===cel);
  assert.equal(new Set(l.map(d=>d.hash)).size,1);
  assert.equal(new Set(l.map(d=>JSON.stringify(d.cam))).size,1);
  assert.equal(new Set(l.map(d=>d.id)).size,l.length);
  const pares=[];
  for(let i=1;i<=6;i++){
    const r=l.filter(d=>d.rodada===i);
    if(r.length===4)pares.push(Object.fromEntries(r.map(d=>[d.lado,d.valores])));
  }
  console.log(cel,pares.length,l.length);
  if(!pares.length){
    const r=Object.fromEntries(l.map(d=>[d.lado,d.valores]));
    for(const [i,nome] of ['Intervalo','P95','JS'].entries()){
      const v=r.V?.[i],t=r.T?.[i],w=r.V2?.[i];
      const valores=['V','T','V2','A'].map(b=>r[b]?f(r[b][i]):'—');
      const linha=[cel+' parcial',nome,...valores,w==null?'—':f(Math.abs(v-w)),t==null?'—':f(v-t),'—','—','—'].join(' | ');
      tabela.push('| '+linha+' |');
      console.log(linha);
    }
  }
  const passos=l.map(d=>d.passos);
  checagem.push(`| ${cel} | ${pares.length} | ${Math.min(...passos)}–${Math.max(...passos)} | ${l[0].cam.zoom} | ${l[0].tela.join(' × ')} |`);
  if(!pares.length)continue;
  for(const [i,nome] of ['Intervalo','P95','JS'].entries()){
    const serie=fn=>pares.map(r=>fn(r.V[i],r.T[i],r.V2[i],r.A[i]));
    const ruido=med(serie((v,t,w)=>Math.abs(v-w)));
    const decidir=a=>{
      const k=a.filter(x=>x>ruido).length;
      return [f(med(a)),k+'/'+a.length+(k>=5&&a.length===6&&med(a)>ruido?' ✓':'')];
    };
    const valores=['V','T','V2','A'].map(b=>f(med(pares.map(r=>r[b][i]))));
    const linha=[cel,nome,...valores,f(ruido),...decidir(serie((v,t)=>v-t)),...decidir(serie((v,t,w,a)=>a-v))].join(' | ');
    tabela.push('| '+linha+' |');
    console.log(linha);
  }
}
writeFileSync('tomadas.csv',['id,quadros,mediana_ms,p95_ms,js_ms,passos,cpu_alheia_pct',...tomadas,''].join('\n'));
const gpu=linhas[0];
if(gpu)writeFileSync('resultados.md',`## Medidas em ms

Célula indica bolinhas / DPR / CPU. V, T, V2 e A são medianas entre rodadas completas. As diferenças são medianas dos pares. R é o ruído de cada métrica. Quando ainda não há rodada completa, a linha parcial mostra as tomadas disponíveis da primeira rodada e diferenças individuais, sem decisão. A contagem mostra quantos pares superam R e ✓ marca aprovação pela regra prévia.

| Célula | Métrica | V | T | V2 | A | R | V − T | Pares | A − V | Pares |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
${tabela.join('\n')}

## Conferência

Chrome ${gpu.chrome}. ${gpu.renderer}. Canvas 2D ${gpu.canvas}. ${linhas.length} tomadas aceitas, ${dados.length-linhas.length} descartadas por CPU. Máximo de CPU alheia aceito de ${Math.max(...linhas.map(d=>d.cpuAlheia))}%. Câmera e assinatura física do passo 500 idênticas entre tomadas válidas de cada célula. O número de passos até o fim da janela pode variar com o tempo real de cada quadro.

| Célula | Rodadas | Passos até o fim | Zoom | Canvas físico |
|---|---:|---:|---:|---:|
${checagem.join('\n')}
`);
