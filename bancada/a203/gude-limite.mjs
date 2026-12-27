import {comChromium} from './gude-chromium.mjs';
import {salvar} from './gude-comum.mjs';
import assert from 'node:assert/strict';

function base(n,valida){
  const blocos=valida?[{tipo:'comeco',id:1,x:0,y:0,params:{giro:0,largura:400,corredor:160}},
    {tipo:'final',id:2,x:1580,y:0,params:{giro:0,corredor:160}}]:[];
  for(let i=blocos.length;i<n;i++)blocos.push({tipo:'bumper',id:i+1,x:4000+i%20*100,y:2000+Math.floor(i/20)*100,params:{raio:30,forca:10,giro:0}});
  return {nome:'Teste do limite',modo:'cima',autor:'Bancada',tema:'classico',blocos};
}
async function iniciar(page,d){
  await page.evaluate(d=>{
    ed.abrirDefinicao(d);
    document.getElementById('ed-atalhos').hidden=true;
    Object.assign(ed.cam,{x:0,y:-1300,zoom:0.5});
  },d);
  await page.waitForFunction(()=>document.getElementById('ed-tela').width>0);
}
async function arrastar(page,x,y,X,Y){
  await page.mouse.move(x,y);await page.mouse.down();
  await page.mouse.move(X,Y,{steps:5});await page.mouse.up();
}
const estado=page=>page.evaluate(()=>({n:ed.blocos.length,ids:ed.ids,erros:ed.erros.map(e=>e.texto),
  pares:ed.blocos.filter(b=>['botao','porta','portal','portal_saida'].includes(b.tipo)).map(b=>[b.tipo,b.params.numero,b.params.canal,b.x,b.y]),
  aviso:document.querySelector('.ed-recado:last-child')?.textContent}));
async function abrir(page,codigo){
  await page.reload();
  await page.fill('.ext-campo',codigo);await page.click('.ext-abrir button');
  await page.waitForSelector('#ed-tela');
  return page.evaluate(()=>ed.blocos.length);
}
async function gerar(page,lado,n){
  const r={};
  await page.click('#ed-testar');
  await page.waitForFunction(()=>!!ex.t.sim,{},{timeout:30000});
  r.testar=await page.evaluate(()=>ex.t.sim.pista.blocos.length);
  assert.equal(r.testar,n);
  if(lado!=='antiga'){
    await page.click('[data-velocidade="8"]');await page.click('#teste-largar');
    await page.waitForSelector('#teste-fim',{timeout:45000});
    r.fim=await page.innerText('#teste-fim');assert(r.fim.includes('Teste completo'));
  }
  await page.click('#teste-voltar');await page.click('#ed-salvar');
  await page.fill('#nomes-autor','Bancada');await page.click('#nomes-ok');
  r.erro=await page.textContent('#nomes-erro');
  const codigo=await page.inputValue('#codigo-texto');
  r.letras=codigo.length;
  if(n>200){
    assert.match(r.erro,/No máximo 200 blocos/);assert.equal(r.letras,0);
    await page.click('#nomes-voltar');
    await page.keyboard.press('Delete');
    r.apagou=await estado(page);
    assert.equal(r.apagou.n,199);
    await page.keyboard.press('Control+z');assert.equal((await estado(page)).n,201);
    await page.keyboard.press('Control+z');r.desfez=(await estado(page)).n;assert.equal(r.desfez,199);
    r.recuperada=await gerar(page,lado,199);
  }else{
    assert(r.letras>0);r.reabriu=await abrir(page,codigo);assert.equal(r.reabriu,n);
  }
  return r;
}
async function gesto(page,lado,valida,n){
  await iniciar(page,base(n,valida));
  await page.click('.ed-aba[data-grupo="Soltos"]');
  const b=page.locator('[data-tipo="botao"]').first();
  await b.scrollIntoViewIfNeeded();
  const {x,y,width,height}=await b.boundingBox();
  await arrastar(page,x+width/2,y+height/2,475,360);
  const antes=await estado(page);assert.equal(antes.n,n+2,JSON.stringify(antes));
  await arrastar(page,390,265,735,480);
  const selecao=await estado(page);assert.equal(selecao.ids.length,2,JSON.stringify(selecao));
  await page.keyboard.press('Control+d');
  const depois=await estado(page);
  const esperado=lado==='limite'&&n===197?199:n+4;
  assert.equal(depois.n,esperado,JSON.stringify(depois));
  const r={lado,valida,n,antes,selecao:selecao.ids,depois};
  if(!valida){
    for(const acao of ['ed-testar','ed-salvar']){
      await page.click('#'+acao);
      r[acao]=(await estado(page)).aviso;
    }
    await page.keyboard.press('Control+z');r.desfez=(await estado(page)).n;
    if(esperado===201)assert.equal(r.desfez,199);
  }else r.fluxo=await gerar(page,lado,esperado);
  return r;
}
await comChromium(async tomar=>{
  for(const lado of process.argv.slice(2))for(const [valida,n] of [[false,197],[true,197],...(lado==='limite'?[[true,196]]:[])]){
    const r=await tomar(lado,page=>gesto(page,lado,valida,n));
    console.log(JSON.stringify(r));salvar('limite',r);
  }
});
