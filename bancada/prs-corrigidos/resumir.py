#!/usr/bin/env python3
import argparse
import gzip
import json
from collections import defaultdict
from math import ceil
from statistics import median


def registros(arquivo):
    abrir = gzip.open if arquivo.endswith('.gz') else open
    with abrir(arquivo, 'rt', encoding='utf-8') as entrada:
        return [json.loads(linha) for linha in entrada]


def reducao(alvo, base):
    return (1 - alvo / base) * 100


def tempo(dados, metrica, cortes=False):
    def cartao(r):
        return tuple(r.get(c) for c in ('taxa', 'perfil', 'dpr', 'pista', 'vista', 'base', 'quadros'))

    grupos = defaultdict(list)
    fitas = {}
    concluidas = {cartao(r) for r in dados if r['tipo'] == 'tempo'}
    for r in dados:
        chave = cartao(r)
        if r['tipo'] == 'config':
            fitas[chave] = r['fita']['cobertura']['indicesCortes']
        if r['tipo'] == 'tomada' and chave in concluidas:
            grupos[chave].append(r)
    for chave, tomadas in grupos.items():
        print(' / '.join(str(c) for c in chave))
        nomes = tomadas[0]['ordem']
        valores = defaultdict(list)
        totais = defaultdict(list)
        controles = []
        pares = {('sombra', 'rampa'): []} if chave[-2] == '9f7345a' else {}
        if 'atlas' in nomes and 'postes' in nomes:
            pares['atlas', 'postes'] = []
        if 'imagem-2' in nomes:
            pares.update({(controle, 'imagem-2'): [] for controle in ('otimizado-2.7', 'imagem-1') if controle in nomes})
        for r in tomadas:
            n_quadros = r['quadros']
            amostras = r['repeticoes']
            if metrica == 'porQuadro':
                indices = fitas[chave] if cortes else range(n_quadros)
                por_lado = [[median(lote[j]['quadrosMs'][i] for lote in amostras) for i in indices]
                            for j in range(len(nomes))]
            else:
                por_lado = [[median(lote[j][metrica] for lote in amostras) / n_quadros] for j in range(len(nomes))]
            a, aa = por_lado[:2]
            base = [(x + y) / 2 for x, y in zip(a, aa)]
            controles.append(median(abs(reducao(y, x)) for x, y in zip(a, aa) if x > 0))
            totais[nomes[0]].append(sum(base) / len(base))
            for nome, serie in zip(nomes[2:], por_lado[2:]):
                valores[nome].append(median(reducao(x, y) for x, y in zip(serie, base) if y > 0))
                totais[nome].append(sum(serie) / len(serie))
            for (ref, alvo), deltas in pares.items():
                deltas.append(median(reducao(y, x) for x, y in zip(por_lado[nomes.index(ref)], por_lado[nomes.index(alvo)]) if x > 0))
        print(f'  Base {median(totais[nomes[0]]):.2f} ms/quadro · A/A até {max(controles):.1f}%')
        for nome in nomes[2:]:
            ganhos = valores[nome]
            print(f'  {nome}: {median(totais[nome]):.2f} ms · {median(ganhos):+.1f}% ({sum(g > 0 for g in ganhos)}/{len(ganhos)})')
        for (ref, alvo), deltas in pares.items():
            print(f'  {alvo} vs {ref}: {median(deltas):+.1f}% ({sum(g > 0 for g in deltas)}/{len(deltas)})')


def janela(dados, percentil, metrica):
    def reduzir(serie):
        if percentil:
            return sorted(serie)[ceil(0.95 * len(serie)) - 1]
        return sum(serie) / len(serie)

    grupos = defaultdict(dict)
    for r in dados:
        grupos[r['id'], r['vista'], r['dpr']][r['rodada'], r['lado']] = r
    for chave, tomadas in grupos.items():
        rodadas = sorted({rodada for rodada, _ in tomadas})
        lados = ('base', 'aa', 'sombra-corrigida', 'rampa-corrigida')
        ganhos, totais = defaultdict(list), defaultdict(list)
        cortes = set()
        for rodada in rodadas:
            if not all((rodada, lado) in tomadas for lado in lados):
                continue
            registros = [tomadas[rodada, lado] for lado in lados]
            assert len({r['assinatura'] for r in registros}) == 1
            series = [[q[metrica] for q in r['quadros'] if q[metrica] is not None] for r in registros]
            assert all(len(s) == len(series[0]) for s in series)
            cortes.update(q['passo'] for q in registros[0]['quadros'] if q['corte'])
            a, aa = [reduzir(s) for s in series[:2]]
            base = (a + aa) / 2
            totais['base'].append(base)
            for lado, s in zip(lados[1:], series[1:]):
                ms = reduzir(s)
                ganhos[lado].append(reducao(ms, base) if lado != 'aa' else abs(reducao(aa, a)))
                totais[lado].append(ms)
        if totais:
            print(chave, f'cortes nos passos {sorted(cortes)}')
            print(f'  Base {median(totais["base"]):.2f} ms/quadro · A/A até {max(ganhos["aa"]):.1f}%')
            for lado in lados[2:]:
                g = ganhos[lado]
                print(f'  {lado}: {median(totais[lado]):.2f} ms · {median(g):+.1f}% ({sum(v > 0 for v in g)}/{len(g)})')


def soma_total(dados):
    cenas = defaultdict(set)
    rodadas = defaultdict(dict)
    for r in dados:
        perfil = (r['perfil'], r['dpr'])
        cena = (r['pista'], r['vista'])
        if r['tipo'] == 'config':
            cenas[perfil].add(cena)
        if r['tipo'] == 'tomada':
            lados = {nome: median(lote[i]['paredeMs'] for lote in r['repeticoes']) for i, nome in enumerate(r['ordem'])}
            a, aa = r['ordem'][:2]
            rodadas[perfil, r['rodada']][cena] = ((lados[a] + lados[aa]) / 2, lados['otimizado-2.7'], lados['imagem-2'])
    jogos = defaultdict(list)
    for (perfil, _), rodada in rodadas.items():
        if rodada.keys() == cenas[perfil]:
            jogos[perfil].append(tuple(sum(ms) for ms in zip(*rodada.values())))
    for perfil, rodadas in jogos.items():
        base, opt, final = tuple(median(s) for s in zip(*rodadas))
        v27 = median(reducao(f, b) for b, _, f in rodadas)
        vopt = median(reducao(f, o) for _, o, f in rodadas)
        print(f'{perfil} · {len(rodadas)} rodadas · v2.7 {base:.1f} ms · otimizado-2.7 {opt:.1f} ms · imagem-2 {final:.1f} ms')
        print(f'  Ganhos: {v27:+.1f}% vs v2.7 · {vopt:+.1f}% vs otimizado-2.7')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('arquivos', nargs='+')
    parser.add_argument('--metrica', default='porQuadro', choices=['porQuadro', 'paredeMs', 'emitirMs'])
    parser.add_argument('--janela', action='store_true')
    parser.add_argument('--p95', action='store_true')
    parser.add_argument('--intervalo-raf', action='store_true')
    parser.add_argument('--cortes', action='store_true')
    parser.add_argument('--soma-total', action='store_true')
    args = parser.parse_args()
    for arquivo in args.arquivos:
        print(arquivo)
        dados = registros(arquivo)
        if args.janela:
            janela(dados, args.p95, 'intervaloRAF' if args.intervalo_raf else 'ms')
        elif args.soma_total:
            soma_total(dados)
        else:
            tempo(dados, args.metrica, args.cortes)
