#!/usr/bin/env python3
"""Resume as três rodadas de cada cenário da F32."""
from argparse import ArgumentParser
import gzip
import json
import math
import statistics
from collections import defaultdict

LADOS = ("base", "rampa-v27", "candidata", "juntos")


def p95(valores):
    return sorted(valores)[math.ceil(0.95 * len(valores)) - 1]


def resumo(arquivos, controle):
    grupos = defaultdict(dict)
    for arquivo in arquivos:
        abrir = gzip.open if arquivo.endswith(".gz") else open
        with abrir(arquivo, "rt", encoding="utf-8") as linhas:
            for linha in linhas:
                r = json.loads(linha)
                cenário = (r["semQueda"], r["id"], r["vista"])
                grupo = grupos[cenário]
                chave = (r["lado"], r["rodada"])
                assert chave not in grupo, (cenário, chave)
                assert (r["dpr"], r["n"], len(r["quadros"])) == (1, 1000, 180)
                grupo[chave] = r

    print("| Pista | Vista | Queda | v2.7 | PR 12 | Piso | Juntos |")
    print("| --- | --- | --- | ---: | ---: | ---: | ---: |")
    esperados = {(queda, pista, vista) for queda in (False, True)
                 for pista in ("cima4", "tudo-caro") for vista in ("toda", "segue")}
    if controle:
        assert grupos and set(grupos) <= {cenário for cenário in esperados if cenário[0]}
    else:
        assert set(grupos) == esperados
    for (normal, pista, vista), grupo in sorted(grupos.items()):
        assert set(grupo) == {(lado, rodada) for lado in LADOS for rodada in (1, 2, 3)}
        referência = grupo["base", 1]
        for r in grupo.values():
            for campo in ("assinatura", "t0", "caidos", "eventos"):
                assert r[campo] == referência[campo], (pista, vista, r["lado"], r["rodada"], campo)
        células = []
        for lado in LADOS:
            rodadas = [grupo[lado, rodada] for rodada in (1, 2, 3)]
            valores = [p95([q["ms"] for q in r["quadros"]]) for r in rodadas]
            detalhes = "/".join(f"{x:.1f}" for x in valores)
            células.append(f"{statistics.median(valores):.1f} ({detalhes})".replace(".", ","))
        print(f"| {pista} | {vista} | {'não' if normal else 'sim'} | {' | '.join(células)} |")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--controle", action="store_true", help="Aceita um recorte da matriz sem queda")
    parser.add_argument("arquivos", nargs="+")
    args = parser.parse_args()
    resumo(args.arquivos, args.controle)
