"""Conta hashes por perturbação e valida a cobertura e os atrasos do servidor."""
from collections import Counter
import json
from pathlib import Path
import sys

origem = Path(sys.argv[1])
print("tratamento\ttomadas\tq1\tocorrencias\tfitas-completas\trecursos-atrasados\tmediana-ms")
for caminho in sorted(origem.glob("tempo-*.jsonl")):
    registros = [json.loads(linha) for linha in caminho.read_text().splitlines()]
    if not registros or registros[-1]["tipo"] != "rede":
        continue
    ambiente, rede = registros[0], registros[-1]
    assert ambiente["canvas"] == ambiente["raster"] == "enabled"
    assert ambiente["renderer"].startswith("ANGLE (NVIDIA, Vulkan ")
    tomadas = [d for d in registros if d["tipo"] == "isolada"]
    assert 30 <= len(tomadas) <= 300
    assert len({d["ordem"] for d in tomadas}) == len(tomadas)
    assert all(d["estadoConferido"] and d["id"] == "v27" and d["tratamento"] == rede["tratamento"] for d in tomadas)
    ms = {"rede40": 40, "rede80": 80}.get(rede["tratamento"])
    if ms:
        assert rede["pedidos"] >= len(tomadas) and rede["minimo"] > ms - 2
    hashes = Counter(d["hashes"][1] for d in tomadas)
    completos = sum(len(d["hashes"]) == 76 for d in tomadas)
    for sha, ocorrencias in sorted(hashes.items(), key=lambda p: (-p[1], p[0])):
        print(rede["tratamento"], len(tomadas), sha, ocorrencias, completos,
              rede["pedidos"], round(rede.get("mediana", 0), 2), sep="\t")
