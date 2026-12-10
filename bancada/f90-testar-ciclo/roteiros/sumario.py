from collections import defaultdict
from itertools import combinations
from json import loads, dumps
from pathlib import Path
from statistics import median
import sys

logs = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent / "log"
mib = 1024 ** 2
resultados = defaultdict(dict)
for arquivo in sorted(logs.glob("medidas-*.jsonl")):
    coletas = defaultdict(list)
    for linha in arquivo.read_text().splitlines():
        r = loads(linha)
        if "lado" in r and "repeticao" in r:
            coletas[r["pista"], r["repeticao"], r["lado"]].append(r)
    for (pista, repeticao, lado), registros in coletas.items():
        etapas = {(r["etapa"], r.get("ciclo")): r for r in registros}
        chave = (pista, arquivo.stem, repeticao)
        if ("fora", 30) not in etapas or ("reentrada-rapida", None) not in etapas:
            continue
        fora, dentro, inicial = (etapas[e, c] for e, c in (("fora", 30), ("dentro", 30), ("inicial", None)))
        volta = etapas["reentrada-rapida", None]
        tempos = [etapas["ciclo", c]["ateQuadro"] / 1000 for c in range(2, 31)]
        assert all(t > 0 for t in tempos), (chave, tempos)
        resultados[chave][lado] = dict(js=fora["js"] / mib, pss=fora["pss"] / mib,
            pssCaida=(dentro["pss"]-fora["pss"]) / mib, pssRetido=(fora["pss"]-inicial["pss"]) / mib,
            pssInicial=inicial["pss"] / mib, pssDentro=dentro["pss"] / mib,
            reentrada=median(tempos), sombra=fora["pixelsSombras"], aviso=fora["avisos30s"],
            wasm=fora["wasm"] / mib, raf=volta["depois"]["maxNoMesmoQuadro"])

por_pista = defaultdict(list)
for (pista, lote, rep), lados in sorted(resultados.items()):
    if set(lados) != {0, 1}:
        continue
    linhas = {}
    for medida in lados[0]:
        a, b = (lados[i][medida] for i in range(2))
        linhas[medida] = dict(base=a, candidata=b, diferenca=b-a)
    por_pista[pista].append(linhas)
    print(dumps(dict(pista=pista, lote=lote, par=rep, medidas=linhas), ensure_ascii=False))

for pista, pares in sorted(por_pista.items()):
    medidas = {}
    for medida in pares[0]:
        itens = [p[medida] for p in pares]
        bases = [m["base"] for m in itens]
        aa = [abs(a-b) for a, b in combinations(bases, 2)]
        medidas[medida] = dict(
            base=median(bases), candidata=median(m["candidata"] for m in itens),
            aa=median(aa) if aa else None, aaMax=max(aa) if aa else None, deltasAA=aa,
            diferenca=median(m["diferenca"] for m in itens), deltas=[m["diferenca"] for m in itens])
    print(dumps(dict(pista=pista, pares=len(pares), mediana=medidas), ensure_ascii=False))
