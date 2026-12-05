#!/usr/bin/env python3
"""Resume as tomadas concluídas; omite combinações incompletas."""
import json
import statistics
import sys
from collections import defaultdict

dados = defaultdict(dict)
with open(sys.argv[1]) as arquivo:
    for linha in arquivo:
        r = json.loads(linha)
        dados[r['pista'], r['bolinhas']][r['rodada'], r['grupo']] = r
grupos = ['original-a', 'otimizado', 'deterministic', 'simd', 'original-b']
print('| Pista | Bolinhas | v2.7 | Otimizado | + deterministic | + SIMD | Tempo v2.7 / otimizado / deterministic / SIMD (s) | A/A |')
print('|---|---:|---:|---:|---:|---:|---|---:|')
for (pista, n), registros in dados.items():
    if any((r, g) not in registros for r in range(1, 6) for g in grupos):
        continue
    med = lambda g, campo: statistics.median(registros[r, g][campo] for r in range(1, 6))
    a, b = med('original-a', 'ms_passo_med'), med('original-b', 'ms_passo_med')
    valores = [med(g, 'ms_passo_med') for g in grupos[:4]]
    tempos = [med(g, 'ms_total') / 1000 for g in grupos[:4]]
    ruido = statistics.median(abs(registros[r, 'original-b']['ms_passo_med'] / registros[r, 'original-a']['ms_passo_med'] - 1) * 100 for r in range(1, 6))
    print(f"| {pista} | {n} | " + ' | '.join(f'{v:.3f}' for v in valores) + ' | ' + ' / '.join(f'{v:.1f}' for v in tempos) + f' | {ruido:.1f}% |')
