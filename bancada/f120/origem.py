from pathlib import Path
import sys
t=Path(sys.argv[1])
s=(t/'camada.mjs').read_text()
s=s.replace('const base=pintar(D,"base"),aa=pintar(D,"segunda"),cand=pintar(L,"limite");','const base=pintar(D,"base");')
i=s.index('  const diferencas=')
j=s.index('},id);',i)
s=s[:i]+'''
  const P=CanvasRenderingContext2D.prototype,rect=P.rect, resultados=[];
  const sha=async b=>new Uint8Array(await crypto.subtle.digest("SHA-256",b)).toHex();
  for(const modo of ["inteiro","grade64","grade256","grade512","esquerda","topo","origem"]) {
    let n=0;
    P.rect=function(x,y,w,h){
      if(this.canvas.width*this.canvas.height<8.9e6)return rect.call(this,x,y,w,h);
      n++;
      const m=this.getTransform(),s=m.a, grade=Number(modo.slice(5))||1;
      const x1=modo==="origem"||modo==="esquerda"?0:Math.floor((x*s+m.e)/grade)*grade;
      const y1=modo==="origem"||modo==="topo"?0:Math.floor((y*s+m.f)/grade)*grade;
      const x2=Math.ceil((x+w)*s+m.e),y2=Math.ceil((y+h)*s+m.f);
      return rect.call(this,(x1-m.e)/s,(y1-m.f)/s,(x2-x1)/s,(y2-y1)/s);
    };
    const c=pintar(L,modo);
    resultados.push({modo,n,...comparar(base,c),sha:await sha(c)});
  }
  return {tempos,resultados,base:await sha(base)};
'''+s[j:]
(t/'origem.mjs').write_text(s)
