#!/usr/bin/env python3
"""Resume os JSONL da F25 sem misturar DPR, pista, visual e queda."""
import argparse
import gzip
import json
import math
from collections import defaultdict
from pathlib import Path
from statistics import mean

VERSOES = ("v2", "queda", "otimizado", "candidata", "exp")
ROTEIROS = ("pan", "zoom", "pinca", "vai-volta", "toda", "frente")
DIMENSOES = ("pista", "bolinhas", "modo", "dpr", "queda", "roteiro")
FASES_PARADAS = {"zoom-perto", "zoom-aberto", "pinca-parada", "vai-volta-parada", "vai-volta-enquadrar"}


def ler(caminho):
    abrir = gzip.open if caminho.suffix == ".gz" else open
    with abrir(caminho, "rt", encoding="utf-8") as arquivo:
        for linha in arquivo:
            yield json.loads(linha)


def percentis(valores):
    ordenados = sorted(valores)
    return [ordenados[math.ceil(p * len(ordenados)) - 1] for p in (0.5, 0.95, 0.99, 1)]


def decimal(valor):
    return f"{valor:.2f}".rstrip("0").rstrip(".").replace(".", ",")


def medidas(valores, limiar):
    if not valores:
        return "—"
    tempos = " / ".join(map(decimal, percentis(valores)))
    return f"{tempos} · {sum(v > limiar for v in valores)}/{len(valores)}"


def select(quadros, metrica):
    return [round(q[metrica], 3) for q in quadros if q.get(metrica) is not None]


def pico(quadros):
    return max(quadros, key=lambda q: q["ms"], default=None)


def pico_formatado(q):
    if not q:
        return "—"
    nivel = "" if q["nivel"] is None else f", k={q['nivel']}"
    return f"{decimal(q['ms'])} · passo {q['passo']}, {q['fase']}{nivel}"


def transicoes(quadros):
    return [b for a, b in zip(quadros, quadros[1:]) if a["nivel"] != b["nivel"]]


def emitir(casos, fases, metrica):
    presentes = dict.fromkeys(v for lados in casos.values() for v in lados)
    versoes = [v for v in VERSOES if v in presentes] + [v for v in presentes if v not in VERSOES]
    print("| Pista | Bolinhas | Visual | DPR | Queda | Roteiro | " + " | ".join(versoes) + " |")
    print("|" + " --- |" * (6 + len(versoes)))
    for dimensoes, lados in casos.items():
        celulas = [medidas(select(lados.get(v, []), metrica), 16.7) for v in versoes]
        print("| " + " | ".join([*map(str, dimensoes), *celulas]) + " |")

    if not fases:
        return
    print("\n| Pista | Bolinhas | Visual | DPR | Queda | Roteiro | Versão | Pior início | Pior no meio | Pior troca de nível |")
    print("|" + " --- |" * 10)
    for dimensoes, lados in casos.items():
        for versao, quadros in lados.items():
            gesto = [q for q in quadros if q["fase"] not in FASES_PARADAS]
            inicios = gesto[:1] + [b for a, b in zip(gesto, gesto[1:]) if a["fase"] != b["fase"]]
            meio = [b for a, b in zip(gesto, gesto[1:]) if a["fase"] == b["fase"]]
            troca = transicoes(gesto)
            registro = [*map(str, dimensoes), versao, pico_formatado(pico(inicios)),
                        pico_formatado(pico(meio)), pico_formatado(pico(troca))]
            print("| " + " | ".join(registro) + " |")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("arquivos", type=Path, nargs="+")
    parser.add_argument("--fases", action="store_true")
    parser.add_argument("--metrica", choices=["ms", "raf", "fisica", "entradaMs"], default="ms")
    args = parser.parse_args()
    casos = defaultdict(dict)
    selecoes = defaultdict(list)
    provas = []
    for arquivo in args.arquivos:
        for r in ler(arquivo):
            if "prova" in r:
                provas.append(r)
            if "quadros" in r and r["quadros"] and "ms" in r["quadros"][0]:
                k = tuple(r[d] for d in DIMENSOES)
                casos[k].setdefault(r["versao"], []).extend(q for q in r["quadros"] if q["fase"] != "posicionar")
                if r.get("selecao"):
                    selecoes[r["versao"]].extend(r["selecao"])
    casos = dict(sorted(casos.items(), key=lambda kv: (*kv[0][:-1], ROTEIROS.index(kv[0][-1]))))
    if casos:
        emitir(casos, args.fases, args.metrica)
    for versao, amostras in selecoes.items():
        print(f"Seleção {versao}: {len(amostras)} consultas, média {decimal(mean(amostras))} ms.")
    if provas:
        total = sum(p["total"] for p in provas)
        diferentes = sum(len(p["diferentes"]) for p in provas)
        print(f"Pixels: {total} quadros, {diferentes} com diferenças de RGBA, {len(provas)} roteiros/caso.")
        for p in provas:
            if p["diferentes"]:
                print(p)


if __name__ == "__main__":
    main()
