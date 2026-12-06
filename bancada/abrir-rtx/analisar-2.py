#!/usr/bin/env python3
import collections
import json
import sys

registros = [json.loads(linha) for caminho in sys.argv[1:]
             for linha in open(caminho, encoding='utf-8')]
grupos = collections.defaultdict(list)
for registro in registros:
    if 'quadros' in registro:
        grupos[tuple(registro[k] for k in ('pista', 'modo', 'dpr', 'custo'))].append(registro)

falhas = []
for chave, tomadas in grupos.items():
    base = [r for r in tomadas if r['lado'] == 'v27']
    candidatas = [r for r in tomadas if r['lado'] == 'candidata']
    if len(base) < 5 or len(candidatas) != 3:
        falhas.append((chave, 'quantidade', len(base), len(candidatas)))
        continue
    referencia = base[0]
    variantes = {(r['quadros'][1]['rgba'], r['quadros'][1]['canvas']) for r in base}
    for i, r in enumerate(tomadas):
        if r['fisica'] != referencia['fisica']:
            falhas.append((chave, i, 'física'))
        for j, (a, b) in enumerate(zip(referencia['quadros'], r['quadros'], strict=True)):
            if j == 1:
                for k in ('rgba', 'canvas', 'abaixoDaBarra'):
                    a, b = ({kk: vv for kk, vv in a.items() if kk != k},
                            {kk: vv for kk, vv in b.items() if kk != k})
                if a != b or (r['quadros'][1]['rgba'], r['quadros'][1]['canvas']) not in variantes:
                    falhas.append((chave, i, 'carregando-1'))
            elif a != b:
                falhas.append((chave, i, a['fase']))
    print(json.dumps({'caso': chave, 'variantes': sorted(variantes),
                      'candidatas': [(r['quadros'][1]['rgba'], r['quadros'][1]['canvas']) for r in candidatas]}, ensure_ascii=False))
print(json.dumps({'casos': len(grupos), 'falhas': falhas}, ensure_ascii=False))
sys.exit(bool(falhas) or len(grupos) != 8)
