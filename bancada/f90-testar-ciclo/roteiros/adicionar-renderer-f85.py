from pathlib import Path

pasta = Path(__file__).parent
arquivo = pasta / "f85-exec/prova/f81/3d/medir-f85.mjs"
fonte = arquivo.read_text()
ponto = 'async function emPagina(browser, id, caso, medir, somenteAbertura = modo === "abertura") {'
assert fonte.count(ponto) == 1
arquivo.write_text(fonte.replace(ponto, ponto + '''
  const browserCDP = await browser.newBrowserCDPSession();
  const { gpu } = await browserCDP.send("SystemInfo.getInfo");
  await browserCDP.detach();
  assert.match(gpu.auxAttributes.glRenderer, /SwiftShader/i);
  emitir({ tipo: "renderer-tomada", caso: caso.nome, id, renderer: gpu.auxAttributes.glRenderer });'''))
