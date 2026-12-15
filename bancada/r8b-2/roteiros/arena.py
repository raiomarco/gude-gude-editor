from pathlib import Path
import sys
t=Path(sys.argv[1])
p=t/'r5/provar.mjs'
s=p.read_text()
s='import {arena} from "./arena.mjs";\n'+s
s=s.replace('  { cena: "cartoes",','  { cena: "arena", nomes: editor, custo },\n  { cena: "cartoes",')
s=s.replace('    if (cena === "dom") {','    if (cena === "arena") { const q=await pagina.evaluate(arena,worker); assert.deepEqual(erros,[]);return q; }\n    if (cena === "dom") {')
s=s.replace('  if (nome === "externo.js") {','''  if (nome === "externo.js") {
    codigo=codigo.replace("teste.pista = analise.pista;", "teste.pista = window.f46.arena ?? analise.pista;")
      .replace("const lugares = noCheckpoint()", "const lugares = window.f46.locais || noCheckpoint()")
      .replace("window.f46.locais || noCheckpoint() ?", "window.f46.locais ? window.f46.locais : noCheckpoint() ?")
      .replace("teste.desenho.numerosDosBotoes = true;", "$& if(window.f46.arena)teste.desenho.raioMinimo=6;");''')
s=s.replace('  if (nome === "desenho.js") {','''  if (nome === "desenho.js") {
    codigo=codigo.replace("function sombraDaArena(d) {","$& window.sombrasArena=(window.sombrasArena||0)+1;");
    if(codigo.includes("const MINIATURAS ="))codigo+="\\nexport const estadoDosCaches=()=>[TEXTURAS_DO_PISO.size,TEXTURAS_DO_TEMA.size,TEXTURAS_DO_CENARIO.size,MINIATURAS.size,pixelsDasMiniaturas];";''')
p.write_text(s)
(t/'r5/arena.mjs').write_text((t/'r/arena.mjs').read_text())
