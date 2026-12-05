"""Consolida JSONL do Spike 8 sem descartar as amostras de cauda."""
import argparse
import csv
import json
import math
import sys
from statistics import median

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument("tipo", choices=["medir", "pixels", "perfil"])
cli.add_argument("arquivos", nargs="+")
op = cli.parse_args()
saida = csv.writer(sys.stdout, delimiter="\t", lineterminator="\n")


def linhas():
    for arquivo in op.arquivos:
        with open(arquivo, encoding="utf-8") as f:
            for linha in f:
                r = json.loads(linha)
                if "pista" in r:
                    yield r


def caso(r):
    return [r[chave] for chave in ("pista", "bolinhas", "dpr", "modo")]


def quantis(valores):
    ordenados = sorted(valores)
    return [f"{median(ordenados):.3f}", f"{ordenados[math.ceil(len(ordenados) * 0.95) - 1]:.3f}"]


if op.tipo == "medir":
    saida.writerow(["pista", "bolinhas", "dpr", "modo", "câmera", "revisão", "amostras",
                    "bolinhas p50 ms", "bolinhas p95 ms", "quadro CPU p50 ms", "quadro CPU p95 ms",
                    "RAF p50 ms", "RAF p95 ms"])
    for r in linhas():
        amostras = r["amostras"]
        saida.writerow([*caso(r), r["camera"], r["lado"], len(amostras),
                        *quantis([sum(a["custo"].values()) for a in amostras]),
                        *quantis([a["inteiro"] for a in amostras]), *quantis([a["cadencia"] for a in amostras])])
elif op.tipo == "pixels":
    saida.writerow(["pista", "bolinhas", "dpr", "modo", "sonda", "câmera", "referência", "revisão",
                    "quadros", "quadros diferentes", "máx pixels/quadro", "máx delta/canal", "mesma física"])
    for r in linhas():
        for ref, matriz in r["comparacoes"].items():
            for camera, lados in matriz.items():
                for lado, quadros in lados.items():
                    mesma_fisica = all(r["info"][ref][k] == r["info"][lado][k] for k in ("estado", "estadoFinal"))
                    saida.writerow([*caso(r), r["sonda"], camera, ref, lado, len(quadros),
                                    sum(f["dif"] != 0 for f in quadros), max(f["dif"] for f in quadros),
                                    max(f["max"] for f in quadros), mesma_fisica])
else:
    saida.writerow(["pista", "bolinhas", "dpr", "modo", "câmera", "revisão", "sonda", "fase",
                    "operação", "chamadas p50/quadro", "chamadas p50/largada", "tempo bruto p50/quadro (ms)",
                    "quadros ativos", "chamadas p50/quadro ativo", "tempo bruto p50/quadro ativo (ms)"])
    for r in linhas():
        amostras = [a["perfil"] for a in r["amostras"]]
        fases = sorted({(fase, chamada) for a in amostras for fase, ops in a.items() for chamada in ops})
        for fase, chamada in fases:
            medidas = [a.get(fase, {}).get(chamada, [0, 0]) for a in amostras]
            chamadas = median([n for n, _ in medidas])
            ativas = [(n, t) for n, t in medidas if n]
            saida.writerow([*caso(r), r["camera"], r["lado"], r["sonda"], fase, chamada, chamadas,
                            f"{chamadas / r['bolinhas']:.4f}", f"{median([t for _, t in medidas]):.4f}",
                            len(ativas), median([n for n, _ in ativas]), f"{median([t for _, t in ativas]):.4f}"])
