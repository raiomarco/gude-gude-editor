from pathlib import Path
from subprocess import check_output, run
import sys

destino, candidata = Path(sys.argv[1]), sys.argv[2]
base_original, base_otimizada, modelo = "b340a53", "ad3970f", "100c702"
provisorio = destino.parent / "merge-pages"
provisorio.mkdir(exist_ok=True)

def git(*args):
    return check_output(["git", *args])

def blob(ref, caminho):
    return git("show", f"{ref}:{caminho}")

def exportar(ref, pasta):
    pasta.mkdir(exist_ok=True)
    run(["tar", "-xf", "-", "-C", pasta], input=git("archive", ref), check=True)

exportar(modelo, destino)
for lado, ref in (("original", base_original), ("otimizado", candidata)):
    pasta = destino / lado
    nomes = git("ls-tree", "-r", "--name-only", ref).decode().splitlines()
    for nome in nomes:
        caminho = pasta / nome
        caminho.parent.mkdir(parents=True, exist_ok=True)
        if lado == "original" and nome == "externo.js":
            assert blob(base_original, nome) == blob("a174470", nome)
            continue
        caminho.write_bytes(blob(ref, nome))

for nome in ("externo.js", "teste-no-worker.js", "teste-worker.js"):
    futuro = destino / "otimizado" / nome
    anterior = provisorio / "produto-2.9.js"
    demo = provisorio / "demo-2.9.js"
    anterior.write_bytes(blob(base_otimizada, nome))
    demo.write_bytes(blob(modelo, "otimizado/" + nome))
    merge = run(["git", "merge-file", "-p", futuro, anterior, demo], capture_output=True)
    if nome == "teste-no-worker.js" and merge.returncode == 1:
        # Os prazos do A4 e o intervalo da demo afetam o mesmo envio de "criar".
        assert b"limitarEspera" in futuro.read_bytes()
        linhas = merge.stdout.splitlines(keepends=True)
        antes = next(i for i, linha in enumerate(linhas) if linha.startswith(b"<<<<<<<"))
        meio = linhas.index(b"=======\n", antes)
        fim = next(i for i, linha in enumerate(linhas) if linha.startswith(b">>>>>>>"))
        assert b"limitarEspera" in b"".join(linhas[antes + 1:meio])
        assert b"intervaloAssinatura" in b"".join(linhas[meio + 1:fim])
        texto = b"".join(linhas[:antes] + linhas[antes + 1:meio - 1] + linhas[meio + 1:fim] + linhas[fim + 1:])
    else:
        assert merge.returncode == 0, (nome, merge.stdout, merge.stderr)
        texto = merge.stdout
    assert b"<<<<<<<" not in texto and b">>>>>>>" not in texto
    futuro.write_bytes(texto)

for nome in ("index.html", "comparacao.js"):
    p = destino / nome
    p.write_text(p.read_text().replace("v2.9", "v2.95"))

readme = destino / "README.md"
texto = readme.read_text().replace("as duas versões na v2.9.", "as duas versões na v2.95.")
texto = texto.replace("No checkout de `pages-2.9`", "No checkout de `pages-2.95`")
de = "`original/` usa a v2.9 em `a174470` com o [gancho da demo](bancada/gancho-original-v2.9.diff)."
para = "`original/` usa a v2.95 em `b340a53` com o [gancho da demo](bancada/gancho-original-v2.95.diff)."
assert texto.count(de) == 1
texto = texto.replace(de, para).replace(
    "`otimizado/` usa `ad3970f` (branch `otimizado-2.9`)",
    f"`otimizado/` usa `{candidata[:7]}` (branch `otimizado-2.95`)", 1)
texto = texto.replace("Os caminhos relativos permitem servir a página sob um subdiretório.",
    "A versão da pista controla o portal em S e o rebote do bumper, como na v2.95. "
    "Os snapshots e os marcos do Worker preservam cada cápsula das paredes segmentadas.\n\n"
    "Os caminhos relativos permitem servir a página sob um subdiretório.", 1)
readme.write_text(texto)
bancada = destino / "bancada"
(bancada / "gancho-original-v2.95.diff").write_bytes((bancada / "gancho-original-v2.9.diff").read_bytes())
