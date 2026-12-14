import {readFileSync,readdirSync} from 'node:fs'
import {loadavg} from 'node:os'
import assert from 'node:assert/strict'
const [t,modo]=process.argv.slice(2)
const B=await import(t+'/base/blocos.js')
const {montarPistaDaBancada}=await import(t+'/ref/bancada/pista.mjs')
const pistas=['canhoes-16','canhoes-198','tudo-caro','cima4']
const ler=nome=>readFileSync(t+'/'+nome+'/desenho.js','utf8')
function montar(nome,alvo) {
  const s=ler(nome)
  function trecho(a,b) {
    const i=s.indexOf(a),j=s.indexOf(b,i)
    assert(i>=0&&j>i,a)
    return s.slice(i,j)
  }
  const perto=trecho('const perto = (j,',';\n')+';'
  switch(alvo) {
    case 'canhao':
      return new Function((s.includes('function indiceDaPlataforma')?trecho('function indiceDaPlataforma','function desenharCanhao('):'')+
        'return function(d,c){'+trecho('const p = d.paleta, a = Math.atan2(c.dir','  const zc = 36')+
        'const nx=-c.dir[1],ny=c.dir[0];'+trecho('  if (!c.ateAsParedes2) {','  const cobre = (d.visual.larguraParede')+'return c.ateAsParedes2}')()
    case 'pouso':
      return new Function(perto+'const caminhoDosPisos=(ctx,p)=>p;return function(d,c){const ctx=null,w=640*0.62;'+
        trecho('function desenharPouso(d, ctx, c) {','  const m = (d.arte').split('{')[1]+
        trecho('  // (só no chão: recorta pelos pisos','  ctx.clip();').replace('caminhoDosPisos(ctx,','return caminhoDosPisos(ctx,')+'}')()
    case 'recorte':
      return new Function('const NADA=new Set();'+trecho('const RECORTE = ','// Roleta e canhão')+trecho('function recorteDaTela','// antesDasBolinhas')+'return recorteDaTela')()
    case 'quedas':
      return new Function('const DURACAO_DA_QUEDA=1.1;'+trecho('function desenharQuedas(','    if (q.frente === undefined)')+
        'ctx.push(q.id);}}return desenharQuedas')()
  }
}
const log=d=>console.log(JSON.stringify(d))
const alvos=['canhao','pouso','recorte','quedas']
const fns=Object.fromEntries(alvos.map(n=>[n,['base',n,'base'].map(l=>montar(l,n))]))
const caixa=q=>({x1:Math.min(...q.map(p=>p[0])),x2:Math.max(...q.map(p=>p[0])),y1:Math.min(...q.map(p=>p[1])),y2:Math.max(...q.map(p=>p[1]))})
const vis=i=>({x1:i%12*1024,x2:i%12*1024+1280,y1:400,y2:1120})
const sim={passos:1100,quedas:Array.from({length:1000},(_,id)=>({id,passo:id}))}
function comparar(d){
  const {pista:p}=d
  const [a,b]=fns.canhao
  let n=0
  for(const c of p.canhoes??[]){
    const antes=a(d,{...c}),depois=b(d,{...c})
    for (const k of ['fundo','meio','boca']) for (const i of [0,1]){
      assert(Object.is(antes[k][i],depois[k][i]));n++
    }
  }
  return n
}
const carga=()=>({load:loadavg()[0],kHz:+readFileSync('/sys/devices/system/cpu/cpu8/cpufreq/scaling_cur_freq','utf8')})
const espera=async()=>{while(loadavg()[0]>=10) await new Promise(r=>setTimeout(r,10000))}
if(modo==='sintaxe')process.exit(0)
if(modo==='paridade'){
  let seed=109
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  let n=0
  for(let i=0;i<1200;i++){
    const x=1e5*(rnd()-.5),y=1e5*(rnd()-.5),dir=[Math.cos(i),Math.sin(i)]
    const paredes=Array.from({length:128},(_,k)=>{
      const X=x+(rnd()-.5)*10000,Y=y+(rnd()-.5)*10000
      if (k%4===1) return [X,Y,X-dir[1]*100,Y+dir[0]*100+1e-9*(rnd()*6-3)]
      return [X,Y,X+300*rnd(),Y+300*rnd()]
    })
    for(const u of [5,5+1e-13,399.999999999,400,400.0000001])paredes.push([x-5,y+u,x+5,y+u])
    if(i%10===0) paredes.push([NaN,1,Infinity,0],[-1e15,4,1e15,600])
    const canhoes=[dir,[1,0],[0,1],[2,1]].map(dir=>({dir,de:[x,y]}))
    n+=comparar({pista:{paredes,canhoes}})
  }
  const d={},teste={passos:0,quedas:[]}
  let quadros=0
  for(let i=0;i<2000;i++){
    teste.passos+=Math.floor(rnd()*4)
    teste.quedas.push({id:i,passo:teste.passos})
    for(const f of [0,.125,1,0,-66,0]){
      const r=fns.quedas.slice(0,2).map(fn=>{const ids=[];fn(d,ids,teste,null,false,f);return ids})
      assert.deepEqual(...r);quadros++
    }
    if(i%500===499)teste.quedas=[]
  }
  log({n,quadros})
}
for(const pista of modo==='paridade'?[...new Set([...pistas,...Object.keys(B.PISTAS_OFICIAIS),...readdirSync(t+'/ref/bancada/pistas-estresse').filter(p=>p.endsWith('.json')).map(p=>p.slice(0,-5))])]:pistas){
  const p=montarPistaDaBancada(B,pista),canhoes=p.canhoes??[]
  const d={pista:p,pisos:p.pisos,caixasDosPisos:p.pisos.map(caixa),caixasDosObstaculos:(p.obstaculos??[]).map(caixa),pisosDoPouso:new WeakMap()}
  if(modo==='paridade'){
    const raios=comparar(d)
    for(const c of canhoes)for(let i=0;i<2;i++){
      const [a,b]=fns.pouso.map(fn=>fn(d,c))
      assert(a.length===b.length&&a.every((q,k)=>q===b[k]))
    }
    for(let i=0;i<240;i++){
      const [a,b]=fns.recorte.map(fn=>fn({...d},vis(i)))
      assert.deepEqual(a.postes,b.postes)
      assert.equal(a.perto(i*5,42,300),b.perto(i*5,42,300))
      assert.deepEqual([a.x1,a.x2,a.y1,a.y2,a.chave],[b.x1,b.x2,b.y1,b.y2,b.chave])
    }
    log({pista,paredes:p.paredes.length,pisos:p.pisos.length,canhoes:canhoes.length,raios})
    continue
  }
  for(const alvo of alvos){
    if(!canhoes.length&&['canhao','pouso'].includes(alvo))continue
    const medir=(fn,n)=>{
      let soma=0
      const ctx=[]
      const inicio=performance.now()
      for(let i=0;i<n;i++){
        if(alvo==='canhao'){
          d.indiceDaPlataforma=null
          for(const c of canhoes){c.ateAsParedes2=null;soma+=fn(d,c).boca[0]}
        }else if(alvo==='pouso')for(const c of canhoes)soma+=fn(d,c).length
        else if(alvo==='recorte')soma+=fn(d,vis(i)).postes.length
        else {fn(d,ctx,sim,null,false,0);fn(d,ctx,sim,null,true,0);soma+=ctx.length}
      }
      return {ms:(performance.now()-inicio)/n,soma}
    }
    const vezes=alvo==='canhao'?1:alvo==='quedas'?5000:alvo==='recorte'?200:200
    for(let j=-3;j<11;j++){
      await espera()
      const antes=carga(),amostras=[]
      for(const k of j%2?[0,1,2]:[2,1,0])amostras[k]=medir(fns[alvo][k],vezes)
      const depois=carga()
      assert(amostras.every(x=>Object.is(x.soma,amostras[0].soma)))
      const valido=antes.load<10&&depois.load<10
      log({pista,alvo,j,antes,depois,vezes,amostras,valido})
      if(!valido)j--
    }
  }
}
