#!/usr/bin/env python3
import argparse
import collections
import gzip
import json
from pathlib import Path
from statistics import median


PERFIS = [('a', 1), ('a', 2), ('b', 1), ('b', 2)]


def dados(arquivo):
    abrir = gzip.open if arquivo.suffix == '.gz' else open
    with abrir(arquivo, 'rt', encoding='utf-8') as entrada:
        return [json.loads(linha) for linha in entrada if linha.strip()]


def total(provas):
    if not provas:
        return '—'
    diferentes = sum(len(p['diferentes']) for p in provas)
    quadros = sum(p['nComparados'] for p in provas)
    return f'**{diferentes}/{quadros}**' if diferentes else f'0/{quadros}'


def matriz(arquivos):
    por_cena = collections.defaultdict(dict)
    meta = {}
    for fonte in arquivos:
        for prova in dados(fonte):
            if prova['tipo'] != 'prova':
                continue
            id_ = prova['id']
            if prova.get('aberto') is not None:
                meta[id_] = (prova['aberto'], prova['sha'][:7], prova['basePR'])
            chave = (prova['perfil'], prova['dpr'], prova['cena'], prova['pista'], prova['vista'])
            por_cena[id_][chave] = prova

    print('| Branch | SHA | Base e escopo | RTX DPR 1 | RTX DPR 2 | Software DPR 1 | Software DPR 2 |')
    print('|---|---|---|---:|---:|---:|---:|')
    def ordem(item):
        id_, (aberto, _, _) = item
        divergiu = any(p['diferentes'] for p in por_cena[id_].values())
        return (not (aberto and divergiu), not aberto, id_)

    for id_, (aberto, sha, base) in sorted(meta.items(), key=ordem):
        provas = list(por_cena[id_].values())
        divergiu = any(p['diferentes'] for p in provas)
        sufixo = ' **aberto**' if aberto and divergiu else ''
        n_telas = len({p['cena'] for p in provas if p['cena'] in ('editor', 'miniaturas', 'testar')})
        escopo = base.replace(';', ',') + (' + telas' if n_telas else '')
        vals = [total([p for p in provas if (p['perfil'], p['dpr']) == chave]) for chave in PERFIS]
        print('| ' + ' | '.join([f'`pr/{id_}`{sufixo}', f'`{sha}`', escopo, *vals]) + ' |')


def por_id(arquivos):
    for fonte in arquivos:
        provas = [p for p in dados(fonte) if p['tipo'] == 'prova']
        ids = dict.fromkeys(p['id'] for p in provas)
        perfis = dict.fromkeys((p['perfil'], p['dpr']) for p in provas)
        print(f'\n{fonte.name}')
        print('| Variante | ' + ' | '.join(f'{perfil}/{dpr}' for perfil, dpr in perfis) + ' |')
        print('|---|' + '---:|' * len(perfis))
        for id_ in ids:
            vals = [total([p for p in provas if p['id'] == id_ and (p['perfil'], p['dpr']) == par]) for par in perfis]
            print('| ' + ' | '.join([f'`{id_}`', *vals]) + ' |')


def tempo(arquivo):
    por_caso = collections.defaultdict(list)
    for t in dados(arquivo):
        if t['tipo'] == 'tomada':
            por_caso[(t['perfil'], t['dpr'], t['pista'], t['vista'], tuple(t['ordem']))].append(t)
    print('| Canvas | DPR | Cena | Variante | Base (ms/quadro) | Variante (ms/quadro) | Delta | A/A | Mais lento em |')
    print('|---|---:|---|---|---:|---:|---:|---:|---:|')
    for (perfil, dpr, pista, vista, ordem), tomadas in por_caso.items():
        bases = []
        aa = []
        duracoes = [list() for _ in ordem[2:]]
        deltas = [list() for _ in ordem[2:]]
        for t in tomadas:
            quadros = [[median(a[i]['quadrosMs'][j] for a in t['repeticoes'])
                        for j in range(t['quadros'])] for i in range(len(ordem))]
            a, b = quadros[:2]
            bases.append((sum(a) + sum(b)) / (2 * len(a)))
            aa.append(median(200 * abs(x - y) / (x + y) for x, y in zip(a, b) if x + y))
            for i, c in enumerate(quadros[2:]):
                duracao = sum(c) / len(c)
                duracoes[i].append(duracao)
                deltas[i].append(100 * (duracao / bases[-1] - 1))
        for id_, duracao, delta in zip(ordem[2:], duracoes, deltas, strict=True):
            canvas = 'Software' if perfil == 'b' else 'RTX'
            print(f'| {canvas} | {dpr} | {pista} · {vista} | `{id_}` | {median(bases):.2f} | '
                  f'{median(duracao):.2f} | {median(delta):+.1f}% | {max(aa):.1f}% | '
                  f'{sum(d > 0 for d in delta)}/{len(delta)} rodadas |')


def main():
    cli = argparse.ArgumentParser(description='Resume as provas e medições da F44 em Markdown.')
    cli.add_argument('modo', choices=('matriz', 'provas', 'tempo'))
    cli.add_argument('arquivos', nargs='+', type=Path)
    args = cli.parse_args()
    if args.modo == 'matriz':
        matriz(args.arquivos)
    elif args.modo == 'provas':
        por_id(args.arquivos)
    else:
        if len(args.arquivos) != 1:
            cli.error('O modo tempo recebe um arquivo.')
        tempo(args.arquivos[0])


if __name__ == '__main__':
    main()
