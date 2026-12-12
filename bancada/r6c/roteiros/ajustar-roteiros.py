from pathlib import Path
import sys

t = Path(sys.argv[1])
r5 = t / "oficial/bancada/rodada-v2.9"
f85 = t / "cortes/f85-exec/prova/f81/3d"

def alterar(p, mudancas):
    texto = p.read_text()
    for a, b in mudancas:
        assert texto.count(a) == 1, (p.name, a, texto.count(a))
        texto = texto.replace(a, b)
    p.write_text(texto)

alterar(r5 / "pixels.mjs", [
    (
        'obter("57958d7", "bancada/worker-rtx/pagina.mjs").toString("base64")',
        'Buffer.from(obter("57958d7", "bancada/worker-rtx/pagina.mjs").toString()\n'
        '  .replace("cam: { ...teste.cam },", "cam: { ...f46.cameraPintada },")).toString("base64")',
    ),
    (
        '        "$1teste.desenho.queda = window.f46.queda?.(sim) || null;\\n$&")',
        '        "$1teste.desenho.queda = window.f46.queda?.(sim) || null;\\n$&")\n'
        '      .replace(/(desenharQuadro\\(teste\\.desenho, ctx, (cam|teste\\.cam),)/g,\n'
        '        "window.f46.cameraPintada = { ...$2 }; $1")\n'
        '      .replace(/(function desenharSimples\\(sim, fracao, dpr, agora(, cam = teste\\.cam)?\\) \\{)/,\n'
        '        (_, declaracao, cam) => declaracao + "\\n  if (window.f46) window.f46.cameraPintada = { ..." + (cam ? "cam" : "teste.cam") + " };")',
    ),
    (
        '    await pagina.evaluate(async () => {\n      await document.fonts.ready;',
        '    await pagina.waitForFunction(() => window.f46 && window.testeDoEditor, undefined, { polling: 20, timeout: 15000 });\n'
        '    await pagina.evaluate(async () => {\n      await document.fonts.ready;',
    ),
])
alterar(r5 / "pagina.mjs", [
    ('quadros.push({ nome: id + "/" + i, passo: sim.passos, rgba:',
     'quadros.push({ nome: id + "/" + i, passo: sim.passos, camera: { ...cam }, rgba:'),
    ('quadros.push({ nome: pista.nome + "/3d/" + i, rgba:',
     'quadros.push({ nome: pista.nome + "/3d/" + i, camera: { ...cam }, rgba:'),
])
alterar(f85 / "medir-f85.mjs", [
    ('corpo = arquivo === "camera.mjs" ?', 'corpo = arquivo === "portal-bumper-v295.json" ? readFileSync(process.env.R6C_PISTA_V295) :\n          arquivo === "camera.mjs" ?'),
    ('for (const [w, h] of tamanhos) for (const pista of ["cima4", "tudo-caro"]) {',
     'for (const [w, h] of tamanhos) for (const pista of ["cima4", "tudo-caro", "portal-bumper-v295"]) {'),
])
alterar(f85 / "pagina-f85.mjs", [
    ('await fetch("/apoio/pistas-estresse/tudo-caro.json")',
     'await fetch(pista === "portal-bumper-v295" ? "/apoio/portal-bumper-v295.json" : "/apoio/pistas-estresse/tudo-caro.json")'),
    ('  f69.verPistaToda();', '''  if (pista === "portal-bumper-v295") {
    const p = teste.pista, [portal] = p.portais;
    const { entrada } = p.blocos.find(b => b.id === portal.bloco);
    const comprimento = Math.hypot(portal.centro[0] - entrada.p[0], portal.centro[1] - entrada.p[1]);
    const parede = p.paredes.some(([x1, y1, x2, y2]) => Math.hypot(x2 - x1, y2 - y1) >= 900);
    if (p.jogo !== "2.95" || comprimento !== 710 || p.bumpers.length !== 1 || !parede) throw Error("Pista v2.95 incompleta");
  }
  f69.verPistaToda();'''),
    ('  if (espalhar) f69.lugares = p => Q.lugaresEspalhados(F, p, 1000);',
     '  const quantas = pista === "portal-bumper-v295" ? 200 : 1000;\n  if (espalhar) f69.lugares = p => Q.lugaresEspalhados(F, p, quantas);'),
    ('$("teste-quantas").value = 1000;', '$("teste-quantas").value = quantas;'),
    ('teste.sim.bolinhas.length !== 1000', 'teste.sim.bolinhas.length !== quantas'),
    ('B.montarPista(definicao, { quantas: 1000 })', 'B.montarPista(definicao, { quantas })'),
])
