// No perfil original da F73, abre 100 trios adicionais até a porteira
// ou até o fim, se a divergência for posterior à largada.
// O atraso real antes de entrar na fita não avança o relógio do desenho.
import {readFileSync,writeFileSync} from "node:fs";
import assert from "node:assert/strict";
const v=process.argv[2];
const fonte=readFileSync(v+"/f/provar.mjs","utf8");
const medir="    const r = await pagina.evaluate(medir,";
const inicio='import { compararImagem } from "./comparar-imagem.mjs";';
assert(fonte.includes(inicio)&&fonte.includes(medir));
writeFileSync(v+"/f/entradas.mjs",fonte.replace(inicio,`
import {novaCena,finalizarTrio,conferir} from "./captura.mjs";
import {createHash} from "node:crypto";
const cfg=JSON.parse(process.env.F109_ENTRADA);
let ordem=0;
async function compararImagem({tomar,emitir}){
  for(let j=0;j<100;j++){
    novaCena(3,cfg.inicial);
    const fitas=await Promise.all(Array.from({length:3},()=>tomar("base",!cfg.completa)));
    finalizarTrio();
    for(const fita of fitas){
      const hashes=fita.map(q=>q.hash);
      const estadoSHA256=createHash("sha256").update(JSON.stringify(fita.map(q=>q.estado))).digest("hex");
      assert.equal(estadoSHA256,cfg.estado);
      hashes.forEach((h,i)=>conferir(h,h!==cfg.inicial[i]));
      emitir({tipo:"entrada",trio:j,estadoSHA256,hashes});
    }
  }
}`).replace(medir,"    await new Promise(ok=>setTimeout(ok,(ordem++*17)%53));\n"+medir));
const perfil=readFileSync(v+"/r/repintar.sh","utf8");
assert(perfil.includes("programa=repintar"));
writeFileSync(v+"/r/entradas.sh",perfil.replace("programa=repintar","programa=entradas").replace("f/repintar.mjs","f/entradas.mjs"));
