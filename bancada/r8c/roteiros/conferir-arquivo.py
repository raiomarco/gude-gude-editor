"""Refaz o placar da R8c com os registros versionados, sem Chromium."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile

roteiros = Path(__file__).resolve().parent
dados = roteiros.parent / "dados"
imagens = dados / "imagens"


def conferir(nome, referencia, *argumentos):
    resultado = subprocess.check_output([sys.executable, "-I", roteiros / nome, *argumentos])
    assert resultado == referencia.read_bytes(), referencia


subprocess.run([sys.executable, "-I", roteiros / "resumir-fisica.py", dados], check=True)
for log in (dados / "fisica-por-caso").glob("principal-*.log"):
    par = log.with_name(log.name.replace("principal-", "worker-"))
    assert log.read_bytes() == par.read_bytes(), log.name
conferir("pilotos.py", dados / "pilotos/resumo.txt", dados / "pilotos")
conferir("conferir-extras.py", imagens / "checkpoints.tsv", dados)
lista = [json.loads(l) for l in (dados / "lista.jsonl").read_text().splitlines()]
assert [x["id"] for x in lista[1:]] == ["base", "opt"]
original, otimizada = [x["dados"] for x in lista[1:]]
assert [x["resumo"]["n"] for x in original] == [200, 100, 200]
assert [x["resumo"] for x in original] == [x["resumo"] for x in otimizada]
assert all(x["soltou"] for x in otimizada)
with tempfile.TemporaryDirectory(prefix="gude-r8c-verificacao-") as pasta:
    raiz = Path(pasta)
    repo = subprocess.check_output(["git", "-C", roteiros, "rev-parse", "--show-toplevel"], text=True).strip()
    (raiz / "aud").symlink_to(repo)
    paginas = subprocess.check_output(["bash", roteiros / "conferir-pages.sh", raiz])
    assert paginas == (dados / "pages.txt").read_bytes()
print("Páginas, pilotos e lista conferidos")
conferir("placar.py", imagens / "frequencias.tsv", imagens, "--final")
