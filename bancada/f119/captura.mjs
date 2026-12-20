import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {writeFileSync,existsSync,readFileSync} from "node:fs";
import {gzipSync,gunzipSync} from "node:zlib";
import {createRequire} from "node:module";
const {wsServer}=createRequire(import.meta.url)(process.env.HOME+"/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/lib/utilsBundle.js");
let ordem, n, emitir, extra, fila, vistos, salvo;
export function novaCena(tamanho, inicial, registrar) {
  salvo=false; n=tamanho; ordem=0; emitir=registrar; extra=!!inicial; fila=new Map(); vistos=new Set();
}
export function conferir(hash) {assert(vistos.has(hash));}
export function finalizarTrio() {assert.equal(fila.size,0);assert.equal(ordem,n);}
function diferenca(a,b,w) {
  if(a.equals(b))return null;
  let i=0,canais=0,pixels=0,ultimo=-1;
  while(a[i]===b[i])i++;
  for(let j=i;j<a.length;j++)if(a[j]!==b[j]){
    canais++;
    if((j>>2)!==ultimo){ultimo=j>>2;pixels++;}
  }
  const inicio=i-i%4;
  return {x:(i>>2)%w,y:Math.floor((i>>2)/w),a:[...a.subarray(inicio,inicio+4)],b:[...b.subarray(inicio,inicio+4)],canais,pixels};
}
export function conectar(server){
  new wsServer({server,path:"/f119",maxPayload:16000000,verifyClient:({origin,req})=>origin==="http://"+req.headers.host}).on("connection",ws=>{
    let cabecalho;
    ws.on("message",(data,binario)=>{
      if(!binario)cabecalho=JSON.parse(data.toString());
      else receber(ws,data,...cabecalho);
    });
  });
}
function receber(res,bytes,pag,i,w,h,hash){
  assert.equal(bytes.length,w*h*4);
  assert.equal(createHash("sha256").update(bytes).digest("hex"),hash);
  vistos.add(hash);
  const grupo=fila.get(i)??new Map();
  fila.set(i,grupo);
  assert(!grupo.has(+pag));
  grupo.set(+pag,{bytes,hash,res,w,h});
  if(grupo.size<n)return;
  const [a,b,c]=[0,1,2].map(j=>grupo.get(j));
  for(const q of grupo.values()){assert.equal(q.w,w);assert.equal(q.h,h);}
  const aa=diferenca(a.bytes,b.bytes,w),ac=diferenca(a.bytes,c.bytes,w),bc=diferenca(b.bytes,c.bytes,w);
  if(!salvo&&(aa||ac||bc))for(const q of grupo.values()){
    const nome=process.env.RGBA+"/"+q.hash+"-"+w+"x"+h+".rgba.gz";
    if(existsSync(nome))assert(gunzipSync(readFileSync(nome)).equals(q.bytes));
    else if(aa||ac||bc)writeFileSync(nome,gzipSync(q.bytes,{level:1}));
  }
  if(aa||ac||bc)salvo=true;
  emitir({tipo:"bytes",extra,i:+i,w:+w,h:+h,hashes:[a.hash,b.hash,c.hash],aa,ac,bc});
  fila.delete(i);
  for(const q of grupo.values())q.res.send("ok");
}
export async function instalar(pagina){
  await pagina.addInitScript(pag=>{
    let i=0,ws;
    const dimensoes=new WeakMap();
    const p=OffscreenCanvasRenderingContext2D.prototype, ler=p.getImageData;
    p.getImageData=function(...args){
      const im=ler.apply(this,args);
      dimensoes.set(im.data,[im.width,im.height]);
      return im;
    };
    const digest=crypto.subtle.digest.bind(crypto.subtle);
    crypto.subtle.digest=async(alg,dados)=>{
      const r=await digest(alg,dados);
      if(dimensoes.has(dados)){
        const [w,h]=dimensoes.get(dados),hash=new Uint8Array(r).toHex();
        if(!ws){
          ws=new WebSocket("ws://"+location.host+"/f119");
          await new Promise((ok,erro)=>{ws.onopen=ok;ws.onerror=erro;});
        }
        await new Promise((ok,erro)=>{
          ws.onmessage=ok;ws.onerror=erro;ws.onclose=erro;
          ws.send(JSON.stringify([pag,i++,w,h,hash]));
          ws.send(dados);
        });
      }
      return r;
    };
  },ordem++);
}
