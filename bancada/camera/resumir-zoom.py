#!/usr/bin/env python3
"""Resume os pares da F26 sem misturar pistas, DPR ou condições de queda."""
import argparse
from collections import Counter, defaultdict
from pathlib import Path
from statistics import median

from resumir import FASES_PARADAS, ROTEIROS, decimal, ler, percentis


def meio_do_gesto(quadros):
    # Em Pista toda, a troca imediata por Home é o primeiro quadro.
    return [q for anterior, q in zip(quadros, quadros[1:])
            if anterior["fase"] == q["fase"] and q["fase"] not in FASES_PARADAS]


def perfil(registros, so_trocas):
    print("| Pista | DPR | Queda | Versão | Roteiro | Passo | Degrau | Quadro | Novos por degrau | Rampa | Geração | Cópias | Turbos | Atlas | Corte | Expulsos |")
    print("|" + " --- |" * 16)
    for r in registros:
        quadros = r["quadros"]
        if so_trocas:
            amostras = [b for a, b in zip(quadros, quadros[1:]) if a["nivel"] != b["nivel"]]
        else:
            amostras = meio_do_gesto(quadros)
        q = max(amostras, key=lambda q: q["ms"])
        tempos = defaultdict(float)
        degraus = Counter()
        expulsos = 0
        for parte, ms, *dados in q["degrau"]:
            tempos[parte] += ms
            if parte == "ladrilho novo":
                degraus[dados[0]] += 1
                expulsos += dados[3]
        partes = ("desenharRampa", "ladrilho novo", "copiarLadrilho", "desenharTurbos",
                  "atlasDasBolinhas", "tirarBlocoDoDesenho")
        linha = [r[k] for k in ("pista", "dpr", "queda", "versao", "roteiro")]
        linha.extend([q["passo"], q["nivel"], decimal(q["ms"]),
                      ", ".join(f"{k}: {n}" for k, n in sorted(degraus.items())) or "—"])
        linha.extend(decimal(tempos[p]) for p in partes)
        print("| " + " | ".join(map(str, [*linha, expulsos])) + " |")


def matriz(registros):
    pares = defaultdict(dict)
    casos = defaultdict(lambda: defaultdict(list))
    cargas = list(zip(*(r["load"] for r in registros)))
    print("Load de 1/5/15 min " + " / ".join(f"{decimal(min(t))}–{decimal(max(t))}" for t in cargas) + ".")
    for r in registros:
        caso = tuple(r[k] for k in ("pista", "dpr", "queda", "roteiro"))
        quadros = [q for q in r["quadros"] if q["fase"] != "posicionar"]
        pico = max(q["ms"] for q in meio_do_gesto(quadros))
        poses = [(q["passo"], q["fase"], q["nivel"], q["pose"], q["blocosCaidos"]) for q in quadros]
        par = pares[caso + (r.get("repeticao", 0),)]
        if par and next(iter(par.values())) != poses:
            raise ValueError(f"Trajetória divergiu em {caso}, repetição {r.get('repeticao', 0)}")
        par[r["versao"]] = poses
        casos[caso][r["versao"]].append((pico, [round(q["ms"], 3) for q in quadros]))
    versoes = list(dict.fromkeys(r["versao"] for r in registros))
    if any(set(par) != set(versoes) for par in pares.values()):
        raise ValueError("Faltam versões em pelo menos um par")
    total = format(sum(len(r["quadros"]) for r in registros), ",").replace(",", ".")
    print(f"\n{len(registros)} rodadas e {total} quadros.")
    print("Cada célula traz pico no meio / p95 / p99 em ms · quadros > 16,7 ms. "
          "Os colchetes trazem a faixa dos picos quando há repetição.")
    print("\n| Pista | DPR | Queda | Roteiro | " + " | ".join(versoes) + " |")
    print("|" + " --- |" * (4 + len(versoes)))
    for caso, lados in sorted(casos.items(), key=lambda item: (*item[0][:3], ROTEIROS.index(item[0][3]))):
        celulas = []
        for versao in versoes:
            picos, amostras = zip(*lados[versao])
            tempos = [t for rodada in amostras for t in rodada]
            _, p95, p99, _ = percentis(tempos)
            pico = decimal(median(picos))
            if len(picos) > 1:
                pico += f" [{decimal(min(picos))}–{decimal(max(picos))}]"
            celulas.append(f"{pico} / {decimal(p95)} / {decimal(p99)} · {sum(t > 16.7 for t in tempos)}/{len(tempos)}")
        print("| " + " | ".join([*map(str, caso), *celulas]) + " |")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("arquivos", nargs="+", type=Path)
    parser.add_argument("--perfil", action="store_true")
    parser.add_argument("--trocas", action="store_true", help="Destaca o maior quadro em que o degrau mudou")
    args = parser.parse_args()
    registros = [r for caminho in args.arquivos for r in ler(caminho) if "quadros" in r]
    if args.perfil or args.trocas:
        perfil(registros, args.trocas)
    else:
        matriz(registros)


if __name__ == "__main__":
    main()
