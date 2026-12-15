  async function conferirLista(){
    const {preparar}=await import("./r5-editor.mjs"), C=await import("./codigo.js");
    const ed=window.editorDeCima, cache=window.f42Ed.guardada, dados=[];
    const sha=async x=>new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(
      JSON.stringify(x,(_,v)=>v instanceof Map?[...v]:v instanceof Set?[...v]:v)))).toHex();
    const porte=!!B.chaveDaMontagem;
    let anterior;
    for(const n of [200,100,200]){
      const def={...preparar(n,B),nome:"F111 "+n,jogo:"2.95"};
      const codigo=C.codificar(def,def.autor);
      window.r5Montagens=0;
      document.querySelector(".ext-campo").value=codigo;
      document.querySelector(".ext-abrir button").click();
      const atual=cache(), abrir=window.r5Montagens;
      verificar(!$("ed-construcao").hidden&&ed.analise.ok&&ed.analise.pista.blocos.length===n,"abrir "+n);
      if(porte) verificar(atual&&atual!==anterior&&atual.analise.pista===ed.analise.pista&&
        atual.analise.pista!==anterior?.analise.pista&&atual.chave!==anterior?.chave,"montagem nova");
      const analise=await sha(ed.analise);
      $("teste-quantas").value=30;
      window.r5Montagens=0;
      $("ed-testar").click();
      const testar=window.r5Montagens;
      verificar(!$("teste-externo").hidden&&t.pista.blocos.length===n,"Testar");
      if(porte) verificar(t.pista===atual.analise.pista&&testar===0,"reuso");
      const pista=await sha(t.pista);
      await aguardar(()=>t.sim&&!$("teste-largar").disabled);
      $("teste-largar").click();
      for(let i=0;i<12;i++)await window.f42Passo(16.67);
      verificar(!t.erro&&t.sim.passos===12,"passos");
      const resumo={n,analise,pista,assinatura:F.assinatura(t.sim)};
      $("teste-voltar").click();
      $("ed-sair").click();
      verificar(!$("ed-lista").hidden&&$("ed-construcao").hidden&&!ed.rascunho,"lista");
      if(porte) verificar(cache()===null,"montagem retida");
      dados.push({resumo,abrir,testar,soltou:cache()===null});
      anterior=atual;
      await window.f42Passo();
    }
    return dados;
  }
