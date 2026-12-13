import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const [pasta, parcial] = process.argv.slice(2);
const ler = nome => readFileSync(join(pasta, nome), "utf8").trim().split("\n");
const log = nome => ler(nome+".log").map(JSON.parse);
const etapas = new Map(ler("etapas.tsv").map(l => l.split("\t").slice(1)));
const pendentes = [];
const feita = nome => {
  if (etapas.get(nome) === "0") return true;
  pendentes.push(nome);
  return false;
};
const total = { fluxo:{perfis:0,quadros:0}, r5:{perfis:0,quadros:0}, "seis-cortes":{perfis:0,quadros:0} };
const variantes = [];
if (feita("gpu")) {
  const [gpu] = log("gpu");
  assert.match(gpu.renderer,/ANGLE \(NVIDIA, Vulkan/);
  assert.deepEqual([gpu.canvas,gpu.raster,gpu.pixel],["enabled","enabled",[255,0,0,255]]);
}
if (feita("fisica")) {
  const linhas = ler("fisica.log");
  const i = linhas.findIndex(l=>l.endsWith("b340a53-v295.json"));
  assert(i>0);
  assert.deepEqual([linhas.slice(0,i),linhas.slice(i)].map(parte=>parte.filter(l=>l.startsWith("IGUAL")).length),[44,6]);
}
if (feita("checkpoint")) {
  const checkpoints = log("checkpoint");
  assert.equal(new Set(checkpoints.map(c=>c.caso)).size,6);
  for (const c of checkpoints) assert.deepEqual([c.bolinhas,c.passos,c.comparador],[30,300,"Object.is"]);
}
if (feita("a17")) {
  const a = log("a17").filter(c=>c.caso);
  const cps = a.filter(c=>c.caso==="reinicio" && c.ref==="26be235");
  assert.equal(cps.length,7);
  for (const cp of cps) {
    const controles = a.filter(c=>c.ref==="b340a53" && c.caso===cp.caso && c.pista===cp.pista && String(c.pontos)===String(cp.pontos));
    assert(controles.length>=2);
    assert.equal(cp.cenas[0].mundos,1);
    for (const ref of controles) {
      assert.equal(ref.cenas[0].mundos,2);
      for (const i of [0,1,2]) {
        const x = cp.cenas[i], y = ref.cenas[i];
        assert.deepEqual([x.camera,x.rgba,x.bolinhas,x.callbacks,x.erro],[y.camera,y.rgba,30,1,false]);
      }
    }
  }
}
let falhas = 0;
for (const perfil of ["rtx","software"]) {
  const etapa = "a18-"+perfil;
  if (!feita(etapa)) continue;
  const [gpu,...linhas] = log(etapa);
  assert.match(gpu.renderer,perfil==="rtx"?/ANGLE \(NVIDIA, Vulkan/:/SwiftShader/);
  assert.equal(linhas.length,16);
  for (const dpr of [1,2]) for (const caso of ["carga","montagem"]) {
    const grupo = linhas.filter(r=>r.dpr===dpr && r.caso===caso);
    assert.deepEqual(grupo.map(r=>r.ref),["b340a53","b340a53","dda352a","26be235"]);
    const [a,aa,antes,b] = grupo.map(r=>r.cenas);
    for (const cenas of [a,aa,antes,b]) {
      assert.equal(cenas.length,3);
      const {falha,mundos} = cenas[0];
      assert.deepEqual([falha.erro,falha.falhas,falha.mundos,mundos],[true,1,0,1]);
      assert(falha.texto.includes("A18 "+caso));
    }
    assert.deepEqual(b[0].camera,b[0].falha.camera);
    assert.notDeepEqual(antes[0].camera,a[0].camera);
    assert.notEqual(antes[0].rgba,a[0].rgba);
    for (const [i,q] of b.entries()) {
      assert.deepEqual([q.bolinhas,q.callbacks,q.erro],[30,1,false]);
      assert.match(q.rgba,/^[a-f0-9]{64}$/);
      for (const ref of [a,aa]) assert.deepEqual([q.camera,q.rgba],[ref[i].camera,ref[i].rgba]);
      falhas++;
    }
  }
}
for (const grupo of Object.keys(total)) for (const perfil of ["rtx","software"]) for (const dpr of [1,2]) for (const custo of [2,9]) {
  const etapa = grupo+"-"+perfil+"-dpr"+dpr+"-"+custo+"ms";
  if (!feita(etapa)) continue;
  const fluxo = grupo==="fluxo", r5 = grupo!=="seis-cortes", rtx = perfil==="rtx";
  const dados = log(etapa);
  const ambiente = dados.find(r=>["ambiente","perfil"].includes(r.tipo));
  assert.match(ambiente.renderer,rtx ? /ANGLE \(NVIDIA, Vulkan/ : /SwiftShader/);
  assert.equal(ambiente.canvas,rtx?"enabled":"disabled_software");
  assert.equal(ambiente.raster,ambiente.canvas);
  assert.equal(JSON.parse(ler(etapa+".err")[1])[0][1],"26be2356e633a677e910f89552a4dd84587f6538");
  assert.equal(ambiente.base,"b340a53");
  assert(!dados.some(r=>r.tipo==="erro"));
  if (r5 && rtx) assert.equal(ambiente.intervaloRTX,200);
  const chave = r=>r5?r.caso:r.caso.nome;
  for (const nome of ["sincrono","worker"]) {
    const provas = dados.filter(r=>r.tipo==="prova" && r.nome===nome);
    assert.equal(new Set(provas.map(chave)).size,fluxo?2:r5?15:2,etapa);
    assert.equal(provas.reduce((s,r)=>s+r.quadros,0),fluxo?64:r5?392:188,etapa);
    for (const p of provas) {
      assert.deepEqual([p.rgba,p.estados,p.worker,p.custo,r5?p.dpr:p.caso.dpr],[[],[],nome==="worker",custo,dpr]);
      const controles = dados.filter(r=>r.tipo==="controle" && chave(r)===chave(p));
      assert(controles.length>=2);
      assert.equal(p.quadrosB.length,p.quadros);
      for (const [i,h] of p.quadrosB.entries()) {
        assert(controles.some(c=>c.hashes[i]===h) || (i===0 && dados.some(c=>c.tipo==="controle-abertura" && chave(c)===chave(p) && c.hash===h)));
      }
      if (fluxo) {
        const fitas=dados.filter(c=>c.tipo==="fluxo" && p.caso.endsWith("/"+c.pista));
        const estado=({rgba,...resto})=>resto;
        const base=fitas.find(c=>c.id==="base").quadros;
        const alvo=fitas.find(c=>c.id===nome).quadros;
        assert.deepEqual(alvo.map(estado),base.map(estado));
        assert.equal(alvo.filter(q=>q.aberto).length,27);
        for(const q of alvo.filter(q=>q.aberto)) assert([q.camera.x,q.camera.y,q.camera.zoom].every(Number.isFinite));
        assert.deepEqual(alvo.map(q=>q.rgba),p.quadrosB);
      }
      if (p.variantes.length) variantes.push({etapa,nome,caso:chave(p),variantes:p.variantes});
      if (r5 && p.caso.startsWith("f52/")) assert.equal(p.intervaloReal??0,rtx?200:0);
      if (!r5) {
        const fitas = dados.filter(r=>r.tipo==="fita" && chave(r)===chave(p));
        const fita = fitas.find(r=>r.id===nome);
        assert.equal(fita.cortes.length,6);
        assert.equal(fita.cameras.length,93);
        assert.deepEqual(fita.cameras,fitas.find(r=>r.id==="base").cameras);
      }
      total[grupo].quadros+=p.quadros;
    }
    total[grupo].perfis++;
  }
}
if (feita("diagnostico")) {
  const dados=log("diagnostico");
  assert.equal(dados.length,28);
  const casos = versao => dados.filter(d=>d.versao===versao).map(d=>d.caso);
  assert.equal(new Set(casos("otimizado")).size,14);
  assert.deepEqual(casos("otimizado"),casos("original"));
}
if (feita("fria")) {
  const dados=log("fria");
  assert.equal(dados.length,12);
  for(const lado of [0,1,2]) {
    const provas=dados.filter(d=>d.lado===lado);
    assert.equal(provas.length,4);
    for(const {etapa,reentrar,falhar,depois,final,diagnostico,erros,pedidos} of provas) {
      assert.equal(final.preparos,falhar?0:lado===0 && reentrar?2:1);
      assert.equal(final.initRapier,Number(!falhar));
      assert.equal(final.inicializacoes,final.initRapier);
      if(etapa==="sair-durante-instanciacao") {
        assert.deepEqual([depois.initRapier,depois.preparos],[1,0]);
      } else {
        assert.deepEqual(erros,[]);
        assert.equal(pedidos,falhar ? 2 : 1);  // A sonda também importa o módulo após a resposta.
        assert.equal(depois.initRapier,Number(!falhar && (lado!==2 || reentrar)));
        assert.equal(depois.inicializacoes,depois.initRapier);
        assert.equal(depois.preparos,reentrar?(lado===0?2:1):0);
        if(falhar) assert.equal(diagnostico.hidden,lado!==0);
      }
    }
  }
}
console.log(JSON.stringify({total,falhas,variantes,pendentes},null,2));
if (!parcial) assert.deepEqual(pendentes,[]);
