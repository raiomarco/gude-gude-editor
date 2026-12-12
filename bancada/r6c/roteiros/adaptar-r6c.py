from pathlib import Path
import sys

raiz = Path(sys.argv[1])
oficial = raiz / "oficial"
cortes = raiz / "cortes/f85-exec/prova/f81/3d"

def adaptar(pasta, nome, pares):
    p = pasta / nome
    texto = p.read_text()
    for antes, depois in pares:
        assert texto.count(antes) == 1, (nome, antes, texto.count(antes))
        texto = texto.replace(antes, depois)
    p.write_text(texto)

adaptar(oficial / "3d", "medir.mjs", [
    ('const base = "5962194"', 'const base = "b340a533a79563364de8735aaa85bf66395daf67"'),
    ('ler("240b787", "bancada/" + nome)', 'ler("6b8e269", "bancada/" + nome)'),
    ('const worker = process.env.F93_WORKER === "1";',
     'const worker = process.env.F93_WORKER === "1" && id === "candidata";'),
    ('  const b = await emPagina(browser, "candidata", caso, provar);\n', ''),
    ('  comparar(b);\n', ''),
    ('  const [ref, controle, candidata] = [a, aa, b].map(hashes);',
     '  const [ref, controle] = [a, aa].map(hashes);'),
    ('  const procurar = () => candidata.flatMap', '''
  emitir({ tipo: "referencia", caso, quadros: a.quadros.length, cortes: a.cortes,
    aberturas: conjuntos[0], ref, controle, estados: estado(a) });
  const b = await emPagina(browser, "candidata", caso, provar);
  comparar(b);
  const candidata = hashes(b);
  const procurar = () => candidata.flatMap'''),
])

adaptar(cortes, "medir-f85.mjs", [
    ('const worker = process.env.F92_WORKER === "1";',
     'const worker = process.env.F92_WORKER === "1" && id === "candidata";'),
    ('"5962194"', '"b340a53"'),
    ('ler("bancada-2.9", "bancada/" + nome)', 'ler("6b8e269", "bancada/" + nome)'),
])

adaptar(oficial / "bancada/rodada-v2.9", "pixels.mjs", [
    ('"rev-parse", "5962194"', '"rev-parse", "b340a53"'),
    ('const a = await tomar("base", caso, worker);', 'const a = await tomar("base", caso);'),
    ('const aa = await tomar("base", caso, worker);', 'const aa = await tomar("base", caso);'),
    ('const tomada = await tomar("base", caso, worker);', 'const tomada = await tomar("base", caso);'),
    ('  versoes.set(nome,', '  versoes.set(nome,'),
    ('await rota.continue();', 'await rota.continue();') if False else ('cena === "abertura" && endereco.includes', 'cena === "abertura" && !worker && endereco.includes'),
    ('  const { cena, gesto, custo } = caso;', '  const { cena, gesto } = caso;\n  const custo = Number(process.env.F93_CUSTO) || caso.custo;'),
    ('const porta = readFileSync', 'grupos = grupos.filter(g => !g.custo || g.gesto !== "peca" || g.custo === Number(process.env.F93_CUSTO ?? 2));\nconst porta = readFileSync'),
    ('"$1teste.desenho.queda = window.f46.queda?.(sim) || null;\\n$&")', '"$1teste.desenho.queda = window.f46.queda?.(sim) || null;\\n$&")'),
])

adaptar(raiz / "checkpoints/scripts", "browser-f94.mjs", [
    ('async function tomar(dir, def, opcao) {', 'async function tomar(dir, def, opcao) {\n  opcao = { ...opcao, worker: dir === "d" && (opcao.worker ?? modo === "tempos") };'),
    ('return (modo === "pixels" ? pixels : tempos)({def, ...opcao});', 'return (modo === "pixels" ? pixels : tempos)({def: structuredClone(def), ...opcao});'),
])

adaptar(raiz / "checkpoints/scripts", "pagina.mjs", [
    ('rgba: await window.r5Hash(tela)', 'poses: teste.sim.bolinhas.map(b => [b.id, b.x, b.y, b.g, b.ax, b.ay, b.ag, b.viva, b.chegou]),\n      rgba: await window.r5Hash(tela)'),
])
