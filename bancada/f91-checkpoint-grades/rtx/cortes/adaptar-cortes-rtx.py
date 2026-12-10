from pathlib import Path
import sys

pasta = Path(sys.argv[1])
alvo = pasta / "medir-f85.mjs"
fonte = alvo.read_text()

def trocar(antes, depois, n=1):
    global fonte
    assert fonte.count(antes) == n, antes
    fonte = fonte.replace(antes, depois)

trocar('import { conferirPerfilHeadless } from "./gpu.mjs";',
       'import { conferirPerfil, flagsRTX } from "./perfil.mjs";')
trocar('assert.equal(perfil, "b");\nconst gpu = false;',
       'assert.equal(perfil, "rtx");\nconst gpu = true;')
trocar('conferirPerfilHeadless(cdpPerfil)', 'conferirPerfil(cdpPerfil, "a")', 2)
inicio = fonte.index('  const args = ["--ozone-platform=headless"')
fim = fonte.index('  cdpPerfil =', inicio)
fonte = fonte[:inicio] + '''  const args = ["--ozone-platform=x11", "--window-size=1366,800", "--no-proxy-server", ...flagsRTX];
  browser = await chromium.launch({ executablePath: launcher, headless: false, args });
  const inicial = await browser.newPage();
''' + fonte[fim:]
trocar('  const memory =', '  await inicial.close();\n  const memory =')
trocar('          emitir({ tipo: "erro", caso, erro: erro.stack });\n          process.exitCode = 1;',
       '          emitir({ tipo: "erro", caso, erro: erro.stack });\n          process.exitCode = 1;\n          if (process.env.F73_PARAR_PROVA === "1") return;')
alvo.write_text(fonte)
