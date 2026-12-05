#!/usr/bin/env python3
"""Compara as tomadas da F33 com a referência de pixels da D2."""

import gzip
import json
import sys
from pathlib import Path


def tomadas(arquivo, lado):
    abrir = gzip.open if arquivo.suffix == ".gz" else open
    with abrir(arquivo, "rt", encoding="utf-8") as entrada:
        cabecalho = json.loads(next(entrada))
        linhas = map(json.loads, entrada)
        resultados = {tomada["id"]: tomada for tomada in linhas if tomada["lado"] == lado}
    assert len(resultados) == cabecalho["casos"], arquivo
    return cabecalho, resultados


def conferir(arquivo, pasta_referencia):
    referencia = pasta_referencia / (arquivo.name.removesuffix(".gz") + ".gz")
    cab_base, base = tomadas(referencia, "base")
    cab_alvo, alvo = tomadas(arquivo, "alvo")
    for chave in ("renderer", "chromium", "node"):
        assert cab_base[chave] == cab_alvo[chave], chave
    assert cab_base["revisoes"]["base"] == cab_alvo["revisoes"]["base"]
    assert base.keys() == alvo.keys(), arquivo
    quadros = 0
    transicoes = 0
    for cenario, original in base.items():
        atual = alvo[cenario]
        for chave in ("id", "dpr", "pista", "n", "modo", "camera", "queda", "intervalo", "fixarZoomApos", "focoTurbo"):
            assert original.get(chave) == atual.get(chave), (cenario, chave)
        for chave, resultado in original["prova"].items():
            assert atual["prova"][chave] == resultado, (cenario, chave)
        quadros += len(atual["prova"]["hashes"])
        transicoes += atual["caminhosConferidos"]
    print(f"{arquivo.name} · {len(alvo)} cenários · {quadros} quadros · {transicoes} transições com comandos conferidos")


if __name__ == "__main__":
    referencia = Path(sys.argv[1])
    for caminho in sys.argv[2:]:
        conferir(Path(caminho), referencia)
