"""Resolve apenas as cópias temporárias usadas pelas sondas R6a."""
from pathlib import Path
import re
import sys

raiz = Path(sys.argv[1])
conflito = re.compile(r"^<<<<<<<[^\n]*\n(.*?)^=======\n(.*?)^>>>>>>>[^\n]*\n", re.M | re.S)

def substituir(texto, velho, novo):
    assert texto.count(velho) == 1, velho
    return texto.replace(velho, novo)

def resolver(nome, opcoes, adaptar=lambda s: s, arquivo="fisica.js"):
    caminho = raiz / nome / arquivo
    fonte = caminho.read_text()
    assert len(conflito.findall(fonte)) == len(opcoes), nome
    opcoes = iter(opcoes)
    fonte = conflito.sub(lambda m: next(opcoes)(*m.groups()), fonte)
    caminho.write_text(adaptar(fonte))

def base(a, b):
    return a

def candidato(a, b):
    return b

def ambos(a, b):
    return a + b

def ccd(a, b):
    return b + a[a.index("    if (CCD_SO_NAS_RAPIDAS"):]

def vetores(s):
    s = substituir(s, "const v = v0 || b.corpo.linvel(), rapida", "const v = v0 || velocidadeEm(b.corpo, leitura), rapida")
    s = substituir(s, "portalDaBolinha(sim, b, pista);", "portalDaBolinha(sim, b, pista, leitura);")
    s = substituir(s, "atravessarPortal(sim, b, a, pista.saidasDePortal[a.saida]);", "atravessarPortal(sim, b, a, pista.saidasDePortal[a.saida], velocidadeEm(b.corpo, leitura));")
    s = substituir(s, "function portalDaBolinha(sim, b, pista)", "function portalDaBolinha(sim, b, pista, leitura)")
    return substituir(s, "const v0 = b.corpo.linvel();\n      if (v0.x * d[0]", "const v0 = velocidadeEm(b.corpo, leitura);\n      if (v0.x * d[0]")

def guarda_paredes(a, b):
    b = substituir(b, "temPinosNoFunil: p.temPinosNoFunil };", "temPinosNoFunil: p.temPinosNoFunil,\n                reboteDoBumper: BUMPER.rebote || reboteDaPista(pista) };")
    return parede_criada(b)

def parede_criada(s):
    s = substituir(s, "for (const { forma, quadrados } of p.paredes)", "for (const { forma, quadrados, extremos } of p.paredes)")
    return substituir(s, "    sim.pecas.push({ colisor: criarParede(sim, forma), quadrados, ligada: true });", "    guardarParede(sim, extremos, forma, quadrados);")

def parede_curta(s):
    s = substituir(s, "    forma: formaDaParede(x1, y1, x2, y2),", "    extremos: [x1, y1, x2, y2], forma: formaDaParede(x1, y1, x2, y2),")
    s = substituir(s, "function guardarParede(sim, [x1, y1, x2, y2])", "function guardarParede(sim, [x1, y1, x2, y2], forma, quadradosOriginais)")
    s = substituir(s, "if (n === 1) { guardarPeca(sim, criarParede(sim, [x1, y1, x2, y2]), Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)); return; }",
                      "if (n === 1) { sim.pecas.push({ colisor: criarParede(sim, forma), quadrados: quadradosOriginais, ligada: true }); return; }")
    return substituir(s, "criarParede(sim, [a[0], a[1], b[0], b[1]])", "criarParede(sim, formaDaParede(a[0], a[1], b[0], b[1]))")

def queda(a, b):
    return b[:b.index("  const desligar")] + a[a.index("  const desligar"):]

def indice_portais(s):
    return substituir(s, "  for (let i = 0; i < portais.length; i++) {\n    const a = portais[i];", """  const perto = portaisNaCelula(sim.gradeDosPortais, b), total = perto ? perto.length : portais.length;
  for (let i = 0; i < total; i++) {
    const a = portais[perto ? perto[i] : i];""")

def velocidade_f88(a, b):
    return substituir(a, "ccd: true });", "ccd: true, velocidadeDoPasso: null });")

def f88(s):
    return substituir(s, "atravessarPortal(sim, b, a, pista.saidasDePortal[a.saida]);",
                      "atravessarPortal(sim, b, a, pista.saidasDePortal[a.saida], velocidade);")

resolver("leituras-rapier", [ambos, ccd, base], vetores)
resolver("preparar-pista", [guarda_paredes, queda], parede_curta)
resolver("portais", [base], indice_portais)
resolver("f86-ponte-v29", [ambos, ccd])
resolver("f88-fisica-leituras-v29", [velocidade_f88, ccd, base], f88)

def portais_otimizada(s):
    return vetores(indice_portais(s))

def fisica_otimizada(s):
    s = parede_curta(portais_otimizada(s))
    s = substituir(s, "temPinosNoFunil: p.temPinosNoFunil };", "temPinosNoFunil: p.temPinosNoFunil,\n                reboteDoBumper: BUMPER.rebote || reboteDaPista(pista) };")
    s = substituir(s, "    sim.pecas = salvo.pecas.map(({ handle, quadrados }) => ({ colisor: mundo.getCollider(handle), quadrados, ligada: true }));",
        """    const restaurarPeca = ({ handle, quadrados }) => ({ colisor: mundo.getCollider(handle), quadrados, ligada: true });
    sim.pecas = salvo.pecas.map(peca => peca.partes
      ? { partes: peca.partes.map(restaurarPeca), quadrados: [], ligada: true } : restaurarPeca(peca));""")
    s = substituir(s, "      pecas: sim.pecas.map(({ colisor, quadrados }) => ({ handle: colisor.handle, quadrados })),",
        """      pecas: sim.pecas.map(({ colisor, quadrados, partes }) => partes
        ? { partes: partes.map(p => ({ handle: p.colisor.handle, quadrados: p.quadrados })) }
        : { handle: colisor.handle, quadrados }),""")
    s = substituir(s, "salvo?.pista === pista && salvo.RAPIER === RAPIER &&",
                      "salvo?.pista === pista && salvo.RAPIER === RAPIER && salvo.tamanhoDaParede === PAREDE_EM_PEDACOS.tamanho &&")
    return substituir(s, "RAPIER, pista, ajuste, bytes: sim.mundo.takeSnapshot(),",
                      "RAPIER, pista, ajuste, tamanhoDaParede: PAREDE_EM_PEDACOS.tamanho, bytes: sim.mundo.takeSnapshot(),")

def blocos_otimizada(s):
    linha_s = next(l for l in s.splitlines(keepends=True) if "const sInteiro = !!(definicao" in l)
    s = substituir(s, linha_s, "")
    s = substituir(s, '  const { larguraQueChega, sQueChega, passaDe } = transicoesDaMontagem(blocos, conexoes, ligacoes, quantas);',
        '  const { larguraQueChega, sQueChega, passaDe } = transicoesDaMontagem(blocos, conexoes, ligacoes, quantas);\n' + linha_s.rstrip())
    s = substituir(s, 'modo: "cima",\n                  paredes:', 'modo: "cima", jogo: typeof definicao?.jogo === "string" ? definicao.jogo : null,\n                  paredes:')
    s = substituir(s, "function formaDaMontagem(b, quantas, largura, segue, passa, guardada)", "function formaDaMontagem(b, quantas, largura, segue, passa, sInteiro, guardada)")
    s = substituir(s, "Object.is(guardada.largura, largura))", "Object.is(guardada.largura, largura) && guardada.sInteiro === sInteiro)")
    s = substituir(s, "geometriaDoBloco(b.tipo, b.params, quantas, largura, segue, passa);", "geometriaDoBloco(b.tipo, b.params, quantas, largura, segue, passa, sInteiro);")
    s = substituir(s, "guardada.largura = largura; }", "guardada.largura = largura; guardada.sInteiro = sInteiro; }")
    s = substituir(s, "larguraQueChega.get(b.id), segue, passa, guardada);", "larguraQueChega.get(b.id), segue, passa, sInteiro, guardada);")
    s = substituir(s, "passaDe(b), sInteiro); } catch (erro) { break;", "passaDe(b)); } catch (erro) { break;")
    s = substituir(s, "chaoParaChoques(blocos) {", "chaoParaChoques(blocos, jogo) {")
    s = substituir(s, "passaDe(b)); } catch (erro) { continue; }",
        "passaDe(b), typeof jogo === \"string\" && versaoDepoisDe(jogo, ULTIMA_VERSAO_SEM_S_NO_PORTAL)); } catch (erro) { continue; }")
    s = substituir(s, "chaveDaMontagem({ nome, tema, blocos })", "chaveDaMontagem({ nome, tema, jogo, blocos })")
    return substituir(s, "JSON.stringify([nome, tema, blocos]", "JSON.stringify([nome, tema, jogo ?? null, blocos]")

def editor_otimizada(s):
    return substituir(s, "chaoParaChoques(rascunho.blocos)", "chaoParaChoques(rascunho.blocos, rascunho.jogo)")

def miniatura(s):
    return substituir(s, "JSON.stringify(p.blocos)", "JSON.stringify([p.jogo ?? null, p.blocos])")

resolver("otimizada", [base, lambda a, b: parede_criada(b), ambos, ccd, base, queda], fisica_otimizada)
resolver("otimizada", [lambda a, b: b + a.splitlines(keepends=True)[1], candidato, candidato], blocos_otimizada, "blocos.js")
resolver("otimizada", [lambda a, b: b.splitlines(keepends=True)[0] + a.splitlines(keepends=True)[1],
  lambda a, b: a.splitlines(keepends=True)[0] + b.splitlines(keepends=True)[1]], lambda s: miniatura(editor_otimizada(s)), "editor.js")
p = raiz / "desenho-cache" / "editor.js"
p.write_text(miniatura(p.read_text()))
