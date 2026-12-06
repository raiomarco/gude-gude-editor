#!/usr/bin/env python3
"""Resume JSONL da F42 ou a sua cópia gzip."""
import argparse
import gzip
import json
import math
from collections import defaultdict
from statistics import median


def ler(caminho):
    abrir = gzip.open if caminho.endswith(".gz") else open
    with abrir(caminho, "rt", encoding="utf-8") as arquivo:
        return [json.loads(linha) for linha in arquivo]


def perfil(linhas):
    for d in linhas:
        if "gesto" not in d:
            continue
        v8 = d["cpu"]
        modulos = {k: v for k, v in v8["modulos"].items() if k.endswith(".js")}
        total = sum(modulos.values())
        print(f"\n{d['n']} {d['gesto']} | {total / 1000:.1f} ms de amostras atribuídas ao JS do app")
        print("Módulos", ", ".join(f"{k} {100 * v / total:.1f}%" for k, v in
                                  sorted(modulos.items(), key=lambda par: -par[1])))
        funcoes = defaultdict(int)
        for grupo in (v8["proprio"], v8["chamadorJS"]):
            for k, v in grupo.items():
                funcoes[k] += v
        relevantes = ("editor.js:", "desenho.js:")
        print("Funções", ", ".join(f"{k} {100 * v / total:.1f}%" for k, v in
                                  sorted(funcoes.items(), key=lambda par: -par[1]) if k.startswith(relevantes))[:560])
        if d.get("etapa"):
            etapas = d["etapa"]
            duracoes = {k: v["cpu"] for k, v in etapas.items()}
            total_etapas = sum(duracoes.values())
            print("Canvas, CPU da thread", f"{total_etapas:.1f} ms",
                  ", ".join(f"{k} {100 * v / total_etapas:.1f}%" for k, v in
                            sorted(duracoes.items(), key=lambda par: -par[1])))
        if "trace" in d:
            print("Chromium, % da janela", ", ".join(
                f"{k} {100 * v['ms'] / d['ms']:.2f}%" for k, v in d["trace"].items()))
        n_eventos = len(d["tempos"])
        eventos = [(x["nome"], x.get("evento"), x.get("desenho")) for x in d["tempos"]]
        if n_eventos <= 3:
            print("Eventos, handler e desenho em ms", eventos)
        else:
            quadro = [x[1] for x in d.get("quadros", [])]
            if quadro:
                print(f"Quadro síncrono mediano {median(quadro):.2f} ms")


def percentil(dados, p):
    return sorted(dados)[math.ceil(len(dados) * p) - 1]


def ganho(base, candidato):
    return 100 * (base - candidato) / base


def pares(linhas):
    por_cenario = defaultdict(lambda: defaultdict(dict))
    for d in linhas:
        if "rodada" not in d:
            continue
        chave = d["base"], d["taxa"], d["caso"], d["n"], d["gesto"]
        por_cenario[chave][d["rodada"]][d["lado"] if d["lado"] != "B" else d["ref"]] = d
    for chave, rodadas in sorted(por_cenario.items()):
        candidatas = sorted(set().union(*(r.keys() for r in rodadas.values())) - {"A1", "A2"})
        for candidata in candidatas:
            trios = [(r["A1"], r[candidata], r["A2"]) for r in rodadas.values()
                     if {"A1", candidata, "A2"} <= r.keys()]
            modos = {
                "evento→quadro": lambda d: median([x["desenho"] for x in d["tempos"]
                                                  if x["nome"] in {"movimento", "roda"} and x["desenho"] is not None]),
                "desenho síncrono": lambda d: median([x[1] for x in d["quadros"]]),
            }
            if trios and "fps" in trios[0][0]:
                modos["FPS"] = lambda d: d["fps"]
            for medida, valor in modos.items():
                vals = [(valor(a1), valor(b), valor(a2)) for a1, b, a2 in trios]
                if not vals:
                    continue
                controles = [(a1 + a2) / 2 for a1, _, a2 in vals]
                aa = [abs(ganho(a, a1)) * 2 for a, (a1, _, _) in zip(controles, vals)]
                deltas = [ganho(a, b) for a, (_, b, _) in zip(controles, vals)]
                if medida == "FPS":
                    deltas = [-x for x in deltas]
                print(f"{' '.join(map(str, chave))} | {candidata} | {medida} | "
                      f"{median(controles):.2f} → {median([b for _, b, _ in vals]):.2f} | "
                      f"{median(deltas):+.1f}% | A/A med {median(aa):.1f}% "
                      f"p80 {percentil(aa, .8):.1f}% máx {max(aa):.1f}% | "
                      f"{sum(x > 0 for x in deltas)}/{len(deltas)}")


def prova(linhas):
    casos = [d for d in linhas if "divergencias" in d]
    por_candidato = defaultdict(list)
    for caso in casos:
        por_candidato[caso["base"], caso["ref"]].append(caso)
    for (base, ref), dados in sorted(por_candidato.items()):
        falhas = [(d, e) for d in dados for e in d["divergencias"]]
        diferentes = sum(e["pixels"] for _, e in falhas)
        estados = sum(e["estado"] for _, e in falhas)
        print(base, ref, f"{len(dados)} casos, {sum(d['quadros'] for d in dados)} quadros, {diferentes} RGBA e {estados} estados diferentes")
        for d, e in falhas[:12]:
            print(f"  {d['caso']} {d['n']} {d['gesto']} {e}")


def fita(linhas):
    grupos = defaultdict(list)
    for linha in linhas:
        if "amostras" in linha:
            chave = tuple(linha[k] for k in ("base", "ref", "taxa", "n", "gesto", "perto"))
            grupos[chave].append(linha)
    for chave, grupo in sorted(grupos.items()):
        for tipo in ("emissão", "emissão e leitura"):
            rodadas = []
            for linha in grupo:
                amostras = linha["amostras"]
                controles, candidatas, aa, ganhos = [], [], [], []
                for i, fase in enumerate(amostras[0][0]):
                    if fase["nome"] not in {"movimento", "roda"}:
                        continue
                    tempos = [[replay[k][i] for replay in amostras] for k in range(3)]
                    if any(t["desenho"] is None for lado in tempos for t in lado):
                        continue
                    a1, a2, b = [median([t["desenho"] + (t["flush"] if tipo.endswith("leitura") else 0)
                                        for t in lado]) for lado in tempos]
                    a = (a1 + a2) / 2
                    if not a:
                        continue
                    controles.append(a)
                    candidatas.append(b)
                    aa.append(abs(a1 - a2) * 100 / a)
                    ganhos.append(ganho(a, b))
                if ganhos:
                    rodadas.append((median(controles), median(candidatas), median(aa), median(ganhos), len(ganhos)))
            if not rodadas:
                continue
            controles, candidatas, aa, ganhos, quadros = zip(*rodadas)
            base, ref, taxa, n, gesto, perto = chave
            print(f"{base} {ref} {taxa} {n} {gesto} {'perto' if perto else 'longe'} | {tipo} | "
                  f"{median(controles):.2f} → {median(candidatas):.2f} | {median(ganhos):+.1f}% | "
                  f"A/A med {median(aa):.1f}% máx {max(aa):.1f}% | "
                  f"{sum(x > 0 for x in ganhos)}/{len(ganhos)} | {sum(quadros)} poses")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("modo", choices=("perfil", "pares", "prova", "fita"))
    parser.add_argument("arquivos", nargs="+")
    args = parser.parse_args()
    globals()[args.modo]([d for arq in args.arquivos for d in ler(arq)])
