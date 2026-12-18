"""Repintura da base com o ladrilho anterior e o central, na ordem observada."""
from pathlib import Path
import sys
p=Path(sys.argv[1])
s=p.read_text()
def trocar(a,b):
    global s
    assert s.count(a)==1,a
    s=s.replace(a,b)
trocar('novo:()=>pintarLadrilho(d,-4,0,0,dpr)', '''novo:()=>{
                      const anterior=dpr===1?pintarLadrilho(d,-4,0,-1,dpr):pintarLadrilho(d,-4,-1,1,dpr);
                      const central=pintarLadrilho(d,-4,0,0,dpr);
                      window.f115.anterior=anterior;
                      return central;
                    }''')
trocar('const tile=await ler(g,f.novo.canvas);', '''let vizinho;
        if(i) {
          g.drawImage(f.anterior.canvas,0,0);
          vizinho=new Uint8Array(await crypto.subtle.digest("SHA-256",g.getImageData(0,0,520,520).data.buffer)).toHex();
          f.anterior.canvas.width=0;
        }
        const tile=await ler(g,f.novo.canvas);''')
trocar('if(i) f.novo.canvas.width=0;', 'if(i) { repeticoes.at(-1).vizinho=vizinho; f.novo.canvas.width=0; }')
p.write_text(s)
