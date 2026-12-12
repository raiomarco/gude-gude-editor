"""Compara o histórico da API 2D em aberturas instrumentadas, fora das frequências."""
from pathlib import Path
import sys
t=Path(sys.argv[1])
assert t.parent==Path('/tmp') and t.name.startswith('gude-r6c2-')
p=t/'oficial/3d/medir.mjs'
s=p.read_text().replace('from "./pagina.mjs"', 'from "./pagina-canvas.mjs"')
s=s.replace('async function emPagina(', (t/'canvas.mjs').read_text()+'\nasync function emPagina(')
s=s.replace('    await context.addInitScript(relogio,','    await context.addInitScript(rastrearCanvas);\n    await context.addInitScript(relogio,')
a=s.index('  const padrao = await emPagina(')
b=s.index('\n}',a)
s=s[:a]+'''  const {createHash}=await import("node:crypto");
  const {gzipSync}=await import("node:zlib");
  let ref;
  for(const id of ids) {
    const {eventos,...abertura}=await emPagina(browser,id,caso,null,true);
    const bytes=JSON.stringify(eventos);
    const sha=createHash("sha256").update(bytes).digest("hex");
    writeFileSync(join(process.env.TMPDIR,"canvas-"+id+".json.gz"),gzipSync(bytes));
    ref??=eventos;
    const primeira=eventos.findIndex((e,i)=>JSON.stringify(e)!==JSON.stringify(ref[i]));
    emitir({tipo:"canvas",id,caso,sha,abertura,total:eventos.length,primeira,
      iguais:primeira===-1 && ref.length===eventos.length,
      porClasse:eventos.reduce((acc,[[nome]])=>{acc[nome]=(acc[nome]??0)+1;return acc;},{})});
  }'''+s[b:]
p.with_name('medir-canvas.mjs').write_text(s)
q=p.with_name('pagina.mjs')
s=q.read_text()
s=s.replace('    const cx = new OffscreenCanvas(tela.width, tela.height)', '    const eventos=window.lerEventosCanvas();\n    const cx = new OffscreenCanvas(tela.width, tela.height)',1)
s=s.replace('    if (somenteAbertura) return abertura;', '    if (somenteAbertura) return {...abertura,eventos};')
q.with_name('pagina-canvas.mjs').write_text(s)
(t/'canvas.sh').write_text((t/'navegador.sh').read_text().replace('3d/medir.mjs','3d/medir-canvas.mjs'))
