import gzip
import json
import sys
from collections import defaultdict
from pathlib import Path
from statistics import mean, median


series = defaultdict(list)
for caminho in map(Path, sys.argv[1:]):
    abrir = gzip.open if caminho.suffix == ".gz" else open
    with abrir(caminho, "rt", encoding="utf-8") as arquivo:
        for linha in arquivo:
            tomada = json.loads(linha)
            if tomada["tipo"] != "tomada":
                continue
            indices = tomada["config"]["cobertura"]["indicesCortes"]
            assert indices
            lados = dict(zip(tomada["ids"], tomada["tomadas"], strict=True))
            media = {
                lado: mean(dados["quadrosMs"][i] for i in indices)
                for lado, dados in lados.items()
            }
            base = mean((media["base"], media["aa"]))
            candidata = media["candidata"]
            ganho = 100 * (base - candidata) / base
            aa = 100 * abs(media["base"] - media["aa"]) / base
            chave = tomada["perfil"], tomada["caso"]["nome"]
            series[chave].append((base, candidata, ganho, aa))

for (perfil, caso), pares in sorted(series.items()):
    bases, candidatas, ganhos, ruido = zip(*pares, strict=True)
    print(json.dumps({
        "perfil": perfil, "caso": caso, "pares": len(pares),
        "base_ms": median(bases), "candidata_ms": median(candidatas),
        "ganho": median(ganhos), "aa_max": max(ruido),
        "melhores": sum(ganho > 0 for ganho in ganhos),
    }))
