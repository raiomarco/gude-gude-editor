from collections import Counter, defaultdict
from itertools import combinations
from json import dumps, loads
from pathlib import Path
from statistics import median
import sys

arquivo = Path(sys.argv[1])
coletas = defaultdict(dict)
ciclos = Counter()
mib = 1024 ** 2
for linha in arquivo.read_text().splitlines():
    r = loads(linha)
    if "lado" not in r:
        continue
    chave = r["pista"], r["lado"], r["repeticao"]
    etapa = r["etapa"]
    coletas[chave][etapa, r.get("ciclo")] = r
    if etapa == "ciclo":
        ciclos[chave] += 1
assert len(ciclos) == 18 and set(ciclos.values()) == {30}, ciclos

for pista in ("maratona", "longa"):
    medidas = {}
    for lado in range(3):
        dados = []
        for rep in range(1, 4):
            amostra = coletas[pista, lado, rep]
            dentro, fora = [amostra[etapa, 30] for etapa in ("dentro", "fora")]
            assert fora["pss"] > 0 and fora["js"] > 0 and not fora["sim"]
            entradas = [amostra["ciclo", ciclo]["ateQuadro"] / 1000 for ciclo in range(2, 31)]
            assert min(entradas) > 0
            dados.append({
                "heapForaMiB": fora["js"] / mib,
                "pssDentroMiB": dentro["pss"] / mib,
                "pssForaMiB": fora["pss"] / mib,
                "pssLiberadoMiB": (dentro["pss"] - fora["pss"]) / mib,
                "canvasForaPixels": fora["pixelsCanvas"],
                "sombrasForaPixels": fora["pixelsSombras"],
                "wasmForaMiB": fora["wasm"] / mib,
                "reentradaSegundos": median(entradas),
            })
        medidas[lado] = dados
    for medida in medidas[0][0]:
        amostras = [[m[medida] for m in medidas[lado]] for lado in range(3)]
        pares_aa = [[abs(y - x) for x, y in combinations(lado, 2)] for lado in amostras]
        deltas = [[c - b for b, c in zip(lado, amostras[2])] for lado in amostras[:2]]
        print(dumps({"pista": pista, "medida": medida,
                     "shas": ["a174470", "7097c4f", "2723077"],
                     "medianas": [median(lado) for lado in amostras], "amostras": amostras,
                     "aaMediano": [median(lado) for lado in pares_aa],
                     "aaMax": [max(lado) for lado in pares_aa],
                     "deltasPareados": deltas}))
