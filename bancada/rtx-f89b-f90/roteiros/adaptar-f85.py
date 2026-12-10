from pathlib import Path
from sys import argv

arquivo, pagina, auxiliar = map(Path, argv[1:])
instrumento = arquivo.with_name('instrumentar-f85.mjs')
fonte = arquivo.read_text()

def trocar(antes, depois):
    global fonte
    assert fonte.count(antes) == 1, antes
    fonte = fonte.replace(antes, depois, 1)

trocar('import assert from "node:assert/strict";',
       f'import assert from "node:assert/strict";\nimport {{ conferirRenderer }} from {auxiliar.resolve().as_uri()!r};')
trocar('    const config = await pagina.evaluate(abrir,', '''    const renderer = await conferirRenderer(browser, gpu);
    emitir({ tipo: "renderer-tomada", caso, id, worker, somenteAbertura, ...renderer });
    const config = await pagina.evaluate(abrir,''')
trocar('  const alvo = await emPagina(browser, paginaRef ? "otimizado" : "candidata", caso, provar);\n  const extra', '''  const alvo = await emPagina(browser, paginaRef ? "otimizado" : "candidata", caso, provar);
  if (!aberturas.includes(alvo.abertura)) {
    while (aberturas.length < 300) {
      const amostra = await emPagina(browser, "v27", caso, null, true);
      assert.deepEqual(amostra.cameraPintada, originais[0].cameraAbertura);
      aberturas.push(amostra.rgba);
      emitir({ tipo: "controle-abertura", caso, n: aberturas.length, ...amostra });
    }
  }
  const extra''')
trocar('  emitir({ tipo: "tomada", caso, reproducoes:', '''  const worker = !process.env.F73_SEM_WORKER?.split(",").includes("candidata");
  emitir({ tipo: "tomada", caso, worker, reproducoes:''')
trocar('  const comparar = amostra => {', '''  const comparar = amostra => {
    assert.deepEqual(amostra.cameraAbertura, esperado.cameraAbertura, "Câmera da abertura divergiu");''')
trocar('variantesPrimeiro: [...variantesPrimeiro], custo:', 'variantesPrimeiro: [...variantesPrimeiro], aberturas, cameraAbertura: esperado.cameraAbertura, camerasAA: originais.map(r => r.camerasPintadas), custo:')
arquivo.write_text(fonte)

fonte = pagina.read_text()
trocar('    const tela = $("teste-tela");', '''    const tela = $("teste-tela");
    if (!f69.cameraPintada) throw Error("Câmera efetiva da abertura ausente");
    f69.cameraAbertura = [f69.cameraPintada.x, f69.cameraPintada.y, f69.cameraPintada.zoom];''')
trocar('return { rgba: f69.rgbaAbertura, cam:', 'return { rgba: f69.rgbaAbertura, cameraPintada: f69.cameraAbertura, cam:')
trocar('abertura: f69.rgbaAbertura, captura,', 'abertura: f69.rgbaAbertura, cameraAbertura: f69.cameraAbertura, captura,')
pagina.write_text(fonte)

fonte = instrumento.read_text()
trocar('    const seguirCamera = "if (window.f69.acompanhar) ";', r'''    texto = texto.replace(/^(function desenharSimples\([^\n]+\{)$/m, trecho =>
      trecho + "\n  window.f69.cameraPintada = { ..." + (trecho.includes("cam =") ? "cam" : "teste.cam") + " };");
    const seguirCamera = "if (window.f69.acompanhar) ";''')
instrumento.write_text(fonte)
