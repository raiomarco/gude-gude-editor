import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
const ler=nome=>gunzipSync(readFileSync(new URL("dados/"+nome+".jsonl.gz",import.meta.url))).toString().trim().split("\n").map(JSON.parse);
console.log("custo\tlargura\tquadro\tbase\tcomWorker\tsemLimpeza\tcandidata\tacertosComWorker\tacertosSemLimpeza");
for(const custo of [2,9]){
  const dados=ler("imagem/r5-software-1-"+custo+"-w1");
  const ensaios=[0,1].map(m=>ler("diagnostico/software-1-"+custo+"-w1-sem-limpeza-"+m));
  for(const w of [759,760,761]){
    const caso="dom/"+w+"/"+custo;
    const am=dados.find(q=>q.caso===caso&&q.tipo==="amostra");
    const base=dados.filter(q=>q.caso===caso&&q.tipo==="controle");
    const hashes=ensaios.map(linhas=>{
      const p=linhas[0];
      assert(p.baseComWorker&&p.base==="7bf25bcb9138860082cd94c5825d9a6ac21dacce");
      for(const campo of ["arvores","chromium","renderer","canvas","raster","dpr","custo"])assert.deepEqual(p[campo],dados[0][campo]);
      const fitas=linhas.filter(q=>q.tipo==="janela"&&q.largura===w);
      assert(fitas.every(q=>q.worker&&q.fotos[6].nome==="Recomeçar"));
      const cc=linhas.filter(q=>q.caso===caso&&q.tipo==="controle");
      assert(cc.length>=2&&cc.length+1===fitas.length);
      assert(cc.every(q=>q.estadoSHA256===am.estadoSHA256));
      return cc.map(q=>q.hashes[6]);
    });
    const alvo=am.quadrosB[6];
    console.log([custo,w,6,base[0].hashes[6],hashes[0][0],hashes[1][0],alvo,...hashes.map(a=>a.filter(h=>h===alvo).length+"/"+a.length)].join("\t"));
  }
}
