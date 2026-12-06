#!/usr/bin/env python3
import argparse
from collections import defaultdict
import json
from pathlib import Path
from statistics import median


PERFIS = ('surge', 'a', 'b')
LADOS = ('original', 'aa', 'otimizado')
PISTAS = {
    'cima1': 'Circuito Espacial',
    'cima2': 'Salões e Turbos',
    'cima3': 'Grande Prêmio',
    'cima4': 'Maratona',
    'tudo-caro': 'Tudo Caro',
}
GESTOS = {'arrasto': 'Arrastar peça', 'camera': 'Arrastar câmera', 'zoom': 'Zoom'}
ROTULOS = {'surge': 'Surge', 'a': 'A', 'b': 'B'}
ORDEM = {'normal': 'Sem queda', 'queda': 'Com queda'}


def registros(arquivo):
    if not arquivo.exists():
        return []
    with arquivo.open(encoding='utf-8') as amostras:
        return [json.loads(linha) for linha in amostras if linha.startswith('{')]


def imprimir_numero(n, casas=2):
    return f'{n:,.{casas}f}'.replace(',', '_').replace('.', ',').replace('_', '.')


def imprimir_ganho(n):
    return ('+' if n >= 0 else '−') + imprimir_numero(abs(n), 1) + '%'


def comparar(rodadas, fps=False):
    trios = [tuple(lados[id] for id in LADOS) for lados in rodadas.values() if lados.keys() >= set(LADOS)]
    if not trios:
        return None
    bases = [(a + aa) / 2 for a, aa, _ in trios]
    alvos = [alvo for _, _, alvo in trios]
    direcao = 1 if fps else -1
    ganhos = [direcao * (alvo - base) / base * 100 for base, alvo in zip(bases, alvos)]
    controles = [abs(a - aa) / base * 100 for (a, aa, _), base in zip(trios, bases)]
    return median(bases), median(alvos), median(ganhos), max(controles), sum(g > 0 for g in ganhos), len(trios)


def linha(nome, resumo, casas=2, extra=''):
    if resumo is None:
        return f'| {nome} | — | — | — | — |{extra}'
    a, b, ganho, aa, favor, total = resumo
    return (f'| {nome} | {imprimir_numero(a, casas)} | {imprimir_numero(b, casas)} | '
            f'{imprimir_ganho(ganho)} ({favor}/{total}) | {imprimir_numero(aa, 1)}% |{extra}')


def cabecalho(nome, unidade, extra=''):
    print(f'| {nome} | v2.7 ({unidade}) | Otimizado ({unidade}) | Ganho (pares favoráveis) | A/A |{extra}')
    print('|---|---:|---:|---:|---:|' + ('---|' if extra else ''))


def resumir_fisica(pasta):
    dados = defaultdict(lambda: defaultdict(dict))
    assinaturas = defaultdict(set)
    nomes = {'A': 'original', 'AA': 'aa', 'B': 'otimizado'}
    for r in registros(pasta / 'fisica.jsonl'):
        chave = r['pista'], r['bolinhas']
        dados[chave][r['rodada']][nomes[r['versao']]] = r['ms_passo_med']
        assinaturas[chave].add(r['assinatura'])
        assert r['passos'] == 3600
    print('## Física\n')
    cabecalho('Pista e bolinhas', 'ms/passo', ' Assinatura |')
    contagem = 0
    for pista in ('cima4', 'cima1', 'cima2', 'cima3'):
        for n in (200, 1000):
            chave = pista, n
            resumo = comparar(dados[chave])
            assert len(assinaturas[chave]) <= 1
            assinatura = next(iter(assinaturas[chave]), '—')
            print(linha(f'{PISTAS[pista]} · {n}', resumo, 3, f' `{assinatura}` |'))
            contagem += bool(resumo and resumo[-1] == 5)
    return contagem


def resumir_edicao(janela):
    print('\n## Editor com 200 peças\n')
    nomes = ('original', 'aa', 'otimizado')
    contagem = 0
    for perfil in ('surge', 'b'):
        print(f'### {ROTULOS[perfil]}\n')
        casos = janela[perfil]
        editor = casos['editor']
        for r in editor.values():
            assert all(t['blocos'] == 200 for t in r.values())
        hashes = {t['codigo']['hash'] for r in editor.values() for t in r.values()}
        assert len(hashes) <= 1, 'Código gerado divergiu'
        for nome, unidade, maior, entradas in [
            ('Cadência', 'FPS', True, {nome: (editor, (id, 'fps')) for id, nome in GESTOS.items()}),
            ('Intervalo p95', 'ms', False, {nome: (editor, (id, 'p95')) for id, nome in GESTOS.items()}),
            ('Ação', 'ms', False, {
                'Gerar código': (editor, ('codigo', 'ms')),
                'Abrir o Testar e acionar Largar': (casos['abrir/editor200/200/simples/1'], ('abrir', 'ateLargar')),
            }),
        ]:
            cabecalho(nome, unidade)
            for rotulo, (rodadas, (grupo, metrica)) in entradas.items():
                resumo = comparar({
                    i: {lado: tomadas[lado][grupo][metrica] for lado in nomes if lado in tomadas}
                    for i, tomadas in rodadas.items()
                }, fps=maior)
                contagem += bool(resumo and resumo[-1] == 3)
                print(linha(rotulo, resumo, 1))
            print()
    return contagem


def resumir_desenho(pasta, janela):
    print('\n## Desenho do Testar com 1.000 bolinhas\n')
    print('Fita em ms/quadro. Janela em FPS, p95 do intervalo entre quadros e p95 da chamada de desenho, ambos em ms. Cada ganho compara as tomadas da mesma rodada.\n')
    contagem = [0, 0]
    for perfil in PERFIS:
        fita = defaultdict(dict)
        for r in registros(pasta / f'fita-{perfil}.jsonl'):
            if r.get('tipo') != 'tomada':
                continue
            fita[r['caso']][r['rodada']] = {
                id: tomada['paredeMs'] / len(tomada['quadrosMs'])
                for id, tomada in zip(r['ids'], r['tomadas'])
            }
        print(f'### {ROTULOS[perfil]}\n')
        print('| Pista | DPR | Modo | Queda | Fita v2.7 → otimizado | Ganho da fita | A/A da fita | FPS v2.7 → otimizado | A/A FPS | Intervalo p95 v2.7 → otimizado | A/A intervalo | Desenho p95 v2.7 → otimizado | A/A desenho p95 |')
        print('|---|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|')
        for dpr in (1, 2):
            for pista in ('cima4', 'tudo-caro'):
                for modo in ('simples', '3d'):
                    for queda in ORDEM:
                        caso = f'{queda}/{pista}/1000/{modo}/{dpr}'
                        desenho = comparar(fita[caso])
                        corrida = janela[perfil][caso]
                        resumo_janela = [
                            comparar({i: {id: r[m] for id, r in lados.items()} for i, lados in corrida.items()}, fps=m == 'fps')
                            for m in ('fps', 'p95', 'desenhoP95')
                        ]
                        colunas = [PISTAS[pista], str(dpr), '3D' if modo == '3d' else 'Simples', ORDEM[queda]]
                        for i, resumo in enumerate((desenho, *resumo_janela)):
                            if resumo is None:
                                colunas.extend(['—'] * (3 if i == 0 else 2))
                                continue
                            a, b, ganho, aa, favor, total = resumo
                            colunas.append(f'{imprimir_numero(a, 1)} → {imprimir_numero(b, 1)}')
                            if i == 0:
                                colunas.append(f'{imprimir_ganho(ganho)} ({favor}/{total})')
                                contagem[0] += total == 5
                            elif i == 1:
                                contagem[1] += total == 3
                            colunas.append(imprimir_numero(aa, 1) + '%')
                        print('| ' + ' | '.join(colunas) + ' |')
        print()
    return tuple(contagem)


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument('pasta', type=Path)
    cli.add_argument('--exigir-completo', action='store_true')
    args = cli.parse_args()
    janela = {perfil: defaultdict(lambda: defaultdict(dict)) for perfil in PERFIS}
    for perfil in PERFIS:
        for r in registros(args.pasta / f'janela-{perfil}.jsonl'):
            if 'lado' in r and 'falha' not in r and not r.get('pausou'):
                janela[perfil][r['caso']][r['rodada']][r['lado']] = r

    print('# Matriz completa da F51\n')
    print('O A/A é a maior diferença entre as duas cópias da v2.7 em relação à média do par. '
          'Valores positivos indicam redução de tempo ou aumento de FPS. O A/A é observado na mesma unidade do ganho.\n')
    fisica = resumir_fisica(args.pasta)
    editor = resumir_edicao(janela)
    fita, corrida = resumir_desenho(args.pasta, janela)
    print(f'Cobertura completa por rodada. Física {fisica}/8 cenários, editor {editor}/16 métricas, fita {fita}/48 cenários e janela {corrida}/48 cenários.')
    if args.exigir_completo and (fisica, editor, fita, corrida) != (8, 16, 48, 48):
        raise SystemExit('Matriz incompleta')


if __name__ == '__main__':
    main()
