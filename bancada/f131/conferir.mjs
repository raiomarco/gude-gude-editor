import assert from "node:assert/strict";
import {readFileSync,existsSync,writeFileSync,readdirSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {conferirRGBA} from "./rgba.mjs";
import {fileURLToPath} from "node:url";
process.chdir(fileURLToPath(new URL("dados/",import.meta.url)));
const parcial=process.argv.includes("--parcial");
const ler=p=>readFileSync(p,"utf8").trim().split("\n");
const integracoes={treze:"dc2188303e828646003a54c7c738f80a70c9353d",gosma:"f40f6e8bd0735df2fe32ab8da9b5064bae00fcbb"};
const resumo=["serie\tcasos\tquadros\tcontroles\tvariantesAA\tausentes\texclusivos"];
const tabela=["serie\tcaso\tquadro\tsha256\tbase\ttomadas\tcandidatas"];
const totais={}, exclusivas=[], ausentes=[];
const repinturas=[], entradas=[], pasta="imagem/repinturas";
const arquivos=existsSync(pasta)?readdirSync(pasta):[];
function repintar(serie,k,i,h,estado,ambiente,alvos){
  const prefixo=[serie,k,i,h.slice(0,12)].join("_")+"_";
  const primeira=[serie,k,1,alvos[1].slice(0,12)].join("_")+"_";
  let acertos=0,total=0,originais=0,fitasCompletas=0;
  for(const arq of arquivos.filter(a=>a.endsWith(".jsonl.gz")&&(a.startsWith(prefixo)||(i>1&&i<=3&&a.startsWith(primeira))))){
    const linhas=gunzipSync(readFileSync(pasta+"/"+arq)).toString().trim().split("\n").map(JSON.parse);
    for(const campo of ["renderer","base","canvas","raster","chromium"])assert.equal(linhas[0][campo],ambiente[campo]);
    const fitas=linhas.filter(x=>x.tipo==="fita");
    const trio=linhas.filter(x=>x.tipo==="repintura");
    assert.equal(trio.length,3);
    assert.equal(fitas.length,3);
    for(const f of fitas)assert(f.id==="base"&&!f.worker&&f.caso.nome===k);
    for(const q of trio){
      assert(q.caso.nome===k&&q.cfg.estado===estado&&q.estadoSHA256===estado);
      if(q.cfg.largada){
        assert.equal(q.cfg.indice,1);
        assert.equal(q.cfg.largada[i],h);
        assert.equal(q.cfg.alvo,alvos[1]);
        assert.equal(q.porteira.length,4);
        if(i>1){
          const {camera}=q.entradas[i];
          assert.deepEqual([camera.x,camera.y,camera.zoom],fitas[0].cameras[i-1]);
          fitasCompletas++;
          if(q.porteira[i]===h)originais++;
          continue;
        }
      }else assert(q.cfg.indice===i&&q.cfg.alvo===h);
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
      if(q.cfg.previa){
        assert.equal(q.anteriores.length,trio[0].anteriores.length);
        const {camera}=q.entradas[3];
        assert.deepEqual([camera.x,camera.y,camera.zoom],fitas[0].cameras[2]);
      }
      if(q.cfg.dupla){
        assert.equal(q.cfg.inicio,i-1);
        assert.equal(q.anteriores.length,q.hashes.length);
        assert(q.anteriores.every(h=>/^[0-9a-f]{64}$/.test(h)));
      }
      if(q.original===h)originais++;
    }
  }
  if(fitasCompletas)repinturas.push([serie,k,i,h,acertos,total,originais,fitasCompletas]);
  return acertos+originais;
}
let series=0, controles=0, lotes=0;
for(const [n,ref] of Object.entries(integracoes))for(const grupo of ["r5","cortes","f73","editor","canhoes","cortes198"])for(const perfil of ["rtx","software"])for(const dpr of [1,2])for(const custo of [2,9])for(const worker of [0,1]){
  if(grupo==="editor"&&worker)continue;
  const nomes=[n];
  const serie=[n,grupo,perfil,dpr,custo,"w"+worker].join("-");
  const arq="imagem/"+serie+".jsonl.gz";
  if((parcial||n==="gosma")&&!existsSync(arq))continue;
  const linhas=gunzipSync(readFileSync(arq)).toString().trim().split("\n").map(JSON.parse);
  const casos=new Map();
  const ambiente=linhas[0];
  const arvores={[n]:ref};
  const antes=[controles,ausentes.length,exclusivas.length];let variantes=0;
  for(const q of linhas){
    if(["ambiente","perfil"].includes(q.tipo)){
      assert.equal(q.base,"d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b");
      assert.deepEqual(q.arvores,arvores);
      assert.equal(q.canvas,perfil==="rtx"?"enabled":"disabled_software");
      assert.equal(q.raster,q.canvas);
      assert.match(q.renderer,perfil==="rtx"?/NVIDIA, Vulkan/:/SwiftShader/);
      continue;
    }
    assert.notEqual(q.tipo,"erro");if(!q.caso)continue;
    const k=q.caso.nome??q.caso;
    if(!casos.has(k))casos.set(k,[]);
    casos.get(k).push(q);
  }
  const [quantidade,soma]={r5:[1,57],cortes:[3,282],f73:[20,1670],editor:[1,46],canhoes:[2,167],cortes198:[1,94]}[grupo];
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
    assert.equal(filtrar("lote").length,extra?1:0);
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
    assert.equal(extra,am.some(q=>q.ausentes.length>0));
    assert.equal(inicio,cc[0].hashes.some((h,i)=>cc[1].hashes[i]!==h)?5:2);
    if(!["editor","r5"].includes(grupo)){
      assert.equal(f.length,cc.length+1);
      for(const q of f){
        assert.equal(q.caso.dpr,dpr);
        assert.equal(q.worker,q.id!=="base"&&!!worker);
        assert.equal(q.cameras.length,q.porteira?3:quadros-1);
        assert(q.cameras.every(cam=>cam.length===3&&cam.every(Number.isFinite)));
        assert.deepEqual(q.cameras,f[0].cameras.slice(0,q.cameras.length));
        if(q.porteira){assert(lote.porteira&&q.id==="base"&&!q.cortes.length);continue;}
        assert.deepEqual(q.cortes,f[0].cortes);
        assert.equal(q.cortes.length,grupo.startsWith("cortes")?6:q.caso.queda?4:0);
      }
    }else assert.equal(k,(grupo==="editor"?"choques/":"arena/")+custo);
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
        if(!repintar(serie,k,i,h,q.estadoSHA256,ambiente,am[j].quadrosB)&&!vezes)exclusivas.push([serie,k,i,q.nome,h]);
      }
    }
    for(let i=0;i<quadros;i++){
      const base=cc.concat(novas).filter(q=>q.hashes.length>i);
      if(new Set(base.map(q=>q.hashes[i])).size>1)variantes++;
      const hashes=new Set([...base.map(q=>q.hashes[i]),...am.map(q=>q.quadrosB[i])]);
      for(const h of hashes){
        assert.match(h,/^[a-f0-9]{64}$/);
        if(hashes.size>1)tabela.push([serie,k,i,h,base.filter(q=>q.hashes[i]===h).length,base.length,am.filter(q=>q.quadrosB[i]===h).map(q=>q.nome).join(",")].join("\t"));
      }
    }
  }
  assert.equal(contagem,soma);
  totais[n+"-"+grupo]=(totais[n+"-"+grupo]??0)+soma;
  resumo.push([serie,casos.size,soma,controles-antes[0],variantes,ausentes.length-antes[1],exclusivas.length-antes[2]].join("\t"));
  series++;
}
if(!parcial){
  writeFileSync("imagem.tsv",resumo.join("\n")+"\n");
  const hashes=existsSync("imagem/rgba/indice.tsv")?conferirRGBA():new Set();
  const matriz=["serie\tcaso\tquadro\tporte\tsha256\tacertos300\tentradas\tacertosEntradas\trepinturas\tacertosRepinturas\tfitasExtras\tacertosFitas\texclusivo\tbytes"];
  for(const linha of ausentes){
    const [s,k,i,n,h]=linha;
    const mesmo=([serie,caso,quadro,hash])=>s===serie&&k===caso&&i===quadro&&h===hash;
    const [acertos=0,total=0,originais=0,fitas=0]=repinturas.find(mesmo)?.slice(4)??[];
    const [positivos=0,novas=0]=entradas.find(mesmo)?.slice(4)??[];
    const exclusiva=exclusivas.some(([a,b,c,d,e])=>mesmo([a,b,c,e])&&d===n);
    if(exclusiva)assert(hashes.has(h),"Sem RGBA da exclusiva "+h);
    matriz.push([...linha,novas,positivos,total,acertos,fitas,originais,+exclusiva,+hashes.has(h)].join("\t"));
  }
  writeFileSync("ausentes.tsv",matriz.join("\n")+"\n");
  writeFileSync("frequencias.tsv",tabela.join("\n")+"\n");
}
console.log(JSON.stringify({series,totais,controles,lotes,ausentes,entradas,repinturas,exclusivas}));
if(exclusivas.length)process.exitCode=1;
