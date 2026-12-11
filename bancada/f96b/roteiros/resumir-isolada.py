from collections import Counter
from gzip import decompress
from json import loads
from pathlib import Path
from subprocess import check_output
from sys import argv

caminho = Path(argv[1])
dados = [loads(linha) for linha in caminho.read_text().splitlines()]
sonda, *tomadas = dados
assert sonda["canvas"] == sonda["raster"] == "enabled"
assert sonda["renderer"].startswith("ANGLE (NVIDIA, Vulkan ")
assert sonda["base"] == "ad3970f" and sonda["candidata"] == "609548d"
assert len(tomadas) == 60
assert all(r["tipo"] == "isolada" and r["caso"] == tomadas[0]["caso"] for r in tomadas)
assert tomadas[0]["caso"] == {
    "pista": "cima4", "queda": True, "dpr": 2, "nome": "cima4-queda-2", "w": 1920, "h": 1080,
}
assert all(len(r["hashes"]) == 91 for r in tomadas)
assert all(r["quadro33"]["rgba"] == r["hashes"][33] for r in tomadas)
assert all(r["cortes"] == tomadas[0]["cortes"] for r in tomadas)

antigas = [
    loads(linha) for linha in decompress(check_output([
        "git", "show", "f20c3ac:bancada/f96/evidencias/f73-rtx-w0-alternado.jsonl.gz",
    ])).splitlines()
]
alvo, = [r for r in antigas if r["tipo"] == "tomada" and r["caso"] == tomadas[0]["caso"]]
novidade = alvo["candidata"][33]
extras = [r["hashes"] for r in antigas if r["tipo"] == "base-extra" and r["caso"] == alvo["caso"]]
assert len(extras) == 300
antiga_base = [alvo["ref"], alvo["controle"], *extras]
assert all(h[33] != novidade for h in antiga_base)
assert alvo["cortes"] == tomadas[0]["cortes"]
assert all(r["quadro33"]["cam"] == alvo["cameras"][32] for r in tomadas)

print("versao\ttomadas\tquadro\tsha256\tocorrencias\thash_historico")
for lado in ("base", "candidata"):
    recorte = [r for r in tomadas if r["id"] == lado]
    assert {r["repeticao"] for r in recorte} == set(range(1, 31))
    for valor, contagem in Counter(r["hashes"][33] for r in recorte).most_common():
        print(lado, len(recorte), 33, valor, contagem, valor == novidade, sep="\t")
    historicos = sum(r["hashes"][33] == novidade for r in recorte)
    if not historicos:
        print(lado, len(recorte), 33, novidade, 0, True, sep="\t")

for indice in range(91):
    baselines = {r["hashes"][indice] for r in tomadas if r["id"] == "base"}
    candidatas = {r["hashes"][indice] for r in tomadas if r["id"] == "candidata"}
    if len(candidatas | baselines) > 1:
        antigas_no_indice = {h[indice] for h in antiga_base if h[indice] is not None}
        print("variantes", indice, sorted(baselines), sorted(candidatas),
              sorted(candidatas - (baselines | antigas_no_indice)), sep="\t")
