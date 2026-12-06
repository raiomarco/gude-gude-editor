#!/usr/bin/env python3
import json
import sys
from collections import defaultdict
from statistics import median

for caminho in sys.argv[1:]:
    dados = defaultdict(dict)
    with open(caminho, encoding='utf-8') as arquivo:
        for linha in arquivo:
            r = json.loads(linha)
            if r['tipo'] == 'erro':
                raise ValueError(r)
            if r['tipo'] == 'tomada':
                lados = {nome: tomada['paredeMs'] / len(tomada['quadrosMs'])
                         for nome, tomada in zip(r['ids'], r['tomadas'])}
                assert set(lados) == {'original', 'aa', 'restaurada', 'v27'}
                dados[r['caso']][r['rodada']] = lados
    assert len(dados) == 8, (caminho, len(dados))
    for caso, rodadas in sorted(dados.items()):
        assert set(rodadas) == set(range(1, 6)), (caso, rodadas.keys())
        pares = list(rodadas.values())
        bases = [(r['original'] + r['aa']) / 2 for r in pares]
        aa = max(abs(r['original'] - r['aa']) / b * 100 for r, b in zip(pares, bases))
        custo = [(r['restaurada'] - b) / b * 100 for r, b in zip(pares, bases)]
        print(f"| {caso} | {median(r['v27'] for r in pares):.2f} | {median(bases):.2f} | "
              f"{median(r['restaurada'] for r in pares):.2f} | {median(custo):+.1f}% "
              f"({sum(x > 0 for x in custo)}/5) | {aa:.1f}% |")
