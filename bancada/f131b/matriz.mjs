const anterior=candDir.endsWith('/anterior')
const isolado=anterior||candDir.endsWith('/recorte')
let worker=0
async function edicoes(){
  const ed=editorDeCima, dados=[]
  let s=131297
  const sort=n=>(s=(Math.imul(s,1664525)+1013904223)>>>0)%n
  const hash=async x=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(x,(_,v)=>Object.is(v,-0)?'-0':v)))).toHex()
  document.querySelector('#ed-ima').checked=true
  const bs=ed.rascunho.blocos
  for(let i=0;i<40;i++){
    const b=bs[sort(bs.length)]
    b.x+=1+sort(26)
    b.y-=1+sort(17)
    if(i%3===0)b.params.giro+=15
    ed.reanalisar()
    ed.cam.zoom=[0.1,0.35,0.8,1][i%4]
    const ima=ed.imaPara(new Set([b.id]))
    const extras=ed.analise.choques.length&&ed.analise.choques[0].par?{
      semContorno:ed.analise.choques.filter(q=>!q.contorno).length,
      materializado:await hash(ed.analise.choques.map(({par,...q})=>({...q,contorno:q.contorno??f138.contornoDeGosma(q.pontos,...q.centro,q.a.bloco*7+q.b.bloco)})))
    }:{}
    dados.push({...extras,id:b.id,avisos:await hash(ed.analise.avisos),choques:await hash(ed.analise.choques),ima:await hash(ima),encaixe:!!ima,n:ed.analise.choques.length,avisosN:ed.analise.avisos.length})
  }
  return dados
}
async function testar({def,usar,checkpoint}){
  const t=testeDoEditor, $=q=>document.querySelector(q)
  const esperar=async f=>{for(let i=0;i<6000;i++){
    if(t.erro)throw Error($('#teste-situacao').textContent)
    if(f())return
    await new Promise(r=>setTimeout(r,10))
  }throw Error('Tempo excedido no Testar')}
  $('#editor').hidden=true
  $('#teste-quantas').value=200
  def.checkpoints=checkpoint?[checkpoint]:[]
  window.__f138Now=2000
  const erro=bTeste.aoTestar(def,()=>{})
  if(erro)throw Error(erro)
  await esperar(()=>t.sim&&!$('#teste-largar').disabled)
  if(!!t.motor!==usar||t.sim.bolinhas.length!==(checkpoint?30:200)||t.comeco!==(checkpoint?0:-1))throw Error('Motor ou checkpoint')
  const fotos={}
  async function foto(nome,modo,dt){
    $('[data-modo="'+modo+'"]').click()
    await bTeste.quadro(window.__f138Now+=dt)
    if(t.erro||t.modo!==modo||modo==='3d'&&!t.desenho)throw Error('Falha em '+nome)
    const c=$('#teste-tela'), rgba=c.getContext('2d').getImageData(0,0,c.width,c.height).data
    if(!rgba.some(x=>x))throw Error('Canvas vazio')
    fotos[nome]={hash:new Uint8Array(await crypto.subtle.digest('SHA-256',rgba)).toHex(),cam:{...t.cam},passo:t.sim.passos,largou:t.sim.largou,n:t.sim.bolinhas.length}
  }
  const p=checkpoint?'checkpoint':'inicio'
  await foto(p+'-2d','simples',17)
  await foto(p+'-3d','3d',17)
  $('#teste-largar').click()
  await esperar(()=>t.sim.largou)
  await foto(p+'-largada-3d','3d',34)
  await foto(p+'-largada-2d','simples',17)
  if(!t.sim.passos)throw Error('Sem avanço')
  $('#teste-voltar').click()
  return fotos
}
async function tomar(perfil,dpr,lado,id,t){
 const {browser,page,erros,renderer,canvas}=await abrirPagina(perfil,dpr,lado,true)
 try{
  const def=await definicaoPista(page,id)
  const info=await page.evaluate(prepararPista,def)
  const fotos={}
  const foto=async nome=>fotos[nome]=await page.evaluate(capturarQuadroAtual,1200)
  await foto('abrir')
  if(isolado){
   for(const c of casosDaPista(id,info).filter(c=>/^z0.35_|^z0.8_borda|^z4_centrada_todos/.test(c.nome)))
     fotos[c.nome]=await page.evaluate(desenharECapturar,c)
   if(id==='canhoes-198'){
    def.blocos[1].id=def.blocos[0].id
    await page.evaluate(prepararPista,def)
    const [b,c]=await page.evaluate(()=>editorDeCima.analise.pista.blocos.slice(0,2).map(b=>({id:b.id,caixa:b.caixa})))
    assert.equal(b.id,c.id);assert.notDeepEqual(b.caixa,c.caixa)
    const x=(b.caixa.x1+b.caixa.x2)/2,y=(b.caixa.y1+b.caixa.y2)/2
    for(const sel of [[],[b.id]])fotos['duplicado-'+sel.length]=await page.evaluate(desenharECapturar,{x,y,zoom:0.5,sel})
    if(!anterior)assert.notEqual(fotos['duplicado-0'].hash,fotos['duplicado-1'].hash)
   }
  }else{
   const {x,y,w,h}=info.telaCss, mx=x+w/2,my=y+h/2
   await page.mouse.move(mx,my)
   await page.mouse.down({button:'right'})
   await page.mouse.move(mx+55,my-30,{steps:3})
   await foto('pan');assert.equal(fotos.pan.arrasteTipo,'camera')
   await page.mouse.up({button:'right'})
   await page.evaluate(()=>{document.querySelector('#ed-tela').dispatchEvent(new WheelEvent('wheel',{deltaY:-230,clientX:520,clientY:300}));for(let i=1;i<=7;i++)f138.quadro(1200+50*i)})
   await page.waitForFunction(z=>editorDeCima.cam.zoom!==z,fotos.pan.cam.zoom,{polling:20,timeout:3000})
   await foto('zoom')
   await page.keyboard.press('Control+a')
   assert.equal(await page.evaluate(()=>editorDeCima.marcados.size),info.blocosIds.length)
   await foto('ctrl-a')
   await page.evaluate(desenharECapturar,{x:info.pontoBloco[0],y:info.pontoBloco[1],zoom:0.35,sel:[]})
   await page.mouse.move(mx,my);await page.mouse.down()
   await page.mouse.move(mx+36,my+22,{steps:3})
   await foto('arrasto');assert.equal(fotos.arrasto.arrasteTipo,'mover')
   await page.mouse.up()
   await page.evaluate(prepararPista,def)
   for(let i=1;i<=2;i++){
    const tema=await page.evaluate(()=>{
     const ed=editorDeCima,antes=ed.rascunho.tema
     if(document.querySelector('#ed-temas').hidden)document.querySelector('#ed-tema').click()
     document.querySelector('#ed-temas button:not(.escolhido):enabled').click()
     if(ed.rascunho.tema===antes)throw Error('Tema inalterado')
     return ed.rascunho.tema
    })
    await foto('tema-'+i+'-'+tema)
   }
   if(t===1&&!worker&&perfil==='software'&&dpr===1){
    await page.evaluate(prepararPista,def)
    console.log(JSON.stringify({tipo:'edicoes',id,lado,dados:await page.evaluate(edicoes)}))
   }
   for(const checkpoint of [null,info.pontoBloco])
    Object.assign(fotos,await page.evaluate(testar,{def,usar:lado==='B'&&!!worker,checkpoint}))
  }
  assert.deepEqual(erros,[])
  console.log(JSON.stringify({tipo:'imagem',id,perfil,dpr,lado,worker,t,renderer,canvas,fotos}))
 }finally{await browser.close()}
}
try{
 const feitos=new Set()
 const arquivo=process.env.a+'/dados/'+(anterior?'anterior':isolado?'recorte':'vinte')+'.jsonl'
 for(const l of readFileSync(arquivo,'utf8').split('\n').filter(Boolean)){
   const r=JSON.parse(l)
   if(r.tipo==='imagem')feitos.add([r.perfil,r.dpr,r.worker,r.id,r.t,r.lado].join())
 }
 for(const perfil of ['software','rtx'])for(const dpr of (isolado?[1]:[1,2]))for(worker of (isolado?[0]:[0,1]))
 for(const id of PISTAS.slice(0,3))for(let t=1;t<=5;t++)for(const lado of t%2?['A','B']:['B','A']){
  if(anterior&&(id!=='canhoes-198'||t!==1||lado==='A'))continue
  if(worker&&lado==="A")continue
  if(feitos.has([perfil,dpr,worker,id,t,lado].join()))continue
  console.error(new Date(),perfil,dpr,worker,id,t,lado)
  for(let tentativa=1;;tentativa++){
   try{await tomar(perfil,dpr,lado,id,t);break}
   catch(e){
    if(tentativa>=4||!String(e).match(/waitForFunction: Timeout|Failed to launch|browserType.launch|page.goto: Timeout/))throw e
    console.error('Falha de inicialização',tentativa,String(e).slice(0,180))
    await esperar(5000)
   }
  }
 }
}finally{server.close()}
