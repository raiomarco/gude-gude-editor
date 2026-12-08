import json
import sys
from collections import defaultdict
from statistics import median

grupos = defaultdict(list)
for linha in open(sys.argv[1], encoding="utf-8"):
    r = json.loads(linha)
    if r.get("tipo") != "sombra":
        continue
    grupos[(r["pista"], r["visual"])].append(r)

for (pista, visual), itens in sorted(grupos.items()):
    diffs = sum(1 for x in itens if x["pixelsDiferentes"] > 0)
    mascaras = sum(1 for x in itens if x["mascara"])
    base_tot = [x["tempos"]["base"]["corteMs"] + x["tempos"]["base"]["copiaMs"] for x in itens]
    cand_tot = [x["tempos"]["candidata"]["corteMs"] + x["tempos"]["candidata"]["copiaMs"] for x in itens]
    print(json.dumps({
        "pista": pista,
        "visual": visual,
        "cortes": len(itens),
        "iguais": len(itens) - diffs,
        "diffs": diffs,
        "mascara_usada": mascaras,
        "base_med_ms": round(median(base_tot), 2),
        "cand_med_ms": round(median(cand_tot), 2),
    }))
