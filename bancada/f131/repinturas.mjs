// Prova adicional por quadro. O estado de referência inclui a câmera efetiva.
import {openSync,closeSync,readFileSync,existsSync,readdirSync,writeFileSync,mkdirSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {gunzipSync,gzipSync} from "node:zlib";
import {loadavg} from "node:os";
import assert from "node:assert/strict";
import {setTimeout as dormir} from "node:timers/promises";
const [t,a,perfilAlvo]=process.argv.slice(2);
const v=t+"/visual", pasta=a+"/dados/imagem", saida=pasta+"/repinturas";
mkdirSync(saida,{recursive:true});
const ler=p=>gunzipSync(readFileSync(p)).toString().trim().split("\n").map(JSON.parse);
for(const arq of readdirSync(pasta).filter(x=>/^(treze|gosma)-(f73|cortes|canhoes|cortes198)-.*\.jsonl\.gz$/.test(x))){
  const serie=arq.split(".")[0], [arvore,grupo,perfil,dpr,custo,worker]=serie.split("-");
  if(perfilAlvo&&perfil!==perfilAlvo)continue;
  const linhas=ler(pasta+"/"+arq);
  for(const q of linhas.filter(q=>q.tipo==="prova"&&q.rgba.length)){
    const nome=q.caso.nome, prefixo=serie+"_"+nome+"_";
    const caso=linhas.filter(x=>x.caso?.nome===nome);
    const am=caso.find(x=>x.tipo==="amostra");
    const executar=async (tipo,arquivo,cfg)=>{
      const caminho=saida+"/"+prefixo+arquivo+".jsonl.gz";
      if(!existsSync(caminho)){
        while(loadavg()[0]>60)await dormir(15000);
        const ambiente={...process.env}; delete ambiente.CANHOES_SO; delete ambiente.TAMANHOS;
        const env={...ambiente,ALVOS:arvore,R8_RETOMAR:"",F121_PROGRAMA:tipo,
          [tipo==="entradas"?"F109_ENTRADA":"F109_REPETIR"]:JSON.stringify(cfg)};
        if(grupo==="canhoes"||grupo==="cortes198")env.CANHOES_SO="1";
        console.log(new Date().toISOString(),serie,nome,arquivo);
        const bruto=t+"/"+prefixo+arquivo+"-"+Date.now()+".jsonl";
        const fd=openSync(bruto,"wx");
        const r=spawnSync("bash",[v+"/r/"+tipo+".sh",v,grupo.startsWith("cortes")?"cortes":"f73",perfil,dpr,custo,worker.slice(1),"^"+nome+"$"],
          {cwd:v,encoding:"utf8",stdio:["ignore",fd,"pipe"],maxBuffer:64000000,env});
        closeSync(fd);
        r.stdout=readFileSync(bruto,"utf8");
        if(r.status!==0){
          writeFileSync(t+"/"+prefixo+arquivo+".falha",r.stderr+"\n"+r.stdout);
          throw Error("Falhou "+prefixo+arquivo);
        }
        const n=tipo==="entradas"?300:3;
        assert.equal(r.stdout.trim().split("\n").map(JSON.parse).filter(x=>x.tipo===(n===3?"repintura":"entrada")).length,n);
        writeFileSync(caminho,gzipSync(r.stdout));
      }
      return ler(caminho);
    };
    const pendentes=[];
    for (const i of q.rgba){
      const h=am.quadrosB[i];
      let achou=false;
      if(i>0) {
        const cfg={alvo:h,indice:i,inicio:i,repeticoes:150,estado:q.estadoSHA256,imediata:true,cadencia:true};
        const dados=await executar("repintar",i+"_"+h.slice(0,12)+"_0",cfg);
        achou=dados.some(x=>x.tipo==="repintura"&&x.hashes.includes(h));
      }
      if(!achou)pendentes.push(i);
    }
    if(!pendentes.length)continue;
    const completa=pendentes.some(i=>i>3);
    const cfg={completa,estado:completa?q.estadoSHA256:caso.find(x=>x.tipo==="lote").estadoPrefixo,
      inicial:caso.find(x=>x.tipo==="controle").hashes.slice(0,completa?q.quadros:4)};
    const extras=process.env.F131_ENTRADAS!=="1"?[]:await executar("entradas",completa?"completas":"entradas",cfg);
    for(const i of pendentes){
      const h=am.quadrosB[i];
      if(!i||extras.some(x=>x.tipo==="entrada"&&x.hashes[i]===h))continue;
      const cfg={alvo:h,indice:i,inicio:i,repeticoes:900,estado:q.estadoSHA256,imediata:true,cadencia:false};
      await executar("repintar",i+"_"+h.slice(0,12)+"_1",cfg);
    }
  }
}
