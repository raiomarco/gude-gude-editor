#!/usr/bin/env python3
"""Resume cenários com pelo menos três rodadas completas."""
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
print('| Pista | Bolinhas | v2.7 | Otimizado | + deterministic | + SIMD | A/A | Rodadas |')
print('|---|---:|---:|---:|---:|---:|---:|---:|')
ruidos = []
for (pista, n), registros in sorted(dados.items()):
    rodadas = [r for r in sorted({r for r, _ in registros}) if all((r, g) in registros for g in grupos)]
    if len(rodadas) < 3:
        continue
    valores = [statistics.median(registros[r, g]['ms_passo_med'] for r in rodadas) for g in grupos[:4]]
    pares = [abs(registros[r, 'original-b']['ms_passo_med'] / registros[r, 'original-a']['ms_passo_med'] - 1) * 100
             for r in rodadas]
    ruidos.extend(pares)
    celulas = ' | '.join(f'{v:.3f}'.replace('.', ',') for v in valores)
    ruido = f'{statistics.median(pares):.1f}'.replace('.', ',')
    print(f'| {pista} | {n} | {celulas} | {ruido}% | {len(rodadas)} |')

if ruidos:
    ruido_geral = f'{statistics.median(ruidos):.1f}'.replace('.', ',')
    print(f'\nA/A geral de {ruido_geral}% em {len(ruidos)} pares completos.')
