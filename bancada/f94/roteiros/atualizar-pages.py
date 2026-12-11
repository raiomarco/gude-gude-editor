from pathlib import Path
import subprocess
import sys

raiz = Path(sys.argv[1])
base_produto, novo_produto = "fbe8957", "5962194"
def blob(rev, nome):
    return subprocess.check_output(["git", "show", f"{rev}:{nome}"])

def trocar(texto, antes, depois):
    assert texto.count(antes) == 1, antes
    return texto.replace(antes, depois)

for nome in ["editor.js", "fisica.js"]:
    destino = raiz / "otimizado" / nome
    assert destino.read_bytes() == blob(base_produto, nome)
    destino.write_bytes(blob(novo_produto, nome))

externo = raiz / "otimizado/externo.js"
antes_import = b'liberar, lugaresNoCheckpoint, passo } from "./fisica.js";'
depois_import = b'liberar, lugaresNoCheckpoint, passo, prepararPista } from "./fisica.js";'
antes_lugares = b"  const lugares = noCheckpoint() ? lugaresNoCheckpoint(teste.pista, teste.checkpoints[teste.comeco], BOLINHAS_NO_CHECKPOINT) : null;"
depois_lugares = (b"  const lugares = noCheckpoint()\n"
                  b"    ? lugaresNoCheckpoint(teste.pista, teste.checkpoints[teste.comeco], quantas, prepararPista(teste.pista))\n"
                  b"    : null;")
def portar(texto):
    return trocar(trocar(texto, antes_import, depois_import), antes_lugares, depois_lugares)

assert portar(blob(base_produto, "externo.js")) == blob(novo_produto, "externo.js")
externo.write_bytes(portar(externo.read_bytes()))
readme = raiz / "README.md"
texto = trocar(readme.read_bytes(), b"`otimizado/` usa `fbe8957` (branch `otimizado-2.9`)",
              b"`otimizado/` usa `5962194` (branch `otimizado-2.9`)")
marca = "Os caminhos relativos permitem servir a página sob um subdiretório.".encode()
novidade = "A F91 reutiliza as grades na largada de checkpoint. A F92b indexa o chão nos avisos de choque entre canhões e valida os pisos antes de montar a grade.\n".encode()
readme.write_bytes(trocar(texto, marca, novidade + marca))
