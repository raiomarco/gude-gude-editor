from pathlib import Path
from shutil import copyfile
import sys

pasta = Path(sys.argv[1])
raiz = pasta / "f85-exec/prova/f81/3d"
alvo = raiz / "medir-f85.mjs"
fonte = alvo.read_text()
trocas = [
    ('import { instrumentar, usarWorkerNaFita }',
     'import { conferirPerfilHeadless } from "./gpu.mjs";\nimport { instrumentar, usarWorkerNaFita }'),
    ('const base = "a174470", v27 = base;', 'const base = process.env.F92_BASE, v27 = base;'),
    ('const escopo = process.env.F73_SCOPE;', 'const escopo = process.env.F92_SCOPE;'),
    ('const gpu = perfil === "rtx";', 'assert.equal(perfil, "b");\nconst gpu = false;\nlet cdpPerfil;'),
    ('const worker = ["candidata", "otimizado"].includes(id) && !process.env.F73_SEM_WORKER?.split(",").includes(id);',
     'const worker = process.env.F92_WORKER === "1";'),
    ('async function emPagina(browser, id, caso, medir, somenteAbertura = modo === "abertura") {',
     '''async function emPagina(browser, id, caso, medir, somenteAbertura = modo === "abertura") {
  emitir({ tipo: "renderer-tomada", caso: caso.nome, id, ...await conferirPerfilHeadless(cdpPerfil) });'''),
    ('ler("bancada-2.9",', 'ler("240b787",'),
    ('const originais = [await emPagina(browser, "v27", caso, provar), await emPagina(browser, "v27", caso, provar)];',
     '''const [a, aaDaBase, candidataMedida] = await Promise.all([
    emPagina(browser, "v27", caso, provar),
    emPagina(browser, "v27", caso, provar),
    emPagina(browser, paginaRef ? "otimizado" : "candidata", caso, provar),
  ]);
  const originais = [a, aaDaBase];'''),
]
for antes, depois in trocas:
    assert fonte.count(antes) == 1, antes
    fonte = fonte.replace(antes, depois, 1)
antes = 'const alvo = await emPagina(browser, paginaRef ? "otimizado" : "candidata", caso, provar);'
assert fonte.count(antes) == 2
fonte = fonte.replace(antes, 'const alvo = candidataMedida;', 1)
inicio = fonte.index("  const args = gpu")
fim = fonte.index("  const memory =", inicio)
fonte = fonte[:inicio] + '''  const args = ["--ozone-platform=headless", "--window-size=1366,800",
    "--disable-gpu", "--use-gl=disabled", "--disable-gpu-compositing", "--disable-webgl", "--disable-software-rasterizer",
    "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"];
  browser = await chromium.launch({ executablePath: launcher, headless: true, args });
  cdpPerfil = await browser.newBrowserCDPSession();
  const {renderer, canvas, raster} = await conferirPerfilHeadless(cdpPerfil);
''' + fonte[fim:]
alvo.write_text(fonte)
for arquivo in ("gpu.mjs", "chromium.sh"):
    copyfile(Path(__file__).with_name(arquivo), raiz / arquivo)
gancho = raiz / "instrumentar-f85.mjs"
fonte = gancho.read_text()
antes = r'texto = texto.replace(/const lugares = (noCheckpoint\(\).*?);/g, "const lugares = window.f69.lugares?.(teste.pista) ?? ($1);");'
depois = r'texto = texto.replace(/\b((?:const )?lugares = )(noCheckpoint\(\)[^;]*);/g, "$1window.f69.lugares?.(teste.pista) ?? ($2);");'
assert fonte.count(antes) == 1
gancho.write_text(fonte.replace(antes, depois))
