from pathlib import Path
import sys
p=Path(sys.argv[1])/'r5/janela-r6b2.mjs'
s=p.read_text().replace('  const codigo = C.codificar(def, def.autor);','  const codigo = C.codificar(def, def.autor);\n  const jogoDoCodigo=C.decodificar(codigo).jogo;').replace('teste.def?.jogo !== "2.95") throw Error("O Testar não abriu")','teste.def?.jogo !== jogoDoCodigo) throw Error("O Testar não abriu "+JSON.stringify([i,$("teste-externo").hidden,teste.def?.jogo,jogoDoCodigo,ed.analise?.erros?.[0]?.texto]))')
p.write_text(s)
