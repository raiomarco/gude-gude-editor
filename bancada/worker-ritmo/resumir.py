#!/usr/bin/env python3
"""Resume séries F54 sem confundir medianas por versão com diferenças pareadas."""

import json
import sys
from collections import defaultdict
from pathlib import Path
from statistics import median

for nome in sys.argv[1:]:
    arquivo = Path(nome)
    dados = [json.loads(linha) for linha in arquivo.read_text().splitlines()]
    grupos = defaultdict(list)
    for item in dados:
        if item["tipo"] == "tempo":
            grupos[item["modo"], item["dpr"]].append(item)
    for (modo, dpr), tomadas in grupos.items():
        pares = defaultdict(dict)
        for tomada in tomadas:
            pares[tomada["serie"], tomada["par"]][tomada["lado"]] = tomada

        print(f"\n{arquivo.name} · {modo} · DPR {dpr}")
        for serie, id_ in (("R", "original"), ("B", "anterior"), ("B", "candidato")):
            lado = [t for t in tomadas if t["serie"] == serie and t["id"] == id_]
            if lado:
                print(f"{id_:>9} • n={len(lado)}"
                      f" • {median(t['fps'] for t in lado):.2f} FPS"
                      f" • {100 * median(t['ritmo'] for t in lado):.2f}%"
                      f" • p95 {median(t['p95'] for t in lado):.1f} ms")

        for metrica, escala in (("fps", 1), ("ritmo", 100)):
            def deltas(serie):
                return [escala * (p[2][metrica] - p[1][metrica])
                        for (s, _), p in pares.items() if s == serie and len(p) == 2]

            aa, ab = deltas("A"), deltas("B")
            if aa and ab:
                ruido = max(map(abs, aa))
                acima = sum(abs(d) > ruido for d in ab)
                print(f"{metrica}: Δ {median(ab):+.2f}, A/A até {ruido:.2f}, "
                      f"{acima}/{len(ab)} acima do A/A")
