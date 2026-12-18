import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const mediana=lista=>{const s=lista.toSorted((a,b)=>a-b);return (s[Math.floor((s.length-1)/2)]+s[Math.floor(s.length/2)])/2;};
const medidas={
  primeiro:m=>m.primeiro,
  regime:m=>mediana(m.regime),
  heapKiB:m=>m.quente.usedSize/1024,
  buffersKiB:m=>m.quente.backingStorageSize/1024,
  incrementoHeapKiB:m=>(m.quente.usedSize-m.preparado.usedSize)/1024
};
console.log("raster\tpista\tversao\tmedida\ttrios\tbase\tcandidata\tganho\truidoAA\tacimaAA\tabaixoAA\tsinal");
for(const perfil of ["rtx","software"]){
  const linhas=readFileSync(new URL("dados/ganho-"+perfil+".jsonl",import.meta.url),"utf8").trim().split("\n").map(JSON.parse);
  const trios=linhas.filter(q=>q.valido);
  const amostras=trios.flatMap(q=>q.medidas.flatMap(m=>[m.antes,m.inicio,m.meio,m.fim,m.depois]));
  assert(amostras.every(c=>c.load<10&&c.MHz.length===8&&c.MHz.every(f=>f>0)));
  for(const q of linhas.filter(q=>q.renderer)){
    assert.equal(q.taxa,4);
    assert.match(q.renderer,perfil==="rtx"?/NVIDIA, Vulkan/:/SwiftShader/);
  }
  assert.equal(new Set(trios.map(q=>q.chave)).size,trios.length);
  const range=xs=>[Math.min(...xs),Math.max(...xs)];
  console.error({perfil,trios:trios.length,load:range(amostras.map(c=>c.load)),MHz:range(amostras.flatMap(c=>c.MHz))});
  for(const pista of ["canhoes-198","tudo-caro"])for(const alvo of ["recorte","canhao","pouso","quedas"]){
    const grupo=trios.filter(q=>q.pista===pista&&q.alvo===alvo);
    assert.equal(grupo.length,9);
    for(const [nome,valor] of Object.entries(medidas)){
      const pares=grupo.map(q=>{
        const [a,b,c]=q.medidas.map(valor),base=(a+c)/2;
        assert([a,b,c].every(Number.isFinite));
        return {base,b,ganho:base-b,ruido:Math.abs(a-c)};
      });
      const [base,b,ganho,ruido]=["base","b","ganho","ruido"].map(k=>mediana(pares.map(q=>q[k])));
      const acima=pares.filter(q=>q.ganho>q.ruido).length, abaixo=pares.filter(q=>-q.ganho>q.ruido).length;
      const sinal=ganho>ruido&&acima>pares.length/2?"ganho":-ganho>ruido&&abaixo>pares.length/2?"custo":"ruído";
      console.log([perfil,pista,alvo,nome,pares.length,...[base,b,ganho,ruido].map(x=>x.toFixed(3)),acima,abaixo,sinal].join("\t"));
    }
  }
}
