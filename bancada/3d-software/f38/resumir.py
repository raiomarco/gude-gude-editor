"""Calcula deltas pareados por perfil e registra o maior desvio do A/A."""

import json
import sys
from collections import defaultdict
from pathlib import Path
from statistics import median


def pares(arquivo):
    tomadas = defaultdict(dict)
    for linha in arquivo.read_text().splitlines():
        amostra = json.loads(linha)
        if "caso" not in amostra:
            assert "MemoryMax=4294967296" in amostra["scope"], amostra
            continue
        assert not (amostra.get("falha") or amostra.get("erro") or amostra["erros"]), amostra
        chave = tuple(amostra[k] for k in ("perfil", "caso", "par"))
        tomadas[chave][amostra["rodada"], amostra["lado"]] = amostra
    for chave, dados in sorted(tomadas.items()):
        rodadas = sorted({rodada for rodada, _ in dados})
        assert 3 <= len(rodadas) <= 5, (chave, rodadas)
        yield chave, [(dados[i, "original"], dados[i, "candidata"]) for i in rodadas]


def resumir(arquivo):
    grupos = dict(pares(arquivo))
    controle = next(par for _, _, par in grupos if par in {"control", "v27-controle"})
    for (perfil, caso, par), tomadas in grupos.items():
        aa = grupos[perfil, caso, controle]
        resultado = dict(perfil=perfil, caso=caso, par=par)
        for metrica in ("fps", "desenhoP95", "ritmo"):
            deltas = [100 * (b[metrica] / a[metrica] - 1) for a, b in tomadas]
            deltas_aa = [100 * (b[metrica] / a[metrica] - 1) for a, b in aa]
            contra_aa = [100 * (b[metrica] / c[metrica] - 1)
                         for (_, b), (_, c) in zip(tomadas, aa, strict=True)]
            resultado[metrica] = dict(
                base=median(a[metrica] for a, _ in tomadas),
                candidata=median(b[metrica] for _, b in tomadas),
                delta=median(deltas), pares=deltas,
                ruido=max(map(abs, deltas_aa)),
                contra_aa=median(contra_aa), pares_contra_aa=contra_aa,
            )
        print(json.dumps(resultado, ensure_ascii=False))


if __name__ == "__main__":
    for nome in sys.argv[1:]:
        resumir(Path(nome))
