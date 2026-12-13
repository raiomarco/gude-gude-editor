"""Resolve externo.js apenas na árvore de prova com os dois portes."""
from pathlib import Path
import re
import sys

p = Path(sys.argv[1])
s = p.read_text()
padrao = re.compile(r"^<<<<<<< [^\n]*\n(.*?)^=======\n(.*?)^>>>>>>> [^\n]*\n", re.M | re.S)
solucoes = iter((
    lambda a, b: a.replace("sim: null, vez", "sim: null, motor: null, vez"),
    lambda a, b: b,
    lambda a, b: a,
    lambda a, b: b.replace("teste.modo = b.dataset.modo;", "escolherModoDoTeste(b.dataset.modo);")
        .replace('    for (const x of document.querySelectorAll("[data-modo]")) x.classList.toggle("escolhido", x === b);\n', ""),
    lambda a, b: b.replace("  try { desenharQuadroDoTeste(agora); } catch (e) { erroDoQuadro(e); }\n  pedirQuadroDoTeste();",
        "  try { if (!teste.erro) { conferirCanvasDoTeste(); desenharQuadroDoTeste(agora); } } catch (e) { erroDoQuadro(e); }\n  if (teste.rodando) pedirQuadroDoTeste();")
        .replace("    teste.quadroPendente =", "    if (teste.erro) return;\n    conferirCanvasDoTeste();\n    teste.quadroPendente ="),
    lambda a, b: b,
))
s, quantos = padrao.subn(lambda m: next(solucoes)(*m.groups()), s)
assert quantos == 6
s = s.replace("    const vez = ++teste.vez;\n    fecharMotorDoTeste();", "    fecharMotorDoTeste();")
s = s.replace("  const vez = teste.vez;\n  if (!RAPIER)", "  if (!RAPIER)")
s = s.replace("  if (querWorker) teste.quadro = id;", "  teste.quadro = id;")
inicio = s.index("  if (modo === \"3d\") {", s.index("function pintarQuadroDoTeste"))
fim = s.index("\n  desenharBandeirasDoTeste", inicio)
s = s[:inicio] + """  if (modo === "3d") {
    try {
      if (!teste.desenho) teste.desenho = criarDesenho(teste.pista, { ...VISUAL_PADRAO, tema: teste.pista.tema });
      teste.desenho.numerosDosBotoes = true;
      teste.desenho.limparSuperficie = !!teste.motor;
      desenharQuadro(teste.desenho, ctx, cam, tela.width, tela.height, dpr, sim, fracao, agora);
    } catch (e) {
      teste.desenho = null;
      escolherModoDoTeste("simples");
      tela.width = tela.width;
      conferirCanvasDoTeste();
      mostrarAviso3d(`Continuando em 2D. O teste não conseguiu desenhar em 3D: ${motivoDoErro(e)}`);
      console.error("TESTE 3D:", e);
    }
  }
  if (teste.modo === "simples") desenharSimples(sim, fracao, dpr, agora, cam);""" + s[fim:]
p.write_text(s)
# Na árvore de ensaio o Worker limpa teste.sim ao encerrar o motor.
s = s.replace('  if (querWorker) {\n    fecharMotorDoTeste();', '  if (querWorker) {\n    manterCamera = manterCamera && !!teste.sim;\n    fecharMotorDoTeste();')
s = s.replace('    situacaoDoTeste("");\n    mostrarSimulacaoDoTeste(motor.sim', '    teste.erro = false;\n    situacaoDoTeste("");\n    mostrarSimulacaoDoTeste(motor.sim')
s = s.replace('    teste.vez++;\n    cancelAnimationFrame(teste.quadro);\n', '')
p.write_text(s)
