from pathlib import Path
import sys
t=Path(sys.argv[1])
s=(t/'origem.mjs').read_text().replace('slice(16,24)','slice(24,28)')
s=s.replace('["inteiro","grade64","grade256","grade512","esquerda","topo","origem"]','["local","direita","baixo","faixaY","faixaX","lote"]')
s=s.replace('modo==="origem"||modo==="esquerda"','["direita","baixo","faixaY"].includes(modo)').replace('modo==="origem"||modo==="topo"','["direita","baixo","faixaX"].includes(modo)')
s=s.replace('x2=Math.ceil','x2=["baixo","faixaY"].includes(modo)?this.canvas.width:Math.ceil').replace('y2=Math.ceil','y2=["direita","faixaX"].includes(modo)?this.canvas.height:Math.ceil')
s=s.replace('const c=pintar(L,modo);','const c=pintar(modo==="lote"?await import("/lote.js"):L,modo);')
s=s.replace('if (u==="/limite.js")','''if (u==="/lote.js")return res.setHeader("Content-Type","text/javascript").end(readFileSync("/tmp/gude-f120-cand/desenho.js","utf8")
    .replace("    (pista.obstaculos || []).forEach((o, i) => {","    let caixas=[]; g.beginPath(); $&")
    .replace(/      g.save\\(\\);\\s+g.beginPath\\(\\);\\s+g.rect\\(x1 \\+ sx - margem,[^;]+;\\s+g.clip\\(\\);\\s+g.beginPath\\(\\);/, `      if(caixas.some(b=>b.x1<=x2+2*margem && b.x2>=x1-2*margem && b.y1<=y2+2*margem && b.y2>=y1-2*margem)){g.fill();g.beginPath();caixas=[];}
      caixas.push({x1,x2,y1,y2});`)
    .replace(/g.closePath\\(\\); g.fill\\(\\);\\s+g.restore\\(\\);\\s+}\\);\\s+const px = L/,"g.closePath(); }); g.fill(); const px = L"));
  if (u==="/limite.js")''')
s=s.replace('let pixels=0,k=-1;', 'let pixels=0,k=-1, pontos=[];').replace('if(k<0)k=i;pixels++;','if(k<0)k=i;pixels++;if(pixels<=16)pontos.push([i/4%tempos[0].width,Math.floor(i/4/tempos[0].width),x[i+3],y[i+3]]);').replace('return {pixels,primeiro:', 'return {pixels,pontos,primeiro:')
(t/'bordas.mjs').write_text(s)
