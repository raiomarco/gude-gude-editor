#!/usr/bin/env python3
"""Monta as tabelas A7 e escolhe os casos que precisam de perfil."""
import argparse
import collections
import gzip
import json
import math
import statistics
from pathlib import Path

LADOS = ("base", "alvo")
PARTES = (
    ("pisoPlataforma", "Piso"), ("ladrilhos", "Ladr."), ("selecaoLadrilho", "Seleção"),
    ("rampa", "Rampa"), ("sombraPiso", "Sb piso"), ("sombraPlataforma", "Sb plat."),
    ("sombraContato", "Sb contato"), ("paredes", "Par."), ("postesLaterais", "Poste lat."),
    ("postesTopos", "Poste topo"), ("bolinhas", "Bolas"), ("atlas", "Atlas"),
    ("efeitos", "Efeitos"), ("queda", "Queda"), ("fotoQueda", "Foto"), ("sombraApagar", "Apaga sb."), ("turbos", "Turbos"),
    ("canhoes", "Canhão"), ("portais", "Portal"), ("dom", "Placar"),
    ("caminhos", "Path2D"), ("cenario", "Cenário"), ("recorte", "Recorte"), ("outros", "Outros"),
)


def ler(arquivo):
    abrir = gzip.open if str(arquivo).endswith(".gz") else open
    with abrir(arquivo, "rt", encoding="utf-8") as entrada:
        return [json.loads(linha) for linha in entrada]


def percentil(valores, p=0.95):
    ordenados = sorted(valores)
    return ordenados[math.ceil(p * len(ordenados)) - 1]


def metrica(tomada, nome, p=0.95):
    return percentil([q[nome] for q in tomada["quadros"]], p)


def perdidos(tomada):
    # Com 60 Hz, 16,7/16,8 ms ainda podem representar um único vsync.
    return 100 * sum(q["raf"] > 20 for q in tomada["quadros"]) / len(tomada["quadros"])


def base_e_alvo(dados):
    grupos = collections.defaultdict(dict)
    for tomada in dados:
        if "id" in tomada:
            grupo = grupos[tomada["id"]].setdefault(tomada["r"], {})
            assert tomada["lado"] not in grupo, "Tomada repetida"
            grupo[tomada["lado"]] = tomada
    for id_, repeticoes in grupos.items():
        for grupo in repeticoes.values():
            assert tuple(sorted(grupo)) == ("alvo", "base"), f"Par incompleto em {id_}"
            a, b = (grupo[lado] for lado in LADOS)
            for chave in ("assinatura", "cortes", "vivas"):
                assert a[chave] == b[chave], (id_, chave, a[chave], b[chave])
            assert a["estado"] == b["estado"], (id_, "estado inicial")
    return grupos


def selecionar(grupos, alvo=False):
    if alvo:
        return [
            id_ for id_, reps in grupos.items()
            if any(
                veredito(list(reps.values()), f, margem) == "perde"
                for f, margem in ((lambda t: metrica(t, "desenho"), 1), (perdidos, 10))
            ) or any(
                (metrica(p["alvo"], "principal") > 16.7 or metrica(p["alvo"], "raf") > 20)
                and metrica(p["base"], "principal") <= 16.7 and metrica(p["base"], "raf") <= 20
                for p in reps.values()
            )
        ]
    return [
        id_ for id_, reps in grupos.items()
        if any(
            any(q["principal"] > 16.7 or q["raf"] > 20 for q in t["quadros"])
            for par in reps.values() for t in par.values()
        )
    ]


def veredito(pares, funcao, margem):
    deltas = [funcao(par["alvo"]) - funcao(par["base"]) for par in pares]
    if all(d <= -margem for d in deltas):
        return "ganha"
    if all(d >= margem for d in deltas):
        return "perde"
    if all(abs(d) < margem for d in deltas):
        return "empata"
    return "misto"


def dupla(pares, funcao):
    return " → ".join(num(statistics.median(funcao(par[lado]) for par in pares)) for lado in LADOS)


def num(valor):
    return f"{valor:.1f}".replace(".", ",")


def linha(*campos):
    print("|", " | ".join(str(c) for c in campos), "|")


def matriz(grupos):
    print("# Matriz A7 em janela")
    print("\nMedianas dos p95 por tomada. Cada célula vai de v2.7 para otimizado. "
          "A coluna «Vsync perdido» conta intervalos rAF acima de 20 ms. "
          "O veredito exige o mesmo sinal em todos os pares, com pelo menos 1 ms no desenho "
          "ou 10 pontos percentuais na perda de vsync.\n")
    campos = ["Pista / bolinhas / modo / DPR / câmera / queda", "Desenho (ms)", "Principal (ms)",
              "rAF (ms)", "Vsync perdido (%)", "Desenho", "Cadência"]
    linha(*campos)
    linha(*["---"] * len(campos))
    def desenho(t):
        return metrica(t, "desenho")

    for id_, reps in grupos.items():
        pares = list(reps.values())
        linha(id_.replace("/", " · "), dupla(pares, desenho), dupla(pares, lambda t: metrica(t, "principal")),
              dupla(pares, lambda t: metrica(t, "raf")), dupla(pares, perdidos),
              veredito(pares, desenho, 1), veredito(pares, perdidos, 10))


def decompor(dados):
    print("# Perfis A7 dos quadros lentos")
    print("\nTempos em ms nas tomadas perfiladas. As partes são **exclusivas na chamada na thread principal**. "
          "O recorte mostra a média das três janelas com maior duração de principal ou intervalo rAF. "
          "As partes abaixo de 0,05 ms ficam implícitas. A coluna do pipeline usa o p95 de cada fila "
          "no intervalo entre marcas. As filas podem se sobrepor.\n")
    linha("Cenário", "Revisão", "Principal / rAF p95", "Desenho CPU / relógio p95",
          "Raster worker / raster GPU / comandos GPU / compositor / DOM p95", "Partes nas três janelas mais longas")
    linha("---", "---", "---", "---", "---", "---")
    for t in dados:
        if "trace" not in t:
            continue
        q = sorted(t["quadros"], key=lambda q: max(q["principal"], q["raf"]), reverse=True)[:3]
        partes = []
        for nome, rotulo in PARTES:
            ms = statistics.mean(x["partes"]["tempos"].get(nome, 0) for x in q)
            if ms >= 0.05:
                partes.append((ms, rotulo))
        partes.sort(reverse=True)
        fases = t["trace"]["quadros"]
        principal = " / ".join(num(metrica(t, k)) for k in ("principal", "raf"))
        cpu = " / ".join(num(percentil([q[k] for q in fases])) for k in ("desenhoCPU", "desenhoParede"))
        pipeline = " / ".join(num(percentil([q[k] for q in fases]))
                              for k in ("rasterWorker", "rasterGPU", "gpuComandos", "compositor", "dom"))
        linha(t["id"].replace("/", " · "), t["lado"], principal, cpu, pipeline,
              " · ".join(f"{rotulo} {num(ms)}" for ms, rotulo in partes))


def principal():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("acao", choices=["matriz", "selecionar", "selecionar-alvo", "perfis"])
    cli.add_argument("arquivos", type=Path, nargs="+")
    op = cli.parse_args()
    dados = [d for arquivo in op.arquivos for d in ler(arquivo)]
    if op.acao == "perfis":
        decompor(dados)
        return
    grupos = base_e_alvo(dados)
    if op.acao.startswith("selecionar"):
        print("\n".join(selecionar(grupos, alvo=op.acao.endswith("alvo"))))
    else:
        matriz(grupos)


if __name__ == "__main__":
    principal()
