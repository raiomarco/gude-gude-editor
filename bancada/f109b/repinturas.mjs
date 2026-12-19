import {readFileSync,existsSync,readdirSync,writeFileSync,mkdirSync,appendFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {gunzipSync,gzipSync} from "node:zlib";
import {loadavg} from "node:os";
const [t,a]=process.argv.slice(2);
const v=t+"/visual", pasta=a+"/dados/imagem", saida=pasta+"/repinturas";
mkdirSync(saida,{recursive:true});
const ler=p=>gunzipSync(readFileSync(p)).toString().trim().split("\n").map(JSON.parse);
for(const arq of readdirSync(pasta).filter(x=>x.startsWith("f73-rtx")&&x.endsWith(".gz"))){
  const serie=arq.split(".")[0], [grupo,perfil,dpr,custo,worker]=serie.split("-");
  const linhas=ler(pasta+"/"+arq);
  for(const q of linhas.filter(q=>q.tipo==="prova"&&q.rgba.length)){
    const am=linhas.find(x=>x.tipo==="amostra"&&x.caso.nome===q.caso.nome&&x.nome===q.nome);
    for(const completa of [false,true]){
      const precisa=q.rgba.some(i=>completa
        ? (i>3&&i<=q.quadros-13)||/^(776791fe|79594145)/.test(am.quadrosB[i])
        : i<=3);
      if(!precisa)continue;
      const caminho=saida+"/"+serie+"_"+q.caso.nome+(completa?"_completas":"_entradas")+".jsonl.gz";
      if(!existsSync(caminho)){
        if(loadavg()[0]>60)process.exit(0);
        const caso=linhas.filter(x=>x.caso?.nome===q.caso.nome);
        const cfg={completa,estado:completa?q.estadoSHA256:caso.find(x=>x.tipo==="lote").estadoPrefixo,
          inicial:caso.find(x=>x.tipo==="controle").hashes.slice(0,completa?q.quadros:4)};
        appendFileSync(t+"/repinturas.log",JSON.stringify({data:new Date(),serie,caso:q.caso.nome,entradas:300,completa})+"\n");
        const r=spawnSync("bash",[v+"/r/entradas.sh",v,grupo,perfil,dpr,custo,worker.slice(1),"^"+q.caso.nome+"$"],{
          cwd:v,encoding:"utf8",maxBuffer:30000000,env:{...process.env,ALVOS:"recorte",F109_ENTRADA:JSON.stringify(cfg),R8_RETOMAR:""}});
        if(r.status!==0)throw Error(r.stderr+"\n"+r.stdout.slice(-2000));
        writeFileSync(caminho,gzipSync(r.stdout));
      }
    }
    for(const indice of q.rgba){
      if(indice<=q.quadros-13&&indice!==1)continue;
      const alvo=am.quadrosB[indice];
      const base=saida+"/"+serie+"_"+q.caso.nome+"_"+indice+"_"+alvo.slice(0,12);
      const porteira=am.ausentes.includes(3)&&!q.caso.queda;
      const inicioZoom=indice-(indice-(q.quadros-12))%4;
      const planos=[indice,q.quadros-12,indice];
      if(porteira||inicioZoom!==indice)planos.push(porteira&&indice===72?69:inicioZoom);
      const etapas=indice===1?[[6,1],[7,1]]:[...planos.entries(),[4,indice]];
      if(/^(37e7b21c|79594145)/.test(alvo))etapas.push([5,indice]);
      if(/^(776791fe|79594145)/.test(alvo))etapas.push([8,indice-1]);
      for(const [j,inicio] of etapas){
        const caminho=base+"_"+j+".jsonl.gz";
        if(!existsSync(caminho)){
          if(loadavg()[0]>60)process.exit(0);
          const cfg={alvo,indice,inicio,repeticoes:[450,600,1800,800,2400,3600,1800,600,600][j],estado:q.estadoSHA256};
          if(j===6||j===7){cfg.imediata=true;cfg.largada=am.quadrosB.slice(0,4);}
          if(j===8){cfg.imediata=true;cfg.dupla=true;}
          if(j===7){cfg.preparar=true;cfg.cadencia=true;}
          if(j===5)cfg.cadencia=true;
          if(j===4)cfg.imediata=true;
          if(j===3&&porteira)cfg.previa=am.quadrosB[3];
          appendFileSync(t+"/repinturas.log",JSON.stringify({data:new Date(),serie,caso:q.caso.nome,cfg})+"\n");
          const r=spawnSync("bash",[v+"/r/repintar.sh",v,grupo,perfil,dpr,custo,worker.slice(1),"^"+q.caso.nome+"$"],{
            cwd:v,encoding:"utf8",maxBuffer:10000000,env:{...process.env,ALVOS:"recorte",F109_REPETIR:JSON.stringify(cfg),R8_RETOMAR:""}});
          if(r.status!==0){
            appendFileSync(t+"/repinturas.log",r.stderr+"\n"+r.stdout.slice(-2000)+"\n");
            writeFileSync(t+"/falha-repintura","Ver repinturas.log");
            process.exit(1);
          }
          writeFileSync(caminho,gzipSync(r.stdout));
        }
        const trios=ler(caminho).filter(q=>q.tipo==="repintura");
        if(trios.length!==3)throw Error("Trio incompleto");
        if(trios.some(x=>x.original===alvo||x.hashes.includes(alvo)))break;
      }
    }
  }
}
