import assert from "node:assert/strict";
import {readFileSync,existsSync,writeFileSync,readdirSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {conferirRGBA} from "./rgba.mjs";
import {fileURLToPath} from "node:url";
process.chdir(fileURLToPath(new URL("dados/",import.meta.url)));
const parcial=process.argv.includes("--parcial");
const ler=p=>readFileSync(p,"utf8").trim().split("\n");
const nomes=["direita"];
const rev=ler("mesclas.tsv").map(l=>l.split("\t"));
assert.deepEqual(rev,[["direita-297","217e8843b86090269f930c20d17d7315f36babda","worker-testar","7bf25bcb9138860082cd94c5825d9a6ac21dacce","01c770feb418f22d7fadfec369582a63c468250a"]]);
const ant=ler("base-negativo.log");
for(const n of nomes){
  const logs=ler("fisica-"+n+".log");
  assert.equal(logs.filter(x=>x.startsWith("IGUAL ")).length,59);
  assert.deepEqual(logs.filter(x=>x.startsWith("DIFERENTE")||x.startsWith("FALHOU")),ant);
  assert.equal(new Set(rev.filter(r=>r[0].startsWith(n+"-")).map(r=>r[2])).size,1);
}
const tabela=["serie\tcaso\tquadro\tsha256\tbase\ttomadas\tcandidatas"];
const totais={}, exclusivas=[], ausentes=[], porCaso={}, porPerfil={}, porPista={};
const repinturas=[], entradas=[], pasta="imagem/repinturas";
const arquivos=existsSync(pasta)?readdirSync(pasta):[];
function repintar(serie,k,i,h,estado,ambiente,alvos){
  const prefixo=[serie,k,i,h.slice(0,12)].join("_")+"_";
  let acertos=0,total=0,originais=0,fitasCompletas=0;
  for(const arq of arquivos.filter(a=>a.endsWith(".jsonl.gz")&&a.startsWith(prefixo))){
    const linhas=gunzipSync(readFileSync(pasta+"/"+arq)).toString().trim().split("\n").map(JSON.parse);
    for(const campo of ["renderer","base","canvas","raster","chromium"])assert.equal(linhas[0][campo],ambiente[campo]);
    const fitas=linhas.filter(x=>x.tipo==="fita");
    const trio=linhas.filter(x=>x.tipo==="repintura");
    assert.equal(trio.length,3);
    assert.equal(fitas.length,3);
    for(const f of fitas)assert(f.id==="base"&&!f.worker&&f.caso.nome===k);
    for(const q of trio){
      assert(q.caso.nome===k&&q.cfg.estado===estado&&q.estadoSHA256===estado);
      assert(q.cfg.imediata&&q.cfg.indice===i&&q.cfg.inicio===i&&q.cfg.alvo===h);
      assert.equal(q.hashes.length,trio[0].hashes.length);
      assert(q.hashes.length>0&&q.hashes.length<=q.cfg.repeticoes);
      for(let j=q.cfg.inicio;j<=i;j++){
        const {camera,passo}=q.entradas[j];
        assert.equal(passo,q.entradas[i].passo);
        assert.deepEqual([camera.x,camera.y,camera.zoom],fitas[0].cameras[j-1]);
      }
      total+=q.hashes.length;
      acertos+=q.hashes.filter(x=>x===h).length;
      fitasCompletas++;
      assert.match(q.original,/^[0-9a-f]{64}$/);
      if(q.original===h)originais++;
    }
  }
  if(fitasCompletas)repinturas.push([serie,k,i,h,acertos,total,originais,fitasCompletas]);
  return acertos+originais;
}
let series=0, controles=0, lotes=0;
for(const grupo of ["r5","cortes","f73"])for(const perfil of ["rtx","software"])for(const dpr of [1,2])for(const custo of [2,9])for(const worker of [0,1]){
  const serie=[grupo,perfil,dpr,custo,"w"+worker].join("-");
  const arq="imagem/"+serie+".jsonl.gz";
  if(parcial&&!existsSync(arq))continue;
  const linhas=gunzipSync(readFileSync(arq)).toString().trim().split("\n").map(JSON.parse);
  const casos=new Map();
  const ambiente=linhas[0];
  assert.equal(ambiente.tipo,grupo==="r5"?"perfil":"ambiente");
  assert(!linhas.some(x=>x.tipo==="erro"));
  const arvores=Object.fromEntries(nomes.map(n=>[n,rev.find(r=>r[0].startsWith(n+"-")&&r[2]==="worker-testar")[worker?4:1]]));
  for(const q of linhas){
    if(["ambiente","perfil"].includes(q.tipo)){
      assert.equal(q.chromium,"159.0.8154.6");
      assert.equal(q.limite??q.memory,"4294967296");
      assert.equal(q.cpus,perfil==="rtx"?"8-15":"16-23");
      assert.equal(q.base,"d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b");
      assert.deepEqual(q.arvores,arvores);
      assert.equal(q.canvas,perfil==="rtx"?"enabled":"disabled_software");
      assert.equal(q.raster,q.canvas);
      assert.match(q.renderer,perfil==="rtx"?/NVIDIA, Vulkan/:/SwiftShader/);
      continue;
    }
    if(!q.caso)continue;
    const k=q.caso.nome??q.caso;
    if(!casos.has(k))casos.set(k,[]);
    casos.get(k).push(q);
  }
  const [quantidade,soma]={r5:[26,null],cortes:[5,470],f73:[40,3340]}[grupo];
  assert.equal(casos.size,quantidade);
  let contagem=0;
  for(const [k,linhas] of casos){
    const filtrar=tipo=>linhas.filter(q=>q.tipo===tipo);
    const cc=filtrar("controle"), pp=filtrar("prova"), am=filtrar("amostra"), f=filtrar("fita");
    assert.deepEqual(pp.map(q=>q.nome),nomes);
    assert.deepEqual(am.map(q=>q.nome),nomes);
    assert([2,5,302,305].includes(cc.length));
    const quadros=cc[0].hashes.length;
    contagem+=quadros;
    controles+=cc.length;
    const extra=cc.length>5;
    if(extra)lotes++;
    const inicio=cc.length-(extra?300:0);
    const [lote]=filtrar("lote");
    const falta=am.some(q=>q.ausentes.length>0);
    assert.equal(filtrar("lote").length,falta?1:0);
    if(grupo!=="r5"&&falta)assert.equal(lote.quantidade,0);
    if(extra)assert(lote.paginas===3&&lote.quantidade===300&&lote.primeira===inicio+1);
    const novas=[];
    for(const completa of [false,true]){
      const complemento=pasta+"/"+serie+"_"+k+(completa?"_completas":"_entradas")+".jsonl.gz";
      if(!existsSync(complemento))continue;
      const dados=gunzipSync(readFileSync(complemento)).toString().trim().split("\n").map(JSON.parse);
      for(const campo of ["renderer","base","canvas","raster","chromium"])assert.equal(dados[0][campo],ambiente[campo]);
      const fitas=dados.filter(x=>x.tipo==="fita");
      assert.equal(fitas.length,300);
      for(const q of fitas){
        assert(q.id==="base"&&!q.worker&&q.porteira===!completa&&q.caso.nome===k&&q.custo===custo);
        assert.deepEqual(q.cameras,completa?f[0].cameras:f[0].cameras.slice(0,3));
        assert.deepEqual(q.cortes,completa?f[0].cortes:[]);
      }
      const tomadas=dados.filter(x=>x.tipo==="entrada");
      assert.equal(tomadas.length,300);
      for(const [j,q] of tomadas.entries()){
        assert.equal(q.trio,Math.floor(j/3));
        assert.equal(q.hashes.length,completa?quadros:4);
        assert.equal(q.estadoSHA256,completa?cc[0].estadoSHA256:lote.estadoPrefixo);
        novas.push(q);
      }
      controles+=tomadas.length;
      lotes++;
    }
    assert.equal(extra,grupo==="r5"&&falta);
    assert.equal(inicio,cc[0].hashes.some((h,i)=>cc[1].hashes[i]!==h)?5:2);
    if(grupo!=="r5"){
      assert.equal(f.length,cc.length+1);
      assert.equal(f.filter(x=>x.id==="base").length,cc.length);
      assert.equal(f.filter(x=>x.id==="direita").length,1);
      const p=f[0].caso.pista;
      assert(["cima4","tudo-caro","apocalipse","pecas-v25",...(grupo==="cortes"?["portal-bumper-v295"]:[])].includes(p));
      porPista[p]=(porPista[p]??0)+quadros;
      for(const q of f){
        assert.equal(q.custo,custo);
        const {w,h,queda}=q.caso;
        assert.equal(k,[p,queda?"queda":"normal",dpr,w+"x"+h].join("-"));
        assert((grupo==="cortes"?["1280x720"]:["1280x720","320x239","585x464","911x697","1920x1080"]).includes(w+"x"+h));
        assert.equal(quadros,grupo==="cortes"?94:queda?91:76);
        assert.equal(q.fases.length,q.cameras.length);
        if(grupo==="cortes"){
          assert(queda);
          assert.equal(new Set(q.cortes.map(c=>c.id)).size,6);
          for(const parte of ["seguindo","parada"]){
            const n=etapa=>q.fases.filter(([fase])=>fase.startsWith(parte+"/"+etapa)).length;
            assert.deepEqual([n("antes"),n("tremor"),n("queda")],[3,27,15]);
          }
        }else assert.equal(q.fases.filter(([fase])=>fase==="turbo de perto").length,12);
        assert.equal(q.caso.dpr,dpr);
        assert.equal(q.worker,q.id!=="base"&&!!worker);
        assert.equal(q.cameras.length,q.porteira?3:quadros-1);
        assert(q.cameras.every(cam=>cam.length===3&&cam.every(Number.isFinite)));
        assert.deepEqual(q.cameras,f[0].cameras.slice(0,q.cameras.length));
        if(q.porteira){assert(lote.porteira&&q.id==="base"&&!q.cortes.length);continue;}
        assert.deepEqual(q.cortes,f[0].cortes);
        assert.equal(q.cortes.length,grupo==="cortes"?6:q.caso.queda?4:0);
      }
    }else{
      assert(k.split("/").includes(String(custo)));
      if(k.startsWith("arena/"))assert.equal(quadros,57);
      const id=k.replace(new RegExp("/"+custo+"(?=/|$)"),"/ms");
      if(!porCaso[id])porCaso[id]={series:0,quadros:0};
      porCaso[id].series++;porCaso[id].quadros+=quadros;
    }
    for(const [j,q] of cc.entries()){
      assert.equal(q.tomada,j+1);
      const curto=lote?.porteira&&j>=inicio;
      assert.equal(q.hashes.length,curto?4:quadros);
      assert.equal(q.estadoSHA256,curto?lote.estadoPrefixo:cc[0].estadoSHA256);
    }
    for(const [j,q] of pp.entries()){
      assert.equal(q.custo,custo);
      assert.equal(q.worker,!!worker);
      assert.equal(q.controles,cc.length);
      assert.equal(q.quadros,quadros);
      assert.equal(am[j].quadrosB.length,quadros);
      for(const p of [q,am[j]])assert.equal(p.estadoSHA256,cc[0].estadoSHA256);
      const faltam=n=>am[j].quadrosB.flatMap((h,i)=>cc.slice(0,n).some(c=>c.hashes[i]===h)?[]:[i]);
      assert.deepEqual(am[j].ausentes,faltam(inicio));
      assert.deepEqual(q.rgba,faltam(cc.length));
      for(const i of am[j].ausentes)ausentes.push([serie,k,i,q.nome,am[j].quadrosB[i],cc.slice(inicio).filter(c=>c.hashes[i]===am[j].quadrosB[i]).length]);
      for(const i of q.rgba){
        const h=am[j].quadrosB[i];
        const vezes=novas.filter(x=>x.hashes[i]===h).length;
        const n=novas.filter(x=>x.hashes.length>i).length;
        if(n)entradas.push([serie,k,i,h,vezes,n]);
        if(!repintar(serie,k,i,h,q.estadoSHA256,ambiente,am[j].quadrosB)&&!vezes){
          if(!parcial)assert(n>=300||extra,"Faltam 300 controles em "+serie+" "+k+" "+i);
          exclusivas.push([serie,k,i,q.nome,h]);
        }
      }
    }
    for(let i=0;i<quadros;i++){
      const base=cc.concat(novas).filter(q=>q.hashes.length>i);
      const hashes=new Set([...base.map(q=>q.hashes[i]),...am.map(q=>q.quadrosB[i])]);
      for(const h of hashes){
        assert.match(h,/^[a-f0-9]{64}$/);
        if(hashes.size>1)tabela.push([serie,k,i,h,base.filter(q=>q.hashes[i]===h).length,base.length,am.filter(q=>q.quadrosB[i]===h).map(q=>q.nome).join(",")||"-"].join("\t"));
      }
    }
  }
  if(soma!==null)assert.equal(contagem,soma);
  totais[grupo]=(totais[grupo]??0)+contagem;
  porPerfil[serie]=contagem;
  series++;
}
if(!parcial){
  assert.equal(Object.keys(porCaso).length,26);
  for(const c of Object.values(porCaso))assert.equal(c.series,16);
  assert.equal(porCaso["arena/ms"].quadros,912);
  const hashes=conferirRGBA();
  const matriz=["serie\tcaso\tquadro\tporte\tsha256\tacertos300\tentradas\tacertosEntradas\trepinturas\tacertosRepinturas\tfitasExtras\tacertosFitas\texclusivo\tbytes"];
  for(const linha of ausentes){
    const [s,k,i,n,h]=linha;
    const mesmo=([serie,caso,quadro,hash])=>s===serie&&k===caso&&i===quadro&&h===hash;
    const [acertos=0,total=0,originais=0,fitas=0]=repinturas.find(mesmo)?.slice(4)??[];
    const [positivos=0,novas=0]=entradas.find(mesmo)?.slice(4)??[];
    const exclusiva=exclusivas.some(([a,b,c,d,e])=>mesmo([a,b,c,e])&&d===n);
    assert(acertos>0 || novas>=300 || s.startsWith("r5-"),"Sem repintura coincidente ou 300 controles em "+s+" "+k+" "+i);
    if(exclusiva)assert(hashes.has(h),"Sem RGBA da exclusiva "+h);
    matriz.push([...linha,novas,positivos,total,acertos,fitas,originais,+exclusiva,+hashes.has(h)].join("\t"));
  }
  writeFileSync("ausentes.tsv",matriz.join("\n")+"\n");
  writeFileSync("frequencias.tsv",tabela.join("\n")+"\n");
}
console.log(JSON.stringify({series,totais,porCaso,porPista,porPerfil,controles,lotes,ausentes,entradas,repinturas,exclusivas}));
if(exclusivas.length)process.exitCode=1;
