"""Valida as tomadas concorrentes e publica a referência RGBA por quadro."""
from collections import Counter, defaultdict
from pathlib import Path
import json
import sys

origem, referencia = map(Path, sys.argv[1:])
historico = json.loads(referencia.read_text())
alvo = "6d60dedfd18bf813bf07f3e52b3128b1698569ec0e718caa89acdceb88cbfd28"
registro = [json.loads(linha) for linha in origem.read_text().splitlines()]
tomadas = [d for d in registro if d["tipo"] == "isolada"]
assert Counter(d["id"] for d in tomadas) == {"v27": 30, "candidata": 30}
assert all(d["caso"] == historico["caso"] and d["estadoConferido"] for d in tomadas)
base = [d for d in tomadas if d["id"] == "v27"]
candidata = [d for d in tomadas if d["id"] == "candidata"]
assert sum(d["hashes"][1] == alvo for d in base) >= 1
assert all(d["hashes"][2:] == historico["ref"][2:] for d in tomadas if d["hashes"][1] == alvo)
imagens = defaultdict(Counter)
fontes = defaultdict(set)
for tomada in base:
    for i, sha in enumerate(tomada["hashes"]):
        imagens[i][sha] += 1
    chave = tomada["hashes"][1]
    fontes[chave].add(tuple((d["chave"], d["rgba"]) for d in tomada["primeiroDesenho"]["ladrilhos"]))
for tomada in candidata:
    for i, sha in enumerate(tomada["hashes"]):
        assert sha in imagens[i], (i, sha)
    desenho = tomada["primeiroDesenho"]
    assert desenho["nivel"] == -6 and desenho["cobertura"] is False
    assert tuple((d["chave"], d["rgba"]) for d in desenho["ladrilhos"]) in fontes[tomada["hashes"][1]]
print(json.dumps({
    "base": registro[0]["base"], "caso": historico["caso"],
    "perfil": "rtx", "worker": 0, "custo": 2,
    "estados": historico["estados"],
    "cortes": historico["cortes"], "tomadasBase": len(base),
    "tomadasCandidata": len(candidata),
    "frequencias": [imagens[i] for i in range(76)],
    "ladrilhosPorImagem": {sha: dict(next(iter(conj))) for sha, conj in fontes.items() if len(conj) == 1},
}, indent=2, ensure_ascii=False))
