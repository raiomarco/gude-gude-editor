"""Diagnóstico separado. Força uma leitura após uma operação do pintor, depois da prova."""
from pathlib import Path
import sys
p=Path(sys.argv[1])
s=p.read_text()
def trocar(a,b):
    global s
    assert s.count(a)==1,a
    s=s.replace(a,b)
trocar('for(let i=0;i<=',r'''
      const operacoes=[], codigo=new WeakMap(), corte=new OffscreenCanvas(1,1).getContext("2d",{willReadFrequently:true});
      let seq=0, alvo=0, pos=0;
      const proto=CanvasRenderingContext2D.prototype;
      for (const nome of ['stroke','fill','fillRect','drawImage','clearRect','strokeRect']) {
        const orig=proto[nome];
        proto[nome]=function(...args) {
          const r=orig.apply(this,args);
          if(alvo){
            pos++;
            if(alvo===1){
              if(!codigo.has(this)) codigo.set(this,++seq);
              operacoes.push([codigo.get(this),nome,this.globalCompositeOperation]);
            }
            if(pos===alvo) {
              corte.globalCompositeOperation="copy";
              corte.drawImage(this.canvas,0,0,1,1,0,0,1,1);
              corte.getImageData(0,0,1,1);
            }
          }
          return r;
        };
      }
      for(let i=0;i<=''')
trocar('f.novo=i===0?', 'if(i>1 && i>operacoes.length) break;\n        pos=0; alvo=i;\n        f.novo=i===0?')
trocar('const tile=await ler(g,f.novo.canvas);','alvo=0; const tile=await ler(g,f.novo.canvas);')
trocar('fontes,controle,repeticoes};','fontes,controle,repeticoes,operacoes};')
p.write_text(s)
# Depois das primeiras 300 operações, divide as 618 restantes entre três páginas.
if len(sys.argv)>2 and sys.argv[2]=='2':
    trocar('async function emPagina(browser, id, caso, medir,', 'let proximaPagina=0;\nasync function emPagina(browser, id, caso, medir,')
    trocar('r.sonda = await pagina.evaluate(async () => {','r.sonda = await pagina.evaluate(async ordem => {')
    trocar('if(i>1 && i>operacoes.length) break;', 'const ponto=300+206*ordem+i;')
    trocar('if(pos===alvo)', 'if(pos===300+206*ordem+alvo)')
    trocar('fontes,controle,repeticoes,operacoes};\n    });','fontes,controle,repeticoes,operacoes,ordem};\n    },proximaPagina++);')
    p.write_text(s)
