from pathlib import Path

pasta = Path('/tmp/gude-f89-provas')
repo = pasta / 'fisica'
bancada = pasta / 'prova' / 'f81' / 'bancada'
codigo = (bancada / 'conferir.mjs').read_text()
trocas = [
    ('const sim = F.criarSimulacao(RAPIER, p, agenda ?', 'const sim = await ponteDaProva.criar(p, agenda ?'),
    ('  F.largar(sim);', '  ponteDaProva.largar();'),
    ('    F.passo(sim);', '    ponteDaProva.passo(sim);'),
    ('  const assinatura = F.assinatura(sim);', '  const assinatura = ponteDaProva.assinatura(sim);'),
    ('  F.liberar(sim);', '  ponteDaProva.liberar();'),
    ('process.exit(falhas ? 1 : 0);', 'if (falhas) throw Error("Física diferente");'),
    ('fs.writeFileSync(arq, JSON.stringify(saida));', 'if (!ref) fs.writeFileSync(arq, JSON.stringify(saida));'),
    ('console.log("gravado em", arq);', 'if (!ref) console.log("gravado em", arq);'),
]
for antes, depois in trocas:
    assert codigo.count(antes) == 1, antes
    codigo = codigo.replace(antes, depois)
(bancada / 'conferir-f89-worker.mjs').write_text(codigo)
worker = (repo / 'teste-worker.js').read_text()
(repo / 'teste-worker-prova.js').write_text(worker + '\nexport const mundoDaProva = () => sim;\n')
