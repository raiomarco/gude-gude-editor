"""Marca as fases do primeiro segundo em uma cópia local da bancada."""
from pathlib import Path
import sys

tipo, raiz = sys.argv[1:]
pasta = Path(raiz).resolve()
assert tipo in ("parede", "mapa")

def trocar(arquivo, de, para):
    caminho = pasta / arquivo
    fonte = caminho.read_text()
    assert fonte.count(de) == 1, (arquivo, de)
    caminho.write_text(fonte.replace(de, para))

trocar("fisica.js", "export function passo(sim) {",
       "export function passo(sim) {\n  const marcar = globalThis.f20Marcar;")
trocar("fisica.js", "  sim.passos++;", '  marcar("apos-rapier");\n  sim.passos++;')

if tipo == "mapa":
    antes = "  if (sim.mapaCaindo) avancarMapaCaindo(sim);"
    trocar("fisica.js", antes, f'  marcar("antes-mapa");\n{antes}\n  marcar("apos-mapa");')
else:
    antes = "  if (sim.parede) avancarParedeDaMorte(sim, sim.parede, eliminar, PASSO);"
    trocar("fisica.js", antes, f'  marcar("antes-parede");\n{antes}\n  marcar("apos-parede");')
    atualizada = "criarIndiceDeProgresso" in (pasta / "parede.js").read_text()
    antes = ("  if (parede.baldes) atualizarBaldesDeProgresso(parede, sim.bolinhas, podeMorrer);" if atualizada
             else "  atualizarBaldesDeProgresso(parede, sim.bolinhas, podeMorrer);")
    trocar("parede.js", antes, f'{antes}\n  globalThis.f20Marcar("apos-baldes");')
    antes = ("  const candidatos = selecionar ? selecionar(i, j) : selecionarSegmentos(segmentos, i, j);" if atualizada
             else "  const candidatos = selecionarSegmentos(segmentos, i, j);")
    trocar("progresso.js", antes, f"  const inicio = performance.now();\n{antes}\n  globalThis.f20Celula(performance.now() - inicio);")
    if not atualizada:
        antes = "  const grade = parede.ladrilhos ||= prepararLadrilhos(parede, pisos);"
        trocar("rastro.js", antes,
               f'  const tinha = !!parede.ladrilhos, inicio = performance.now();\n{antes}\n'
               '  if (!tinha) globalThis.f20Rastro("ladrilhos", performance.now() - inicio);')
        antes = "    const z = Math.min(0.08, 1536 / Math.max(w, h));"
        trocar("rastro.js", antes, f"    const inicio = performance.now();\n{antes}")
        antes = "    parede.mapa = { canvas, ctx: g, trechos: parede.segmentos, cursor, pintado: parede.inicio };"
        trocar("rastro.js", antes, f'{antes}\n    globalThis.f20Rastro("mapa", performance.now() - inicio);')
