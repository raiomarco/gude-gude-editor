"""Resume tomadas validadas e marca quantos quadros foram comparados."""
from collections import Counter, defaultdict
from pathlib import Path
import json
import sys

pastas = [Path(p) for p in sys.argv[1:]]
print("rodada\tlado\ttomadas\tfita-completa\tq1\tocorrencias\tquadros-fora")
for pasta in pastas:
    for arquivo in sorted(pasta.glob("*.jsonl")):
        if not arquivo.name.startswith(("repro", "var-", "tempo-", "concorrencia")):
            continue
        lados = defaultdict(list)
        for linha in arquivo.read_text().splitlines():
            tomada = json.loads(linha)
            if tomada["tipo"] == "isolada":
                assert tomada["estadoConferido"] and tomada["cortes"] == []
                lados[tomada["id"]].append(tomada)
        for lado, tomadas in lados.items():
            assert len({d["ordem"] for d in tomadas}) == len(tomadas), arquivo
            hashes = Counter(d["hashes"][1] for d in tomadas)
            completos = sum(len(d["hashes"]) == 76 for d in tomadas)
            fora = Counter(q for d in tomadas for q in d["fora"])
            for rgba, n in sorted(hashes.items(), key=lambda p: (-p[1], p[0])):
                print(arquivo.stem, lado, len(tomadas), completos, rgba, n,
                      ",".join(f"{q}:{n}" for q, n in sorted(fora.items())) or "—", sep="\t")
