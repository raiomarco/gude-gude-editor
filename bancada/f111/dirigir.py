from pathlib import Path
import sys
d=Path(__file__).parent
t=Path(sys.argv[1])
p=t/'r5'
s=(t/'r/recuperacao.mjs').read_text()
def substituir(a,b):
    global s
    assert s.count(a)==1,a
    s=s.replace(a,b)
substituir('  const simulacoes=', '''  if(caso==="lista") return conferirLista();
  verificar(location.search.includes("worker=1"),"URL");
  const simulacoes=''')
substituir('  abrir();\n  if(caso===','''  abrir();
  if(caso==="batalha") document.querySelector('[data-modo="3d"]').click();
  if(caso===''')
substituir('w.dispatchEvent(new ErrorEvent("error",{message:"ensaio de execução",cancelable:true}));','''const falha=new Promise(ok=>w.addEventListener("error",ev=>ok(ev.message),{once:true}));
    w.postMessage({acao:"falha-f111"});
    evidencias.falha=await falha;
    verificar(evidencias.falha.includes("falha-f111"),"erro diferente");''')
substituir('        t.pausado=true;', '''        const d=t.desenho, b=t.sim.bolinhas[0];
        verificar(t.modo==="3d" && d.simDosChoques===anterior,"3D inicial");
        // Um voo em curso na cópia da página. A referência antiga ficaria presa
        // se o desenho conservasse o mapa ao trocar as bolinhas.
        b.voo={livre:{desde:passos}};
        d.soltas.set(b,{desde:passos,chao:true,rastro:[]});
        d.pulsos.push({x:b.x,y:b.y,t:passos});
        d.sumiramNoAr.add(b.id);
        d.voltando.set(b.id,passos);
        const campos=["soltas","pulsos","sumiramNoAr","voltando"], antigos=campos.map(k=>d[k]);
        t.pausado=true;''')
substituir('        t.pausado=false;', '''        verificar(t.batalhaLocal&&!t.workerIndisponivel&&t.sim.mundo&&t.sim.bolinhas[0]!==b,"estado local");
        verificar(!t.erro&&t.modo==="3d"&&t.desenho===d&&d.simDosChoques===anterior,"3D na volta");
        evidencias.choques=campos.map((k,i)=>[k,antigos[i].size??antigos[i].length,d[k].size??d[k].length]);
        verificar(campos.every((k,i)=>d[k]!==antigos[i])&&evidencias.choques.every(([k,a,z])=>a>0&&z===0),"choques antigos");
        t.pausado=false;''')
substituir('  sair();return evidencias;', '''  if(caso==="batalha") {
    verificar(!t.erro&&t.modo==="3d"&&t.desenho.soltas.size===0,"3D após a batalha");
    $("teste-recomecar").click(); await pronto();
    verificar(t.sim!==anterior&&t.sim.mundo&&!t.motor&&t.batalhaLocal,"Recomeçar na batalha");
  }
  sair();
  if(["batalha","execucao","abertura"].includes(caso)){
    const n=simulacoes.length, usar=caso==="batalha";
    verificar(!aoTestar(structuredClone(B.PISTAS_OFICIAIS.cima2),()=>{}),"segunda abertura");
    await pronto();
    verificar(!t.batalhaLocal && !!t.workerIndisponivel===!usar && !!t.motor===usar &&
      !!t.sim.mundo===!usar && simulacoes.length===n+Number(usar),"motor na segunda corrida");
    const {default:R}=await import("./rapier2d-compat-0.14.0.es.js");
    const opcoes=usar?simulacoes.at(-1):{quantas:30,semente:123456789,lugares:null};
    const local=F.criarSimulacao(R,t.pista,opcoes), motor=t.motor;
    try {
      $("teste-largar").click(); await aguardar(()=>t.sim.largou);
      F.largar(local);
      const assinaturas=[];
      for(let i=0;i<=300;i++){
        if(i){await window.f42Passo(16.67); F.passo(local)}
        verificar(!t.erro && t.motor===motor && t.sim.passos===i,"passo "+i+" recebido "+t.sim.passos);
        const a=F.assinatura(local);
        verificar(a===(usar?t.sim.prova:F.assinatura(t.sim)),"assinatura "+i);
        for(const b of local.bolinhas)for(const k of ["x","y","ax","ay","g","ag","viva","chegou"])
          verificar(Object.is(b[k],t.sim.bolinhas[b.id][k]),"segunda corrida "+i+" "+b.id+" "+k);
        assinaturas.push(a);
      }
      evidencias.seguinte={pista:t.def.nome,worker:!!motor,indisponivel:!!t.workerIndisponivel,
        criacoes:simulacoes.length-n,bolinhas:local.bolinhas.length,passos:local.passos,assinaturas};
    }finally{F.liberar(local)}
    sair();
  }
  return evidencias;
''')
substituir('  const $=id', (d/'lista.js').read_text()+'\n  const $=id')
(p/'recuperacao.mjs').write_text(s)
s=(p/'provar.mjs').read_text()
substituir('comWorker && etapa === "pixel" ? "" : "motor.adiantar();"','"motor.adiantar();"')
substituir('window.f42Ed = { cartaoDaPista,','window.f42Ed = { guardada:()=>typeof montagemCompleta==="undefined"?undefined:montagemCompleta, cartaoDaPista,')
substituir('    return codigo.replace("numeros, extras, eventos, pedacos,",', '''    if(process.env.RECUPERAR) codigo+='\\nself.addEventListener("message",e=>{if(e.data.acao==="falha-f111") throw Error("falha-f111")});';
    return codigo.replace("numeros, extras, eventos, pedacos,",''')
substituir('    for(const id of editor)for(const gesto of ["abertura","execucao","tela","reinicio","batalha"]){','''    if(process.env.RECUPERAR==="lista"){
      const dados=await tomar("base",{cena:"recuperacao",gesto:"lista",custo:2});
      anotar({tipo:"lista",id:"base",dados});
      for(const id of editor){
        const alvo=await tomar(id,{cena:"recuperacao",gesto:"lista",custo:2});
        anotar({tipo:"lista",id,dados:alvo});
        assert.deepEqual(alvo.map(x=>x.resumo),dados.map(x=>x.resumo));
      }
    }else for(const id of editor)for(const gesto of ["abertura","execucao","tela","reinicio","batalha"]){''')
(p/'dirigida.mjs').write_text(s)
