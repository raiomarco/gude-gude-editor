"""Sonda separada das séries. Só acrescenta observação no roteiro R5 temporário."""
import sys
from pathlib import Path
t=Path(sys.argv[1])
p=t/'r5/provar.mjs'
s=p.read_text()
def troca(a,b):
    global s
    assert s.count(a)==1,a
    s=s.replace(a,b)
troca('const refs = new Map(JSON.parse(process.env.R6B1_REFS));','''const refs = new Map(JSON.parse(process.env.SONDA));''')
troca('if (etapa === "pixel") await instalar(pagina);','''if (etapa === "pixel") await instalar(pagina);
  await pagina.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext, ids=new WeakMap();
    const ordem=[], restauracoes=[];
    window.sonda={ordem,restauracoes,id:c=>ids.get(c)};
    HTMLCanvasElement.prototype.getContext=function(...a){
      if (!ids.has(this)){
        ids.set(this,ordem.length);
        ordem.push([this.width,this.height,this.id,a[0],a[1]?.willReadFrequently??null]);
        this.addEventListener("contextrestored",()=>restauracoes.push(ids.get(this)));
      }
      return get.apply(this,a);
    };
  });''')
troca('resultado = await pagina.evaluate(provarCiclo, {pista:caso.pista,worker,limite:limiteF52});','''resultado = await pagina.evaluate(async ({pista,worker,limite})=>{
      const D=await import("./desenho.js");
      const {sonda:s,testeDoEditor:t}=window;
      const passo=window.f42Passo;
      s.quadros=[];
      window.f42Passo=async dt=>{
        await passo(dt);
        const d=t.desenho;
        s.quadros.push({n:s.ordem.length,caches:D.estadoDosCaches?.(),desenho:!!d,
          atlas:s.id(d?.atlas?.canvas),chave:d?.atlas?.chave,guardados:d?.atlasPorZoom?.size,
          piso:s.id(d?.texturaDoChao),cenario:s.id(d?.texturaDoCenario),tema:d?.visual.tema,
          minimo:d?.raioMinimo??null,limpar:d?.limparSuperficie,bolinhas:t.sim?.bolinhas?.length,
          nivel:d?.nivelDosLadrilhos,ladrilho:s.id(d?.ladrilhos.get("-6|-1|0")?.canvas)
        });
      };
    }, {pista:caso.pista,worker,limite:limiteF52});
    resultado=await pagina.evaluate(provarCiclo,{pista:caso.pista,worker,limite:limiteF52});
    const diagnostico=await pagina.evaluate(async ()=>{
      const {sonda:s,testeDoEditor:{desenho:d}}=window;
      const fontes={piso:d.texturaDoChao,cenario:d.texturaDoCenario,atlas:d.atlas.canvas,
        ladrilho:d.ladrilhos.get("-6|-1|0").canvas,sombras:d.sombrasDoPiso.canvas};
      const hashes={};
      for(const [nome,c] of Object.entries(fontes))hashes[nome]=await window.r5Hash(c);
      return {ordem:s.ordem,restauracoes:s.restauracoes,quadros:s.quadros,hashes};
    });
    resultado.diagnostico=diagnostico;''')
i=s.index('    const original=await tomar("base",c);')
j=s.index('  if (process.env.R6B3_AMOSTRAS_BASE)',i)
s=s[:i]+'''    const referencia=JSON.parse(process.env.REFERENCIA);
    const fontes=new Map();
    for(const loteIds of [["base"],["base"],["13","14","17"],["base","base","base"]]){
      const grupo=await Promise.all(loteIds.map(id=>tomar(id,c,11)));
      for(const [i,q] of grupo.entries()){
        const hashes=q.map(imagem);
        hashes.forEach((h,k)=>{if(h!==referencia[k])conferir(h,true)});
        for(const [nome,h] of Object.entries(q.diagnostico.hashes)){
          if(!fontes.has(nome))fontes.set(nome,h);
          if(fontes.get(nome)!==h){conferir(h,true);conferir(fontes.get(nome),true);}
        }
        assert.equal(estados(q),"44fbd57152a3edba604b133af6991deaaf73d66d9efdc9d72e12efd4b43a2a5c");
        anotar({tipo:"sonda",id:loteIds[i],lote:loteIds,estadoSHA256:estados(q),hashes,observado:q.diagnostico});
      }
    }
  }
'''+s[j:]
(t/'r5/sonda.mjs').write_text(s)
