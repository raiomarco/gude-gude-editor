// O mesmo Uint8ClampedArray enviado ao SHA-256. Nada de nova leitura do canvas.
import {mkdirSync, readdirSync, writeFileSync, copyFileSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const cache=join(process.env.TMPDIR,'rgba');
const pasta=join(process.cwd(),'imagens');
for (const p of [cache,pasta]) mkdirSync(p,{recursive:true});
const arquivos=new Map(readdirSync(cache).map(f=>[f.slice(0,64),f]));
export async function receber(req,res){
  const m=/^\/rgba\/([a-f0-9]{64})\/(\d+)x(\d+)$/.exec(req.url);
  assert(m && req.method==='POST');
  const [,sha,w,h]=m;
  const blocos=[];
  for await (const parte of req) blocos.push(parte);
  const gz=Buffer.concat(blocos), bytes=gunzipSync(gz);
  assert.equal(bytes.length,w*h*4);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),sha);
  if (!arquivos.has(sha)) {
    const nome=sha+'.'+w+'x'+h+'.rgba.gz';
    writeFileSync(join(cache,nome),gz,{flag:'wx'});
    arquivos.set(sha,nome);
  }
  res.end('ok');
}
export function preservar(grupos){
  for(const grupo of grupos){
    const hashes=new Set(grupo);
    if(hashes.size<2) continue;
    for(const h of hashes){
      const f=arquivos.get(h);
      assert(f,'Sem bytes para '+h);
      if(!existsSync(join(pasta,f))) copyFileSync(join(cache,f),join(pasta,f));
    }
  }
}
export async function instalar(page){
  // Nas repetições da F73 basta anunciar hashes deste tamanho.
  // Uma omissão só provoca outro envio integral, validado no servidor.
  const {width,height}=page.viewportSize();
  const lista=[...arquivos].filter(([,f])=>!process.env.F98C_REPETIR ||
    [1,2].some(d=>f.endsWith('.'+width*d+'x'+height*d+'.rgba.gz'))).map(([h])=>h);
  await page.addInitScript(lista=>{
    const presentes=new Set(lista);
    const dimensoes=new WeakMap();
    for(const tipo of [CanvasRenderingContext2D,OffscreenCanvasRenderingContext2D]){
      const ler=tipo.prototype.getImageData;
      tipo.prototype.getImageData=function(...a){
        const resultado=ler.apply(this,a);
        dimensoes.set(resultado.data,resultado.width+'x'+resultado.height);
        return resultado;
      };
    }
    const calcular=crypto.subtle.digest.bind(crypto.subtle);
    crypto.subtle.digest=async (alg,bytes)=>{
      const resultado=await calcular(alg,bytes);
      if(dimensoes.has(bytes)){
        const sha=new Uint8Array(resultado).toHex();
        if(!presentes.has(sha)){
          const gzip=new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
          const body=await new Response(gzip).blob();
          const r=await fetch('/rgba/'+sha+'/'+dimensoes.get(bytes),{method:'POST',body});
          if(!r.ok || await r.text()!=='ok') throw Error('Falha na captura '+sha);
          presentes.add(sha);
        }
      }
      return resultado;
    };
  },lista);
}
