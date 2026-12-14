import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const t=process.argv[2], ler=arq=>readFileSync(t+'/evidencias/'+arq,'utf8').trim().split('\n');
const etapas=new Map(ler('etapas.tsv').map(l=>l.split('\t').slice(1)));
const pendentes=[],variantes=[],fisica={},quadros={};
const feita=nome=>{if(etapas.get(nome)==='0')return true;pendentes.push(nome);return false};
const ids=['zoom','hover','lados','codificar'];
const nomes=ids.flatMap(id=>[id,id+'-worker']);
for(const id of ids){
  const nome='fisica-'+id;
  if(!feita(nome))continue;
  const a=ler(nome+'.log'),i=a.findIndex(l=>l.endsWith('b340a53-v295.json'));
  const iguais=l=>l.startsWith('IGUAL');
  fisica[id]=[a.slice(0,i),a.slice(i)].map(l=>l.filter(iguais).length);
  assert.deepEqual(fisica[id],[44,6]);
  assert.equal(a.filter(l=>l.startsWith('OK:')).length,6);
  if(id!=='zoom')assert.deepEqual(a.filter(iguais),ler('fisica-zoom.log').filter(iguais));
}
const cenas={};
for(const perfil of ['software','rtx'])for(const dpr of [1,2])for(const custo of [2,9]){
  for(const g of ['r5','fluxo','seis-cortes']){
    const etapa=g+'-'+perfil+'-dpr'+dpr+'-'+custo+'ms';
    if(!feita(etapa))continue;
    const dados=ler(etapa+'.log').map(JSON.parse),a=dados.find(d=>['ambiente','perfil'].includes(d.tipo));
    assert.match(a.renderer,perfil==='rtx'?/ANGLE \(NVIDIA, Vulkan/:/SwiftShader/i);
    assert.equal(a.canvas,perfil==='rtx'?'enabled':'disabled_software');
    assert.equal(a.base,'b340a53');
    assert(!dados.some(d=>d.tipo==='erro'));
    const chave=d=>g==='seis-cortes'?d.caso.nome:d.caso;
    for(const nome of g==='seis-cortes'?nomes:['zoom','hover','lados','lados-worker']){
      const provas=dados.filter(d=>d.tipo==='prova'&&d.nome===nome);
      const n=g==='fluxo'?2:g==='r5'?(nome.startsWith('lados')?19:7):(nome.startsWith('lados')?3:2);
      assert.equal(new Set(provas.map(chave)).size,n,etapa+' '+nome);
      assert.equal(provas.length,n);
      for(const p of provas){
        assert.deepEqual([p.rgba,p.estados,p.worker,p.custo,g==='seis-cortes'?p.caso.dpr:p.dpr],[[],[],nome.endsWith('-worker'),custo,dpr]);
        const controles=dados.filter(d=>d.tipo==='controle'&&chave(d)===chave(p));
        assert(controles.length>=2);
        assert.equal(p.quadrosB.length,p.quadros);
        for(const [i,h] of p.quadrosB.entries()){
          assert(controles.some(c=>c.hashes[i]===h)||(i===0&&dados.some(d=>d.tipo==='controle-abertura'&&chave(d)===chave(p)&&d.hash===h)));
        }
        if(p.variantes.length)variantes.push({etapa,nome,caso:chave(p),variantes:p.variantes});
        if(g==='fluxo'){
          const fluxo=id=>dados.find(d=>d.tipo==='fluxo'&&d.id===id&&p.caso.endsWith('/'+d.pista)).quadros;
          const estado=({rgba,...resto})=>resto;
          assert.deepEqual(fluxo(nome).map(estado),fluxo('base').map(estado));
          assert.equal(p.quadros,32);
          for(const q of fluxo(nome).filter(q=>q.aberto))assert([q.camera.x,q.camera.y,q.camera.zoom].every(Number.isFinite));
        }
        if(g==='seis-cortes'){
          const fita=id=>dados.find(d=>d.tipo==='fita'&&d.id===id&&chave(d)===chave(p));
          assert.equal(fita(nome).cortes.length,6);
          assert.equal(fita(nome).cameras.length,93);
          assert.deepEqual(fita(nome).cameras,fita('base').cameras);
          assert.equal(p.quadros,94);
        }
        const chaveCena=g+'/'+chave(p);
        if(g==='r5'&&cenas[chaveCena])assert.equal(cenas[chaveCena],p.quadros);
        cenas[chaveCena]=p.quadros;
        const q=quadros[nome]??={r5:0,fluxo:0,'seis-cortes':0};
        q[g]+=p.quadros;
      }
    }
  }
}
for(const nome of ['paridade','codigos','limite','ganho','confirmar'])feita(nome);
console.log(JSON.stringify({fisica,quadros,variantes,pendentes,cenas},null,2));
if(!process.argv[3])assert.deepEqual(pendentes,[]);
