from pathlib import Path
from subprocess import check_output, run
from sys import argv

pasta, alvo = Path(argv[1]), argv[2]
base = "5962194"
pages = "760717b"

def git(*args):
    return check_output(["git", *args])

def trocar(s, antes, depois):
    assert s.count(antes) == 1, antes
    return s.replace(antes, depois)

arquivos = git("diff", "--name-only", base, alvo).decode().splitlines()
for nome in arquivos:
    destino = pasta / "otimizado" / nome
    publicado = git("show", f"{pages}:otimizado/{nome}")
    anterior = git("show", f"{base}:{nome}")
    proximo = git("show", f"{alvo}:{nome}")
    assert destino.read_bytes() == publicado, nome
    if publicado == anterior:
        destino.write_bytes(proximo)
        continue
    papel = Path(__file__).resolve().parent
    for rotulo, blob in (("proximo", proximo), ("anterior", anterior), ("publicado", publicado)):
        (papel / f"pages-{rotulo}.js").write_bytes(blob)
    mescla = run(["git", "merge-file", "-p", str(papel/"pages-proximo.js"), str(papel/"pages-anterior.js"),
                 str(papel/"pages-publicado.js")], capture_output=True)
    assert mescla.returncode in (0, 1), (nome, mescla.stderr)
    s = mescla.stdout
    if nome == "externo.js" and mescla.returncode:
        de = b'<<<<<<< ' + str(papel/"pages-proximo.js").encode() + b'\n'
        fim = b'>>>>>>> ' + str(papel/"pages-publicado.js").encode() + b'\n'
        assert s.count(de) == s.count(fim) == 1
        antes, p = s.split(de)
        conflito, depois = p.split(fim)
        produto, demo = conflito.split(b'=======\n')
        assert b'criarSimulacaoDoTeste' in produto and b'PISTAS_OFICIAIS' in demo
        produto = trocar(produto,b'import { chaveDaMontagem',b'import { PISTAS_OFICIAIS, chaveDaMontagem')
        produto = trocar(produto,b'import { PASSO, RAIO, alturaDoQuique',b'import { PASSO, RAIO, assinatura, alturaDoQuique')
        s = antes + produto + depois
    if nome == "teste-no-worker.js" and mescla.returncode:
        de = b'<<<<<<< ' + str(papel/"pages-proximo.js").encode() + b'\n'
        fim = b'>>>>>>> ' + str(papel/"pages-publicado.js").encode() + b'\n'
        assert s.count(de) == s.count(fim) == 1
        antes, p = s.split(de)
        conflito, depois = p.split(fim)
        produto, demo = conflito.split(b'=======\n')
        assert b'prepararPistaNoWorker' in produto and b'intervaloAssinatura' in demo
        produto = trocar(produto,b'abrirMotorDoTeste(pista, opcoes, aoFalhar)',b'abrirMotorDoTeste(pista, opcoes, aoFalhar, intervaloAssinatura)')
        s = antes + produto + depois
    assert b'<<<<<<< ' not in s and b'>>>>>>> ' not in s, nome
    destino.write_bytes(s)

readme = pasta / "README.md"
s = trocar(readme.read_text(), "`otimizado/` usa `5962194`", f"`otimizado/` usa `{alvo[:7]}`")
s = trocar(s, "Os caminhos relativos permitem servir a página sob um subdiretório.",
    "A F93 restaura o mundo vazio em pistas grandes no Recomeçar e prepara a revisão da pista no Worker quando o editor está ocioso.\n"
    "Os caminhos relativos permitem servir a página sob um subdiretório.")
readme.write_text(s)
