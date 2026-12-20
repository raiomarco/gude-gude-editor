// Conferência da F109b restrita a um porte e às fitas da F117b.
import assert from "node:assert/strict";
import {existsSync, readFileSync, readdirSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {conferirRGBA} from "./rgba.mjs";
import {fileURLToPath} from "node:url";
process.chdir(fileURLToPath(new URL("dados/imagem/",import.meta.url)));
const parcial=process.argv.includes("--parcial");
const base="d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b";
const arvores=["5ac40eed7f1a52b821cb0caffe66e38663b00f9c","7373b20f76d017dc3af1e3e06f0637083fd782c5"];
const pistas={"canhoes-198":198,"tudo-caro":18,cima4:7};
const zoom=[.49,.76,1.15,1.6,1.15,.76,.49,.25,.13,.04];
const sha=/^[a-f0-9]{64}$/;
const variacoes=["serie\tpista\tindice\tsha256\tbase\ttomadas\tcores"];
const falhas=[], recuperados=[], imagens=new Set(), obrigatorias=new Set();
const sondas=new Map();
for(const arq of (existsSync("../sonda")?readdirSync("../sonda"):[])){
  const [amb,...linhas]=gunzipSync(readFileSync("../sonda/"+arq)).toString().trim().split("\n").map(JSON.parse);
  assert.equal(linhas.filter(q=>q.tipo==="repintura").length,3);
  assert.equal(linhas.filter(q=>q.tipo==="fita").length,3);
  sondas.set(arq,{amb,linhas});
}
let series=0, casos=0, comparacoes=0, tomadas=0, claroes=0, cortes=0, lotes=0;
function cobertura(f){
  assert.equal(f.canhoes,pistas[f.caso.pista]);
  assert.equal(f.cameras.length,103);
  assert.equal(f.fases.length,103);
  assert.equal(f.claroes.length,103);
  assert.equal(f.cortes.length,6);
  assert.equal(new Set(f.cortes.map(c=>c.id)).size,6);
  for(const [j,z] of zoom.entries()){
    const i=j+3;
    assert.equal(f.fases[i][0],"disparo e zoom");
    assert.deepEqual(f.cameras[i],[f.alvo[0]+2.4375,f.alvo[1]-1.0625,z]);
    if(j<8)assert(Number.isFinite(f.claroes[i])&&Math.floor(f.claroes[i])===j);
    else assert.equal(f.claroes[i],null);
  }
  for(const [j,c] of f.cortes.entries()){
    const fase=j<3?"seguindo":"parada", i=13+j*15;
    assert.equal(f.fases[i][0],fase+"/antes");
    for(let n=0;n<9;n++){
      const [s,t]=f.fases[i+1+n];
      assert.equal(s,fase+"/tremor/"+["início","meio","fim"][Math.floor(n/3)]);
      assert.equal(t[0].id,c.id);
    }
    for(let n=10;n<15;n++)assert.deepEqual(f.fases[i+n],[fase+"/queda",[]]);
    if(j>=3)for(let n=2;n<15;n++)assert.deepEqual(f.cameras[i+n],f.cameras[i+1]);
  }
}
for(const perfil of ["rtx","software"])for(const dpr of [1,2])
for(const custo of [2,9])for(const w of [0,1]){
  const serie="cortes-"+perfil+"-"+dpr+"-"+custo+"-w"+w, arquivo=serie+".jsonl.gz";
  if(parcial&&!existsSync(arquivo))continue;
  const [amb,...linhas]=gunzipSync(readFileSync(arquivo)).toString().trim().split("\n").map(JSON.parse);
  assert.equal(amb.tipo,"ambiente");
  assert.equal(amb.base,base);
  assert.deepEqual(amb.arvores,{cores:arvores[w]});
  assert.equal(amb.canvas,perfil==="rtx"?"enabled":"disabled_software");
  assert.equal(amb.raster,amb.canvas);
  assert.equal(amb.chromium,"159.0.8154.6");
  assert.equal(amb.memory,"4294967296");
  assert.match(amb.renderer,perfil==="rtx"?/NVIDIA, Vulkan.*RTX/:/SwiftShader/);
  assert(linhas.every(q=>q.tipo!=="erro"&&q.caso?.pista in pistas&&q.perfil===amb.perfil));
  series++;
  for(const pista of Object.keys(pistas)){
    const qs=linhas.filter(q=>q.caso.pista===pista), filtrar=tipo=>qs.filter(q=>q.tipo===tipo);
    for(const q of qs){
      assert.deepEqual(q.caso,{pista,queda:true,dpr,nome:pista+"-queda-"+dpr+"-1280x720",w:1280,h:720});
      assert.equal(q.custo,custo);
    }
    const cc=filtrar("controle"), fitas=filtrar("fita"), am=filtrar("amostra"), pp=filtrar("prova");
    assert.equal(am.length,1); assert.equal(pp.length,1);
    const [a]=am,[p]=pp,[lote]=filtrar("lote");
    assert.equal(fitas.length,cc.length+1);
    assert.equal(fitas.filter(f=>f.id==="cores").length,1);
    const inicial=cc[0].hashes.some((h,i)=>cc[1].hashes[i]!==h)?5:2;
    assert.equal(cc.length,inicial+(lote?300:0));
    if(lote){
      if(lote.zoom)assert(!lote.porteira&&a.ausentes.every(i=>i<=13));
      assert(lote.paginas===3&&lote.quantidade===300&&lote.primeira===inicial+1);
      assert.equal(lote.porteira,a.ausentes.every(i=>i<=3));
      lotes++;
    }
    assert.equal(filtrar("lote").length,a.ausentes.length?1:0);
    const ref=fitas.find(f=>f.id==="cores");
    assert(!ref.porteira);
    cobertura(ref);
    for(const f of fitas){
      assert(["base","cores"].includes(f.id));
      assert.equal(f.worker,f.id==="cores"&&!!w);
      assert.deepEqual(f.abertura,ref.abertura);
      assert(f.cameras.every(c=>c.length===3&&c.every(Number.isFinite)));
      for(const key of ["cameras","fases","claroes"])assert.deepEqual(f[key],ref[key].slice(0,f.porteira==="zoom"?13:f.porteira?3:103));
      assert.deepEqual(f.cortes,f.porteira?[]:ref.cortes);
      if(!f.porteira){assert.equal(f.canhoes,ref.canhoes); assert.deepEqual(f.alvo,ref.alvo);}
    }
    assert.equal(fitas.filter(f=>f.porteira).length,(lote?.porteira||lote?.zoom)?300:0);
    for(const [j,c] of cc.entries()){
      const curta=(lote?.porteira||lote?.zoom)&&j>=inicial;
      assert.equal(c.tomada,j+1);
      assert.equal(c.hashes.length,curta?(lote.zoom?14:4):104);
      assert.equal(c.estadoSHA256,curta?lote.estadoPrefixo:cc[0].estadoSHA256);
      assert(c.hashes.every(h=>sha.test(h)));
    }
    for(const q of [p,a]){
      assert.equal(q.nome,"cores"); assert.equal(q.worker,!!w);
      assert.match(q.estadoSHA256,sha); assert.equal(q.estadoSHA256,cc[0].estadoSHA256);
    }
    assert.equal(p.controles,cc.length);assert.equal(p.quadros,104);assert.equal(a.quadrosB.length,104);
    const faltam=n=>a.quadrosB.flatMap((h,i)=>cc.slice(0,n).some(c=>c.hashes[i]===h)?[]:[i]);
    assert.deepEqual(a.ausentes,faltam(inicial));assert.deepEqual(p.rgba,faltam(cc.length));
    for(const [i,h] of a.quadrosB.entries()){
      assert.match(h,sha);
      const hashes=cc.map(c=>c.hashes[i]).filter(Boolean), distintos=new Set([...hashes,h]);
      if(distintos.size>1)for(const d of distintos){
        imagens.add(d);
        // O trio inicial salva todos os RGBA se divergir. Os trios extras
        // salvam apenas variantes que diferem da primeira tomada da base.
        if(d!==cc[0].hashes[i]||new Set([cc[0].hashes[i],cc[1].hashes[i],h]).size>1)obrigatorias.add(d);
        variacoes.push([serie,pista,i,d,hashes.filter(x=>x===d).length,hashes.length,Number(h===d)].join("\t"));
      }
      if(a.ausentes.includes(i)){
        const acertos=hashes.slice(inicial).filter(x=>x===h).length;
        const item={serie,pista,i,h,acertos,base:hashes.length};
        let total=0, repetidas=0, extras=0, originais=0;
        for(const [arq,sonda] of sondas){
          if(!arq.startsWith(serie+"-"+pista+"-"))continue;
          for(const key of ["base","renderer","chromium","canvas","raster","arvores"])assert.deepEqual(sonda.amb[key],amb[key]);
          for(const q of sonda.linhas){
            assert.equal(q.custo,custo);
            assert.equal(q.caso.nome,p.caso.nome);
            if(q.tipo==="fita"){
              assert.equal(q.id,"base");assert(!q.worker);
              for(const k of ["cameras","fases","cortes","claroes","abertura"])assert.deepEqual(q[k],ref[k]);
              continue;
            }
            assert.equal(q.tipo,"repintura");
            const k=q.cfg.indice, e=q.entradas[k];
            assert.equal(q.estadoSHA256,a.estadoSHA256);
            assert.equal(q.cfg.estado,a.estadoSHA256);
            assert.equal(q.cfg.alvo,a.quadrosB[k]);
            assert.equal(q.cfg.inicio,k); assert(q.cfg.imediata);
            assert.deepEqual([e.camera.x,e.camera.y,e.camera.zoom],ref.cameras[k-1]);
            assert.deepEqual([e.w,e.h,e.dpr],[1280*dpr,720*dpr,dpr]);
            assert(q.hashes.length>0&&q.hashes.length<=q.cfg.repeticoes&&q.hashes.every(x=>sha.test(x)));
            assert.equal(q.originais.length,104);assert.equal(q.original,q.originais[k]);
            if(k===i){
              total+=q.hashes.length;
              repetidas+=q.hashes.filter(x=>x===h).length;
            }
            extras++;originais+=Number(q.originais[i]===h);
          }
          sonda.validada=true;
        }
        if(extras)Object.assign(item,{repinturas:total,acertosRepintura:repetidas,fitasExtras:extras,acertosExtras:originais});
        (acertos||repetidas||originais?recuperados:falhas).push(item);
      }
    }
    casos++; tomadas+=cc.length; comparacoes+=p.quadros; cortes+=ref.cortes.length; claroes+=ref.claroes.filter(x=>x!==null).length;
  }
}
if(!parcial){
  assert.equal(series,16);assert.equal(comparacoes,4992);
  const salvas=conferirRGBA();
  for(const h of salvas)assert(imagens.has(h),h);
  for(const h of obrigatorias)assert(salvas.has(h),h);
  for(const [arq,s] of sondas)assert(s.validada,arq);
}
if(process.argv.includes("--tabela"))console.log(variacoes.join("\n"));
else console.log(JSON.stringify({series,casos,comparacoes,tomadas,cortes,claroes,lotes,variantes:imagens.size,recuperados,falhas},null,2));
if(falhas.length)process.exitCode=1;
