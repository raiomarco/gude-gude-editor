from pathlib import Path
from shutil import copyfile

pasta = Path("/tmp/gude-f91-provas")
raiz = pasta / "f85-exec/prova/f81/3d"
alvo = raiz / "medir-f85.mjs"
fonte = alvo.read_text()
trocas = [
    ('import { instrumentar, usarWorkerNaFita }',
     'import { abrirPerfilSoftware, conferirPerfilSoftware, conferirPerfilHeadless } from "./gpu-f91.mjs";\nimport { instrumentar, usarWorkerNaFita }'),
    ('const base = "a174470", v27 = base;', 'const base = process.env.F91_BASE ?? "a174470", v27 = base;'),
    ('const gpu = perfil === "rtx";', '''assert.equal(perfil, "b");
const gpu = false;
let paginaDoPerfil, cdpPerfil;
const headless = process.env.F91_HEADLESS === "1";
const perfilSoftware = () => cdpPerfil ? conferirPerfilHeadless(cdpPerfil) : conferirPerfilSoftware(paginaDoPerfil);'''),
    ('const worker = ["candidata", "otimizado"].includes(id) && !process.env.F73_SEM_WORKER?.split(",").includes(id);',
     'const worker = process.env.F91_WORKER === "1";'),
    ('async function emPagina(browser, id, caso, medir, somenteAbertura = modo === "abertura") {',
     '''async function emPagina(browser, id, caso, medir, somenteAbertura = modo === "abertura") {
  emitir({ tipo: "renderer-tomada", caso: caso.nome, id, ...await perfilSoftware() });'''),
    ('const originais = [await emPagina(browser, "v27", caso, provar), await emPagina(browser, "v27", caso, provar)];',
     '''const [original, aaDaBase, alvo] = await Promise.all([
    emPagina(browser, "v27", caso, provar),
    emPagina(browser, "v27", caso, provar),
    emPagina(browser, paginaRef ? "otimizado" : "candidata", caso, provar),
  ]);
  const originais = [original, aaDaBase];'''),
    ('  const alvo = await emPagina(browser, paginaRef ? "otimizado" : "candidata", caso, provar);', ''),
]
for antes, depois in trocas:
    esperado = 1 if depois else 2
    assert fonte.count(antes) == esperado, antes
    fonte = fonte.replace(antes, depois, 1)
inicio = fonte.index("  const args = gpu")
fim = fonte.index("  const memory =", inicio)
fonte = fonte[:inicio] + '''  const args = [headless ? "--ozone-platform=headless" : "--ozone-platform=x11", "--window-size=1366,800",
    "--disable-gpu", "--use-gl=disabled", "--disable-gpu-compositing", "--disable-webgl", "--disable-software-rasterizer",
    "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"];
  browser = await chromium.launch({ executablePath: launcher, headless, args });
  if (headless) {
    const inicial = await browser.newPage();
    await inicial.goto("about:blank");
    cdpPerfil = await browser.newBrowserCDPSession();
    await perfilSoftware();
    await inicial.close();
  } else paginaDoPerfil = await abrirPerfilSoftware(browser);
  const {renderer, canvas, raster} = await perfilSoftware();
''' + fonte[fim:]
alvo.write_text(fonte)
copyfile(pasta / "scripts/gpu.mjs", raiz / "gpu-f91.mjs")

gancho = raiz / "instrumentar-f85.mjs"
fonte = gancho.read_text()
antes = r'texto = texto.replace(/const lugares = (noCheckpoint\(\).*?);/g, "const lugares = window.f69.lugares?.(teste.pista) ?? ($1);");'
depois = r'texto = texto.replace(/\b((?:const )?lugares = )(noCheckpoint\(\)[^;]*);/g, "$1window.f69.lugares?.(teste.pista) ?? ($2);");'
assert fonte.count(antes) == 1
gancho.write_text(fonte.replace(antes, depois))
