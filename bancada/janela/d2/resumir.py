#!/usr/bin/env python3
"""Confere os três pares e resume as tomadas da D2."""

import argparse
from collections import defaultdict
import gzip
import json
from math import ceil
from statistics import median


def ler(arquivo):
    abrir = gzip.open if arquivo.endswith(".gz") else open
    with abrir(arquivo, "rt", encoding="utf-8") as entrada:
        return [json.loads(linha) for linha in entrada]


def p95(valores):
    return sorted(valores)[ceil(0.95 * len(valores)) - 1]


def metricas(tomada):
    quadros = tomada["quadros"]
    cortes = [q["principal"] for q in quadros if q["corte"]]
    return {
        "principal": p95([q["principal"] for q in quadros]),
        "raf": p95([q["raf"] for q in quadros]),
        "perdas": 100 * sum(q["raf"] > 20 for q in quadros) / len(quadros),
        **({"primeiro corte": cortes[0], "demais cortes": median(cortes[1:])} if cortes else {}),
    }


def conferir(pares, quadros):
    assert set(pares) == {0, 1, 2}, "Esperava três pares"
    primeira_ordem = [t["lado"] for t in pares[0]]
    assert set(primeira_ordem) == {"base", "alvo"}
    for r, par in sorted(pares.items()):
        ordem = primeira_ordem[::-1] if r % 2 else primeira_ordem
        assert [t["lado"] for t in par] == ordem, "Ordem dos pares não alternou"
        a, b = par
        for chave in ("estado", "assinatura", "cortes", "vivas"):
            assert a[chave] == b[chave], (a["id"], r, chave)
        assert len(a["quadros"]) == len(b["quadros"]) == quadros
        assert [q["corte"] for q in a["quadros"]] == [q["corte"] for q in b["quadros"]]


MARGENS = {"principal": 1.0, "raf": 15.0, "perdas": 10.0, "primeiro corte": 1.0, "demais cortes": 1.0}


def veredito(chave, valores):
    deltas = [b[chave] - a[chave] for a, b in valores]
    margem = MARGENS[chave]
    if all(d <= -margem for d in deltas):
        return "ganha"
    if all(d >= margem for d in deltas):
        return "perde"
    if all(abs(d) < margem for d in deltas):
        return "empata"
    return "misto"


def num(valor):
    return f"{valor:.1f}".replace(".", ",")


def linha(*campos):
    print("| " + " | ".join(campos) + " |")


def resumir(arquivo, pares_individuais):
    cabecalho, *tomadas = ler(arquivo)
    grupos = defaultdict(lambda: defaultdict(list))
    for tomada in tomadas:
        grupos[tomada["id"]][tomada["r"]].append(tomada)
    assert len(grupos) == cabecalho["casos"]
    quadro_n = int(cabecalho["op"]["quadros"])
    carga = [t["carga1min"] for t in tomadas]
    revisoes = cabecalho["revisoes"]
    print(f"\n## `{revisoes['base']}` → `{revisoes['alvo']}` · {arquivo.split('/')[-1]}\n")
    print(f"{len(grupos)} cenários, {len(tomadas)} tomadas, {quadro_n} quadros por tomada. "
          f"Load1 {num(min(carga))}–{num(max(carga))}.\n")
    titulos = ["Cenário", "Principal p95 (ms)", "rAF p95 (ms)", "rAF >20 ms (%)",
               "Primeiro corte (ms)", "Demais cortes (ms)"]
    linha(*titulos)
    linha(*["---"] * len(titulos))
    for cenario, pares in grupos.items():
        conferir(pares, quadro_n)
        valores = []
        for _, par in sorted(pares.items()):
            base, alvo = sorted(par, key=lambda t: t["lado"] == "alvo")
            valores.append((metricas(base), metricas(alvo)))
        celulas = []
        for chave in MARGENS:
            if chave not in valores[0][0]:
                celulas.append("—")
                continue
            if pares_individuais:
                dados = " / ".join(f"{num(a[chave])} → {num(b[chave])}" for a, b in valores)
            else:
                dados = " → ".join(num(median(p[lado][chave] for p in valores)) for lado in (0, 1))
            celulas.append(f"{dados} ({veredito(chave, valores)})")
        linha(cenario, *celulas)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("arquivos", nargs="+")
    cli.add_argument("--pares", action="store_true", help="mostrar os três pares em vez das medianas")
    args = cli.parse_args()
    for arquivo in args.arquivos:
        resumir(arquivo, args.pares)
