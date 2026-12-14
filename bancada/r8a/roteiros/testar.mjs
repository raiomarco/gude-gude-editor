// Executa trechos publicados com dependências controladas. Sem navegador nem medição de pixels.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import vm from "node:vm";
for (const rev of ["26be235","d0b95ec"]) {
  const src = execFileSync("git",["show",rev+":externo.js"],{encoding:"utf8"});
  function trecho(inicio,fim) {
    const a=src.indexOf(inicio), b=src.indexOf(fim,a+1);
    assert(a>=0 && b>a, inicio);
    return src.slice(a,b);
  }
  const codigo = [
    trecho("function aoTestar(","// O QUE O TESTE"),
    trecho("async function recomecar(","function montarSimulacaoDoTeste("),
    trecho("function conferirCanvasDoTeste(","window.addEventListener(\"resize\""),
    trecho("function quadro(agora)", "function bandeirasDoTeste(")
  ].join("\n");
  for (const caso of ["3d","perda-no-3d","perda-na-abertura","sem-wasm"]) {
    const eventos = [], timers = [], handlers = {};
    const teste = {modo:"3d",cam:{},vez:0,rodando:false,sim:null};
    let perdido = caso==="perda-na-abertura";
    const ctx = {isContextLost:()=>perdido};
    const tela = {
      getContext:()=>ctx, addEventListener:(tipo,fn)=>handlers[tipo]=fn,
      set width(w){ eventos.push("width="+w); this.w=w; }, get width(){return this.w;}
    };
    const contexto = {
      teste,ctx,tela,window:{devicePixelRatio:1},innerWidth:800,innerHeight:600,performance:{now:()=>100},
      RAPIER:{},WebAssembly:caso==="sem-wasm"?null:WebAssembly,
      motivoDoErro:e=>e.message,
      PASSO:1/60,VISUAL_PADRAO:{},console:{error(){}},
      $:()=>({hidden:false}), montarPista:()=>({pista:{}}),podeTestar:()=>true,
      retomarAviso3d(){},posicionarAvisosDoTeste(){},verPistaToda(){eventos.push("verPistaToda");},
      situacaoDoTeste(){},mostrarErroDoTeste(e,onde){teste.erro=true;eventos.push("erro "+onde);},
      montarSimulacaoDoTeste(manter){
        eventos.push("manter="+manter);
        Object.assign(teste,{sim:{chegaram:[],sairam:[]},acumulado:0,ultimo:100});
      },
      requestAnimationFrame:()=>1, criarDesenho:()=>({}),desenharBandeirasDoTeste(){},
      desenharQuadro(){perdido=caso==="perda-no-3d";throw Error("falha no desenho");},
      escolherModoDoTeste(m){teste.modo=m;}, mostrarAviso3d(){eventos.push("aviso");},
      desenharSimples(){eventos.push("simples");},fazerCamadas:()=>({}),esquecerDesenhosProntos(){eventos.push("limpar");},
      setTimeout(fn,ms){assert.equal(ms,1000);timers.push(fn);}
    };
    vm.runInNewContext(codigo,contexto);
    const recusa=contexto.aoTestar({checkpoints:[[10,20]]},()=>{});
    if (caso==="sem-wasm") assert.match(recusa,/WebAssembly/);
    else {
      assert.equal(recusa,null);
      if (teste.sim) contexto.quadro(100);
      if (perdido && handlers.contextrestored) {
        perdido=false;
        eventos.push("restaurar");
        handlers.contextrestored();
        for (const fn of timers) fn();
      }
    }
    if (caso==="3d") assert.deepEqual(eventos.slice(-2),["aviso","simples"]);
    if (caso==="perda-no-3d") assert.equal(teste.modo,rev==="d0b95ec"?"3d":"simples");
    if (caso==="perda-na-abertura" && rev==="d0b95ec") assert(eventos.includes("manter=true") && !eventos.includes("verPistaToda"));
    console.log(JSON.stringify({rev,caso,recusa,modo:teste.modo,erro:teste.erro,eventos}));
  }
}
