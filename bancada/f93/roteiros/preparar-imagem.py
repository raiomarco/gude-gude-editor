from pathlib import Path
from subprocess import check_output

raiz = Path(__file__).resolve().parent
cortes = raiz / "cortes/f85-exec/prova/f81/3d"
f73 = raiz / "oficial/3d"
r5 = raiz / "oficial/bancada/rodada-v2.9"

def trocar(path, antes, depois, n=1):
    s = path.read_text()
    assert s.count(antes) == n, (path, antes, s.count(antes))
    path.write_text(s.replace(antes, depois))

def git_show(ref, out):
    out.write_bytes(check_output(["git", "show", ref]))

medir = cortes / "medir-f85.mjs"
trocar(medir, 'const base = "a174470", v27 = base;', 'const base = process.env.F92_BASE ?? "5962194", v27 = base;')
trocar(medir, 'const worker = ["candidata", "otimizado"].includes(id) && !process.env.F73_SEM_WORKER?.split(",").includes(id);',
       'const worker = process.env.F92_WORKER === "1";')
trocar(medir, 'const controle = paginaRef ? await emPagina(browser, "original", caso, provar) : originais[1];',
       'const aaDaBase = originais[1];\n  const controle = aaDaBase;')
git_show("d3f2e6d:bancada/f92-avisos-indice/rtx/cortes/roteiros/conjunto.py", raiz / "conjunto-cortes.py")

# Esta é a forma multi-linha de opcoesDaSimulacaoDoTeste da otimizada publicada.
trocar(cortes / "instrumentar-f85.mjs",
       r'texto = texto.replace(/const lugares = (noCheckpoint\(\).*?);/g, "const lugares = window.f69.lugares?.(teste.pista) ?? ($1);");',
       r'texto = texto.replace(/\b((?:const )?lugares = )(noCheckpoint\(\)[^;]*);/g, "$1window.f69.lugares?.(teste.pista) ?? ($2);");')
trocar(medir, 'corteOcupado: process.env.F73_PROVA_PISO_OCUPADO === "1"', 'corteOcupado: true')
trocar(medir, 'dtF84: Number(process.env.F84_CUSTO),', 'dtF84: Number(process.env.F84_CUSTO),')
for path in (medir, f73 / "medir.mjs", r5 / "pixels.mjs"):
    antigo = '["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"]'
    novo = '["--enable-gpu", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"]'
    s = path.read_text()
    if antigo in s:
        trocar(path, antigo, novo)

check = raiz / "checkpoints"
(check / "scripts").mkdir(parents=True, exist_ok=True)
git_show("origin/aud/f94:bancada/f94/roteiros/browser-f94.mjs", check / "scripts/browser-f94.mjs")
for nome in ("perfil.mjs", "pagina.mjs", "pistas.mjs"):
    git_show(f"c7fc845:bancada/f91-checkpoint-grades/rtx/janela/roteiros/{nome}", check / "scripts" / nome)
trocar(check / "scripts/browser-f94.mjs", "for (const [base, candidata] of [[\"c\",\"d\"]])", "for (const [base, candidata] of [[\"c\",\"d\"]])")
# O modo Worker é habilitado na página do arrasto para exercitar o preparo ocioso.
editor = raiz / "editor"
editor.mkdir(exist_ok=True)
for nome in ("editor.mjs", "perfil.mjs"):
    git_show(f"origin/aud/f94:bancada/f94/roteiros/editor/{nome}", editor / nome)
trocar(editor / "editor.mjs", 'const endereco = `${origem}/${lado}/index.html`;',
       'const endereco = `${origem}/${lado}/index.html${process.env.F93_WORKER === "1" ? "?worker=1" : ""}`;')
