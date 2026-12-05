#!/usr/bin/env python3
import json
import sys
from collections import Counter, defaultdict
from statistics import median


def contrastes(dado, metrica):
    tomadas = [
        [median(r[i][j][metrica] for r in dado["amostras"]) for j in range(1, 17)]
        for i in range(3)
    ]
    a1, a2, b = tomadas
    a = [(x + y) / 2 for x, y in zip(a1, a2)]
    ganho = median(100 * (x - y) / x for x, y in zip(a, b))
    aa = median(100 * abs(x - y) / z for x, y, z in zip(a1, a2, a))
    return median(a), median(b), ganho, aa


grupos = defaultdict(list)
for caminho in sys.argv[1:]:
    with open(caminho) as dados:
        for linha in dados:
            dado = json.loads(linha)
            if "etapas" in dado:
                t = Counter()
                for etapa in dado["etapas"]:
                    t.update(etapa)
                n = len(dado["etapas"])
                print(f"{dado['caso']} {n} montagens {t['total']/n:.2f} ms")
                for nome, ms in t.items():
                    if nome != "total":
                        print(f"  {nome:<25} {ms/n:6.2f} ms {100*ms/t['total']:5.1f}%")
                js = dado["cpu"]["modulos"]
                app = sum(ms for nome, ms in js.items() if nome.endswith(".js"))
                print(f"  blocos.js {100*js.get('blocos.js', 0)/app:.1f}% das amostras JS do app")
            if "rodada" in dado:
                chave = dado["base"], dado["ref"], dado["caso"], dado["taxa"]
                grupos[chave].append(dado)
            if "divergencias" in dado:
                pixels = sum(a["hash"] != b["hash"] for a, b in zip(dado["a"], dado["b"]))
                estados = sum(a["estado"] != b["estado"] for a, b in zip(dado["a"], dado["b"]))
                diagnosticos = sum(x.get("campos") == [] and not x.get("pixels")
                                   for x in dado["divergencias"])
                fisica = "sem ensaio"
                if dado.get("fisicaA") or dado.get("fisicaB"):
                    fisica = dado.get("fisicaA") == dado.get("fisicaB")
                print("prova", dado["base"], dado["ref"], dado["dpr"], dado["custo"], dado["caso"],
                      dado["quadros"], f"RGBA {pixels}, estado {estados}, diagnóstico {diagnosticos}, física {fisica}",
                      dado.get("fisicaB"))

for chave, grupo in sorted(grupos.items()):
    print(*chave, len(grupo))
    for metrica in ("total", "desenho"):
        a, b, ganhos, aa = zip(*(contrastes(d, metrica) for d in grupo))
        print(f"  {metrica:<8} {median(a):.2f} → {median(b):.2f} ms | {median(ganhos):+.1f}% "
              f"| A/A {max(aa):.1f}% | {sum(g > 0 for g in ganhos)}/{len(grupo)}")
