#!/usr/bin/env python3
"""Resume os deltas pareados das tomadas completas emitidas por medir.mjs."""
import argparse
import gzip
import json
from collections import defaultdict
from pathlib import Path
from statistics import median


def ler(arquivo):
    abrir = gzip.open if arquivo.suffix == ".gz" else open
    with abrir(arquivo, "rt", encoding="utf8") as entrada:
        return [json.loads(linha) for linha in entrada]


def comparar(tomadas, metrica):
    por_rodada = defaultdict(list)
    for tomada in tomadas:
        por_rodada[tomada["rodada"]].append(tomada)
    deltas = defaultdict(list)
    bases = []
    for rodada in por_rodada.values():
        ordem = rodada[0]["ordem"]
        if len(rodada) != len(ordem):
            continue
        rodada.sort(key=lambda t: t["posicao"])
        if [t["id"] for t in rodada] != ordem or ordem[0] != ordem[-1] or ordem[0] != "base":
            raise ValueError("Ordem inesperada na rodada")
        if metrica == "porQuadro":
            if not rodada[0].get("entrelaçar"):
                continue
            inicio = rodada[0]["quadrosMs"]
            fim = rodada[-1]["quadrosMs"]
            bases.extend([len(inicio) * median(inicio), len(fim) * median(fim)])
            for tomada in rodada[1:-1]:
                relativos = [
                    100 * (1 - 2 * ms / (a + b))
                    for ms, a, b in zip(tomada["quadrosMs"], inicio, fim, strict=True)
                    if a + b > 0
                ]
                if relativos:
                    deltas[tomada["id"]].append(median(relativos))
            continue
        if any(t[metrica] is None for t in rodada):
            continue
        inicial, final = rodada[0][metrica], rodada[-1][metrica]
        bases.extend([inicial, final])
        for tomada in rodada[1:-1]:
            posicao = 0.5 if tomada.get("entrelaçar") else tomada["posicao"] / (len(ordem) - 1)
            controle = inicial + (final - inicial) * posicao
            if controle > 0:
                deltas[tomada["id"]].append(100 * (1 - tomada[metrica] / controle))
    return bases, deltas


def pct(valor, sinal=False):
    return (f"{valor:+.1f}" if sinal else f"{valor:.1f}").replace(".", ",") + "%"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("arquivos", type=Path, nargs="+")
    parser.add_argument("--metrica", choices=("paredeMs", "emitirMs", "flushMs", "cpuMs", "porQuadro"), default="paredeMs")
    args = parser.parse_args()
    grupos = defaultdict(list)
    configs = {}
    for arquivo in args.arquivos:
        for linha in ler(arquivo):
            chave = tuple(linha[k] for k in ("base", "modo", "perfil"))
            if linha["tipo"] == "config":
                configs[chave] = linha
            elif linha["tipo"] == "tomada":
                grupos[chave].append(linha)
    alvos = sorted({t["id"] for ts in grupos.values() for t in ts if t["id"] not in {"base", "aa"}})
    cabecalho = ["Base", "Modo", "Perfil", "Pares", "Base ms/quadro", "A/A med. abs.", "A/A máx. abs.", *alvos]
    print("| " + " | ".join(cabecalho) + " |")
    print("| " + " | ".join(["---"] * len(cabecalho)) + " |")
    for chave, tomadas in sorted(grupos.items()):
        bases, ds = comparar(tomadas, args.metrica)
        if not bases or not ds["aa"]:
            continue
        ruido = [abs(d) for d in ds["aa"]]
        celulas = [
            chave[0][:7], chave[1], chave[2].upper(), str(len(ruido)),
            f"{median(bases) / configs[chave]['quadros']:.2f}".replace(".", ","),
            pct(median(ruido)), pct(max(ruido)),
        ]
        for alvo in alvos:
            valores = ds[alvo]
            celulas.append(
                f"{pct(median(valores), sinal=True)} ({sum(v > 0 for v in valores)}/{len(valores)})" if valores else "—"
            )
        print("| " + " | ".join(celulas) + " |")


if __name__ == "__main__":
    main()
