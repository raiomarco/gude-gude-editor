import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {B,t,defs,fonte,montarFuncao} from './comum.mjs';
const L=await import(t+'/lados/blocos.js');
const log=x=>console.log(JSON.stringify(x));
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
let montagens=0,paredes=0,cameras=0,pontos=0;
function zoom(analise,nome) {
  const [a,b]=['base','zoom'].map(id=>montarFuncao('zoom',fonte(id,'zoom'),analise,null,B));
  const pts=analise.pista.pisos.flat(), xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  const caixa={x1:Math.min(...xs),x2:Math.max(...xs),y1:Math.min(...ys),y2:Math.max(...ys)};
  assert.deepEqual(b.fn.caixa(analise.pista),caixa);
  for(const [w,h] of [[1280,720],[1920,1080],[401,841]]) {
    globalThis.innerWidth=w;globalThis.innerHeight=h;
    assert(Object.is(a.fn.zoomDaPistaToda(),b.fn.zoomDaPistaToda()));
    assert(Object.is(a.fn.zoomMinimoDoTeste(),b.fn.zoomMinimoDoTeste()));
    const comparar=()=>{assert.deepEqual(a.cam,b.cam);cameras++};
    a.fn.verPistaToda();b.fn.verPistaToda();comparar();
    const enviar=(evento,i,x,y,deltaY)=>{for(const lado of [a,b])lado.ouvintes[evento]({pointerId:i,pointerType:'touch',clientX:x,clientY:y,deltaY,preventDefault(){},type:evento});comparar()};
    for(let i=0;i<48;i++) enviar('wheel',1,i*16,231,i<13||i>37?1:-1);
    enviar('pointerdown',1,40,42);enviar('pointerdown',2,120,124);
    for(let i=0;i<24;i++) enviar('pointermove',2,41+i*15,43+i*7);
    enviar('pointercancel',2);enviar('pointercancel',1);
  }
  log({nome,vertices:pts.length,caixa});
}
function hover(analise,def,nome) {
  const p=analise.pista, c=p.caixa;
  const rascunho={blocos:B.emSequencia(def.blocos)?B.encadear(def.blocos):def.blocos};
  const [a,b]=['base','hover'].map(id=>montarFuncao('hover',fonte(id,'hover'),analise,rascunho,B));
  let acertos=0,n=0;
  function ponto(x,y) {
    const esperado=a.fn(x,y), obtido=b.fn(x,y);
    assert.equal(obtido,esperado,nome+' '+[x,y,a.cam.zoom]);
    n++; if(esperado!==null)acertos++;
  }
  for(const z of [.02,.33,1,4]) {
    a.cam.zoom=b.cam.zoom=z;
    for(let i=0;i<=56;i++)for(let j=0;j<=42;j++)ponto(c.x1-80+(c.x2-c.x1+160)*i/56,c.y1-80+(c.y2-c.y1+160)*j/42);
    for(let i=0;i<p.paredes.length;i+=Math.max(1,Math.floor(p.paredes.length/120))){
      const [x,y,u,v]=p.paredes[i];
      for(const d of [0,12/z+9,12/z+9-1e-10,12/z+9+1e-10]) ponto((x+u)/2+d,(y+v)/2);
    }
    for(const b of [...p.botoes,...p.portas])for(let x=-80;x<=80;x+=2)for(let y=-80;y<=80;y+=2)ponto(b.centro[0]+x,b.centro[1]+y);
  }
  pontos+=n;log({nome,n,acertos});
}
for(const [nome,def] of Object.entries(defs)) {
  for(const quantas of [200,1000])for(const encontros of [true,false]){
    const montar=mod=>mod.montarPista(def,{quantas,encontros});
    const a=montar(B),b=montar(L);
    assert.deepEqual(a.pista.ladoDasParedes,b.pista.ladoDasParedes);
    delete a.pista.msDosEncontros;delete b.pista.msDosEncontros;
    assert.deepEqual(a,b);
    montagens++;paredes+=a.pista.paredes.length;
    log({nome,quantas,encontros,lados:a.pista.paredes.length,sha:sha(a.pista.ladoDasParedes)});
    if(quantas===1000&&encontros) { zoom(a,nome);hover(a,def,nome); }
  }
}
zoom({pista:{pisos:[]}},'vazia');
zoom({pista:{pisos:[[[-0,0],[0,-0]]]}},'zero');
const empate={pista:{blocos:[],paredes:[[257,0,257,40],[255,0,255,40]],blocoDaParede:[44,10]}};
for(const id of ['base','hover'])assert.equal(montarFuncao('hover',fonte(id,'hover'),empate,{blocos:[]},B).fn(256,20),44);
log({montagens,paredes,cameras,pontos,empate:true});
