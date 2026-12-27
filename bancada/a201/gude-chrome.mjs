import {readFileSync,existsSync,writeFileSync} from "node:fs";
import {extname,resolve} from "node:path";
import assert from "node:assert/strict";
import {pista,serie,gravar,carga,ponto} from "./gude-comum.mjs";
import * as B from "../../.gude-a201/pura/blocos.js";
import {arrasto} from "./gude-arrasto.mjs";
import {medir} from "./gude-pagina.mjs";
const {chromium}=await import(process.env.PLAYWRIGHT_CORE);
const [modo="acoes",...ids]=process.argv.slice(2);
const desenho=["bordaPorQuadro","riscosPorQuadro","ajustarLimiteDeLadrilhos","desenharLadrilhos","pintarLadrilho","turboNoChao","pintarTurboNoChao","desenharFreios","pisadasNoPiche","bolhasDaPoca","desenharBarreiras","desenharFreiosSimples","desenharBarreirasSimples"];
const sonda=(s,nomes)=>nomes.filter(f=>s.includes("function "+f+"(")).map(f=>`{
 const original=${f}; ${f}=function(...args){
 const t=performance.now();const ret=original(...args);
 const obj=window.conta; if(obj){obj.${f}=(obj.${f}||0)+performance.now()-t;obj.n_${f}=(obj.n_${f}||0)+1}
 return ret}}\n`).join("");
function instrumentar(nome,s){
  if(nome==="editor.js")s+=arrasto+`
window.ed={abrirDefinicao,quadro,gerarCodigo,get cam(){return cam},get def(){return rascunho},
  dupla(){marcados=new Set(rascunho.blocos.filter(b=>ehBotao(b)||ehPorta(b)).map(b=>b.id));duplicar();}};
`;
  if(nome==="externo.js"){
    s+=`
window.ex={carregarRapier,aoTestar,recomecar,desenharQuadroDoTeste,escolherModoDoTeste,sairDoTeste,gerarCodigo,passo,largar,
  get t(){return teste},tela,vel:v=>velocidadeNoTeste(v),conferir:s=>conferirTesteCompleto(s),
  trava:p=>faltaTestar(p,()=>{}),liberar:p=>pistasTestadas.add(assinaturaDaPista(p))};
`;
    if(modo==="perfil")s+=sonda(s,["conferirTesteCompleto","desenharSimples"]);
  }
  if(modo==="editor"){
    if(nome==="blocos.js")s+="\n"+sonda(s,["montarPista","ladosDasParedes","abrirEncontros"]);
    if(nome==="editor.js")s+="\n"+sonda(s,["reanalisar","reanalisarRapido","mostrarPainel","prepararSetas","desenharBiblioteca"]);
    if(nome==="codigo.js")s+="\n"+sonda(s,["codificar","cascasDosBlocos","tentar9"]);
  }
  if(modo==="perfil"||modo==="teto"||modo==="limite"){
    if(nome==="desenho.js")s+="\n"+sonda(s,desenho);
    if(nome==="fisica.js")s+="\n"+sonda(s,["passo","lugaresNoCheckpoint","criarSimulacao"]);
  }
  return s;
}
const gpu=process.env.GUDE_GPU==="1";
const render=gpu?["--enable-gpu","--ignore-gpu-blocklist","--use-angle=vulkan","--enable-features=Vulkan","--disable-vulkan-surface"]:["--disable-gpu","--disable-accelerated-2d-canvas"];
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM,args:["--single-process","--no-zygote",...render,"--disable-dev-shm-usage","--disable-background-networking"]});
try{
  console.log(browser.version());
  if(gpu){
    const info=(await (await browser.newBrowserCDPSession()).send("SystemInfo.getInfo")).gpu;
    console.log(info.featureStatus["2d_canvas"],info.auxAttributes.glRenderer);
    assert(info.featureStatus["2d_canvas"].startsWith("enabled")&&info.auxAttributes.glRenderer.includes("NVIDIA"));
  }
  const ctx=await browser.newContext({viewport:{width:1280,height:800}});
  const guardadas=new Set();
  async function tomar(lado,id,dpr=1){
    const page=await ctx.newPage(),erros=[];
    try{
      page.on("pageerror",e=>erros.push(e.message));
      page.on("console",m=>{if(m.type()==="error")console.error(m.text().slice(0,160))});
      await page.route("**/*",route=>{
        const u=new URL(route.request().url()),nome=u.pathname.slice(1)||"index.html";
        const pasta=resolve(".gude-a201",lado),f=resolve(pasta,nome);
        if(u.hostname!=="localhost"||!f.startsWith(pasta+"/")||!existsSync(f))return route.abort();
        const tipo={".html":"text/html; charset=utf-8",".js":"application/javascript",".css":"text/css",".woff2":"font/woff2"}[extname(f)];
        const body=nome.endsWith(".js")?instrumentar(nome,readFileSync(f,"utf8")):readFileSync(f);
        return route.fulfill({body,contentType:tipo});
      });
      await page.addInitScript(dpr=>{
        Math.random=()=>0.125;
        Object.defineProperty(window,"devicePixelRatio",{value:dpr});
        window.rafReal=window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame=()=>1;
        new MutationObserver((_,o)=>{
          if(document.querySelector(".ext-botoes button")){window.botao=performance.now();o.disconnect()}
        }).observe(document,{childList:true,subtree:true});
      },dpr);
      await page.goto("http://localhost/?worker=0");
      assert.deepEqual(erros,[]);
      const def=pista(id==="arena"?"cima1":id);
      const pt=ponto(B.montarPista(def,{quantas:1000}).pista);
      const salvar=gpu&&modo==="imagem"&&id==="cima1"&&dpr===1;
      const r=await page.evaluate(medir,{modo,def,id,lado,pt,salvar});
      if(salvar&&!guardadas.has(r[10].at(-1))){
        const hash=r[10].at(-1);
        const base64=await page.evaluate(()=>{
          let texto="";
          for(let i=0;i<amostra.length;i+=8192)texto+=String.fromCharCode(...amostra.subarray(i,i+8192));
          return btoa(texto);
        });
        writeFileSync(".gude-a201/gude-"+hash+".rgba",Buffer.from(base64,"base64"));guardadas.add(hash);
      }
      assert.deepEqual(erros,[]);
      return r;
    }finally{await page.close()}
  }
  for(const id of ids.length?ids:["cima1","tudo-caro"]){
    const rodar=l=>tomar(l,id);
    if(modo==="editor")await serie("editor",id,"antiga","pura",rodar,5);
    else if(modo==="ritmo")await serie(modo,id,"pura","junta",rodar,2);
    else if(modo==="acoes")await serie(modo,id,"antiga","pura",rodar);
    else if(modo==="contornos"||modo==="checkpoint")await serie("chrome-"+modo,id,"junta",modo,rodar);
    else if(modo==="limite")gravar("limite",{lado:"junta",id,load1:carga(),dados:await rodar("junta"),fim:carga()});
    else if(modo==="dupla")gravar("dupla",{lado:"pura",dados:await rodar("pura")});
    else if(modo==="completo")for(const lado of ["pura","junta"])gravar("completo",{lado,id,load1:carga(),dados:await rodar(lado)});
    else if(modo==="perfil"||modo==="teto"){
      for(const lado of (id.startsWith("fb")||id==="arena"?["pura","junta"]:["antiga","pura","junta"])){
        const load1=carga();
        gravar(modo,{id,lado,load1,dados:await rodar(lado),fim:carga()});
      }
    }else if(modo==="imagem"){
      for(const dpr of [1,2]){
        const base=await tomar("pura",id,dpr);
        const amostras=[];
        for(const lado of ["pura","junta","checkpoint","piche","contornos"]){
          const dados=await tomar(lado,id,dpr);
          assert.deepEqual(dados.map(q=>q.slice(0,5)),base.map(q=>q.slice(0,5)));
          amostras.push({id,lado,dpr,dados});
        }
        const difere=amostras.some(({dados})=>dados.some((q,i)=>q[5]!==base[i][5]));
        const refs=[base,amostras[0].dados];
        if(gpu&&(difere||id==="cima1"&&dpr===1)){
          for(let rep=0;rep<30;rep++)refs.push(await tomar("pura",id,dpr));
          for(const dados of refs)gravar("variantes-rtx",{id,dpr,dados});
        }
        for(const a of amostras){
          gravar(gpu?"imagem-rtx":modo,a);
          for(const [i,q] of a.dados.entries())assert(refs.some(ref=>JSON.stringify(ref[i])===JSON.stringify(q)),JSON.stringify({id,dpr,lado:a.lado,i,q}));
        }
      }
    }else if(modo!=="gpu")console.log(id,await rodar("pura"));
  }
}finally{await browser.close()}
