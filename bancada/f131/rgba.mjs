// Arquivo sem perdas. Os canais alterados em relação a uma imagem completa
// são pares (posição uint32 little-endian, valor uint8).
import assert from "node:assert/strict";
import {readFileSync,readdirSync,writeFileSync,mkdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {gunzipSync,gzipSync} from "node:zlib";
const destino=new URL("dados/imagem/rgba/",import.meta.url);
const sha=bytes=>createHash("sha256").update(bytes).digest("hex");
function validar(nome,bytes){
  const [,hash,w,h]=/^([a-f0-9]{64})-(\d+)x(\d+)\.rgba\.gz$/.exec(nome);
  assert.equal(bytes.length,Number(w)*Number(h)*4);
  assert.equal(sha(bytes),hash);
  return hash;
}
function arquivar(origem){
  mkdirSync(destino,{recursive:true});
  const grupos=new Map(),linhas=[];
  for(const nome of readdirSync(origem).sort()){
    const gz=readFileSync(origem+"/"+nome), bytes=gunzipSync(gz);
    validar(nome,bytes);
    // A amostra só escolhe um candidato para a compactação.
    const chave=nome.split("-")[1]+":"+Array.from({length:32},(_,i)=>bytes.readUInt32LE(4*Math.floor((i+1)*bytes.length/132))).join(",");
    const ref=grupos.get(chave);
    if(ref){
      const base=gunzipSync(readFileSync(new URL(ref,destino)));
      const diferenca=Buffer.alloc(gz.length);
      let n=0;
      for(let i=0;i<bytes.length&&n+5<=diferenca.length;i++)if(base[i]!==bytes[i]){
        diferenca.writeUInt32LE(i,n);
        diferenca[n+4]=bytes[i];
        n+=5;
      }
      if(n+5<=diferenca.length){
        writeFileSync(new URL(nome+".diff.gz",destino),gzipSync(diferenca.subarray(0,n)));
        linhas.push([nome,ref,n/5]);
        continue;
      }
    }
    grupos.set(chave,nome);
    writeFileSync(new URL(nome,destino),gz);
    linhas.push([nome,"-",0]);
  }
  writeFileSync(new URL("indice.tsv",destino),linhas.map(l=>l.join("\t")).join("\n")+"\n");
}
export function conferirRGBA(){
  const linhas=readFileSync(new URL("indice.tsv",destino),"utf8").trim().split("\n");
  const hashes=new Set();
  for(const linha of linhas){
    const [nome,ref,n]=linha.split("\t");
    const bytes=gunzipSync(readFileSync(new URL(ref==="-"?nome:ref,destino)));
    if(ref!=="-"){
      const mudancas=gunzipSync(readFileSync(new URL(nome+".diff.gz",destino)));
      assert.equal(mudancas.length,5*Number(n));
      for(let i=0;i<mudancas.length;i+=5)bytes[mudancas.readUInt32LE(i)]=mudancas[i+4];
    }
    hashes.add(validar(nome,bytes));
  }
  assert.equal(hashes.size,linhas.length);
  return hashes;
}
if(import.meta.main){
  arquivar(process.argv[2]);
  console.log(conferirRGBA().size,"imagens validadas");
}
