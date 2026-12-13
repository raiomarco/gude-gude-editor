import subprocess
import sys
from pathlib import Path

pasta = Path(sys.argv[1])
revisao = sys.argv[2] if len(sys.argv) >= 3 else "6ff4580"
def git_show(spec):
    return subprocess.check_output(["git", "show", spec], text=True)

# A árvore de teste mantém o motor Worker publicado em 6ff4580. O arquivo
# externo recebe o ciclo de vida da candidata com os caminhos do Worker.
base = git_show(f"{revisao}:externo.js")
f90 = git_show("7e6eb1d:externo.js")

def trocar(antes, depois):
    global base
    assert base.count(antes) == 1, antes
    base = base.replace(antes, depois)

inicio = f90.index("async function carregarRapier(")
fim = f90.index("const teste =", inicio)
trocar("let rapierPronto = null;\n", "let rapierPronto = null;\n" + f90[inicio:fim])
trocar('$("teste-externo").hidden = false;\n', '$("teste-externo").hidden = false;\n  retomarAviso3d();\n')
trocar("  if (querWorker) {\n    const vez = ++teste.vez;\n    fecharMotorDoTeste();",
       "  const vez = ++teste.vez;\n  if (querWorker) {\n    fecharMotorDoTeste();")
trocar("  const vez = teste.vez;\n  if (!RAPIER)", "  if (!RAPIER)")
inicio = base.index("    rapierPronto = rapierPronto")
fim = base.index('\n  }\n  situacaoDoTeste("");', inicio)
f90_inicio = f90.index("    try { await carregarRapier(vez); }")
f90_fim = f90.index('\n  }\n  situacaoDoTeste("");', f90_inicio)
base = base[:inicio] + f90[f90_inicio:f90_fim] + base[fim:]
inicio = base.index("  if (querWorker) {\n    teste.vez++;", base.index("function sairDoTeste"))
fim = base.index("  if (teste.sim)", inicio)
base = base[:inicio] + """  teste.vez++;
  cancelAnimationFrame(teste.quadro);
  teste.quadro = teste.quadroPendente = null;
  fecharMotorDoTeste();
""" + base[fim:]
inicio = f90.index("  clearTimeout(tempoDoAviso3d);", f90.index("function sairDoTeste"))
fim = f90.index("  const voltar", inicio)
trocar("  const voltar = teste.voltar;", f90[inicio:fim] + "  const voltar = teste.voltar;")
inicio = base.index("let tempoDoAviso3d = 0;")
fim = base.index('$("teste-aviso-fechar").addEventListener', inicio)
f90_inicio = f90.index("let tempoDoAviso3d = 0,")
f90_fim = f90.index('$("teste-aviso-fechar").addEventListener', f90_inicio)
base = base[:inicio] + f90[f90_inicio:f90_fim] + base[fim:]
trocar("  const id = requestAnimationFrame(quadro);\n  if (querWorker) teste.quadro = id;",
       "  teste.quadro = requestAnimationFrame(quadro);")
trocar("  pedirQuadroDoTeste();\n}\nasync function quadroNoWorker",
       "  if (teste.rodando) pedirQuadroDoTeste();\n}\nasync function quadroNoWorker")
# O pedido da A17 também sobrevive a um reinício enquanto o Worker carrega.
trocar("  const vez = ++teste.vez;", "  const vez = ++teste.vez;\n  if (!manterCamera) teste.enquadrar = true;")
trocar("  try { montarSimulacaoDoTeste(manterCamera); }", "  try { montarSimulacaoDoTeste(!teste.enquadrar); }")
trocar('  catch (e) { mostrarErroDoTeste(e, "montar a pista"); }', '  catch (e) { mostrarErroDoTeste(e, "montar a pista"); }\n  teste.enquadrar = false;')
trocar("    mostrarSimulacaoDoTeste(motor.sim, opcoes.lugares, manterCamera);",
       "    mostrarSimulacaoDoTeste(motor.sim, opcoes.lugares, !teste.enquadrar);\n    teste.enquadrar = false;")
(pasta / f"externo-fixture-{revisao}.js").write_text(base)
