#!/usr/bin/env python3
import argparse
import json
import sys
from collections import defaultdict
from itertools import product
from pathlib import Path


FASES = ('abriu', 'carregando-1', 'carregando-2', 'carregando-3',
         'pronto-1', 'pronto-2', 'pronto-3', 'largou-1', 'largou-2', 'largou-3')
IMAGEM = ('rgba', 'canvas', 'abaixoDaBarra')


def ler(caminhos):
    for caminho in caminhos:
        with Path(caminho).open(encoding='utf-8') as arquivo:
            yield from map(json.loads, arquivo)


def imagem(quadro):
    return tuple(quadro[chave] for chave in IMAGEM)


def estado(quadro):
    return {chave: valor for chave, valor in quadro.items() if chave not in IMAGEM}


def agrupar(arquivos):
    grupos = defaultdict(list)
    for registro in ler(arquivos):
        if 'quadros' in registro:
            chave = tuple(registro[k] for k in ('perfil', 'pista', 'modo', 'dpr', 'custo'))
            grupos[chave].append(registro)
    return grupos


argumentos = argparse.ArgumentParser()
argumentos.add_argument('matriz', nargs='+')
argumentos.add_argument('--estabilizado', action='append', default=[])
opcoes = argumentos.parse_args()
grupos = agrupar(opcoes.matriz)
falhas = []
for chave, tomadas in agrupar(opcoes.estabilizado).items():
    original = grupos.get(chave, ())
    referencia = next((r for r in tomadas if r['lado'] == 'v27'), None)
    if not original or referencia is None:
        falhas.append((chave, 'rodada original ou referência ausente'))
        continue
    for i, r in enumerate(original, 1):
        iguais = (r['fisica'] == referencia['fisica'] and
                  r['quadros'][:1] + r['quadros'][2:] == referencia['quadros'][:1] + referencia['quadros'][2:] and
                  estado(r['quadros'][1]) == estado(referencia['quadros'][1]))
        if not iguais:
            falhas.append((chave, i, r['lado'], 'a sincronização mudou o resultado da rodada principal'))
    grupos[chave] = tomadas

esperados = set(product(('rtx', 'software'), ('cima4',), ('simples', '3d'), (1, 2), (2, 9)))
falhas.extend((chave, 'caso ausente') for chave in sorted(esperados - grupos.keys()))
falhas.extend((chave, 'caso inesperado') for chave in sorted(grupos.keys() - esperados))

for chave, tomadas in sorted(grupos.items()):
    bases = [r for r in tomadas if r['lado'] == 'v27']
    candidatas = [r for r in tomadas if r['lado'] == 'candidata']
    if len(bases) < 5 or len(candidatas) != 3 or len(bases) + len(candidatas) != len(tomadas):
        falhas.append((chave, 'tomadas', len(bases), len(candidatas)))
        continue
    if any(tuple(q['fase'] for q in r['quadros']) != FASES for r in tomadas):
        falhas.append((chave, 'fases'))
        continue

    referencia = bases[0]
    variantes = {imagem(r['quadros'][1]) for r in bases}
    resultados = defaultdict(list)
    for i, r in enumerate(tomadas, 1):
        if r['fisica'] != referencia['fisica']:
            resultados[i].append('física')
        for a, b in zip(referencia['quadros'], r['quadros'], strict=True):
            if a['fase'] == 'carregando-1':
                ok = estado(a) == estado(b) and imagem(b) in variantes
            else:
                ok = a == b
            if not ok:
                resultados[i].append(a['fase'])
        if resultados[i]:
            falhas.append((chave, i, r['lado'], resultados[i]))

    print(json.dumps({'caso': chave, 'referencias': len(bases), 'candidatas': len(candidatas),
                      'variantes': sorted(variantes), 'fisica': referencia['fisica'],
                      'divergencias': {i: f for i, f in resultados.items() if f}}, ensure_ascii=False))

print(json.dumps({'casos': len(grupos), 'falhas': falhas}, ensure_ascii=False))
sys.exit(bool(falhas))
