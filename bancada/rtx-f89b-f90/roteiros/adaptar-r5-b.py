from pathlib import Path
from sys import argv

arquivo, auxiliar = map(Path, argv[1:])
fonte = arquivo.read_text()

def trocar(antes, depois):
    global fonte
    assert fonte.count(antes) == 1, antes
    fonte = fonte.replace(antes, depois, 1)

trocar('import assert from "node:assert/strict";',
       f'import assert from "node:assert/strict";\nimport {{ conferirRenderer }} from {auxiliar.resolve().as_uri()!r};')
trocar('execFileSync("git", ["rev-parse", "v29/testar-ciclo"], { encoding: "utf8" }).trim()',
       '"7097c4f2e8326e740e1c99ba5ccf28b5b45966bc"')
inicio = fonte.index('  const cdpNavegador =')
fim = fonte.index('  const pagina =', inicio)
fonte = fonte[:inicio] + fonte[fim:]
trocar('    return codigo.replace("function quadro(agora = performance.now()) {",', r'''    return codigo.replace("ctx.setTransform(z, 0, 0, z, w / 2 - cam.x * z, h / 2 - cam.y * z);",
      "window.f90CameraEditor = [cam.x, cam.y, cam.zoom];\n    $&")
      .replace("function quadro(agora = performance.now()) {",''')
trocar('    let resultado;', '''    const rasterDaTomada = await conferirRenderer(browser, true);
    anotar({ tipo: "renderer-tomada", id, ...caso, worker, ...rasterDaTomada });
    let resultado;''')
trocar('    if (!candidatas.length) continue;', '''    if (!candidatas.length || (process.env.GUDE_CASO && process.env.GUDE_CASO !== campo)) continue;
    if (process.env.GUDE_CONTROLE) {
      for (let n = 1; n <= Number(process.env.GUDE_CONTROLE); n++) {
        const { quadros, cameras } = await tomar("base", caso);
        anotar({ tipo: "controle-extra", caso: campo, n, hashes: quadros.map(imagem), camera: cameras });
      }
      continue;
    }''')
trocar('instaveis, rgba, estados, cameras: a1.cameras, controles:',
       'instaveis, rgba, estados, cameras: a1.cameras, camerasAA: [a1.cameras, a2.cameras], camerasB: amostra.cameras, controles:')
arquivo.write_text(fonte)

arquivo_ciclo = arquivo.with_name("ciclo-f90.mjs")
fonte = arquivo_ciclo.read_text()
trocar('const camera = aberto ? window.f90Cameras.at(-1) : null;', 'const camera = aberto ? window.f90Cameras.at(-1) : window.f90CameraEditor;')
trocar('    if (aberto && (!camera || !tela.width || teste.erro))',
       '    if (!camera?.every(Number.isFinite) || !tela.width || (aberto && teste.erro))')
arquivo_ciclo.write_text(fonte)
