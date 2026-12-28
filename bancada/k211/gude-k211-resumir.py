#!/usr/bin/env python3
import json
import statistics
from collections import defaultdict
from pathlib import Path

PASTA = Path(__file__).resolve().parent / "dados"


def ler(nome):
    caminho = PASTA / nome
    if not caminho.exists():
        return []
    return [json.loads(l) for l in caminho.read_text().splitlines() if l.strip()]


def mediana(xs):
    return statistics.median(xs) if xs else None


aa = ler("tempo-aa.jsonl")
ab = ler("tempo-abba.jsonl")
print("AA", len(aa), "ABBA", len(ab))
if aa:
    print("AA mediana", round(mediana([r["aa_rel"] for r in aa]) * 100, 2), "%")
    print("AA max", round(max(r["aa_rel"] for r in aa) * 100, 2), "%")
if ab:
    por = defaultdict(list)
    for r in ab:
        por[(r["pista"], r["bolinhas"])].append(r)
    print("pista n a_ms b_ms reducao_mediana aa_mediana vitorias")
    for chave, rs in por.items():
        red = mediana([r["reducao"] for r in rs])
        aa_m = mediana([r["aa_rel"] for r in rs])
        a = mediana([r["a_ms"] for r in rs])
        b = mediana([r["b_ms"] for r in rs])
        wins = sum(1 for r in rs if r["b_ms"] < r["a_ms"])
        print(chave[0], chave[1], round(a, 3), round(b, 3), round(red * 100, 1), round(aa_m * 100, 1), f"{wins}/{len(rs)}")

for n in (200, 1000):
    a = ler(f"corrida-v300-{n}.jsonl")
    b = ler(f"corrida-simd-{n}.jsonl")
    if not a or not b:
        continue
    mapa_a = {(r["pista"], r["semente"]): r for r in a}
    mapa_b = {(r["pista"], r["semente"]): r for r in b}
    print(f"CORRIDAS {n}")
    pistas = sorted({p for p, _ in mapa_a})
    for pista in pistas:
        pares = [(mapa_a[k], mapa_b[k]) for k in mapa_a if k[0] == pista and k in mapa_b]
        venc = sum(1 for x, y in pares if x["vencedora"] != y["vencedora"])
        ordem = sum(1 for x, y in pares if x["ordem"] != y["ordem"])
        cheg = sum(1 for x, y in pares if x["chegaram"] != y["chegaram"])
        qued = sum(1 for x, y in pares if x["quedas"] != y["quedas"])
        pres = sum(1 for x, y in pares if x["presas"] != y["presas"])
        fim_a = sum(1 for x, _ in pares if x["terminou"])
        fim_b = sum(1 for _, y in pares if y["terminou"])
        print(pista, "n=", len(pares), "vencedora_muda", venc, "ordem_muda", ordem, "chegadas_mudam", cheg, "quedas_mudam", qued, "presas_mudam", pres, "terminou", fim_a, fim_b)
