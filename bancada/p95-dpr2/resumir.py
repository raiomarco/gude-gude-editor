#!/usr/bin/env python3
"""Resume as tomadas válidas e compara as três versões por rodada."""

import argparse
from collections import defaultdict
import gzip
import json
from pathlib import Path
from statistics import median

LADOS = ('original', 'aa', 'otimizado', 'antes')
METRICAS = ('p95', 'mediaIntervalo', 'fps', 'fisicaP95', 'desenhoP95', 'ritmo')


def ler(arquivos):
    rodadas = {}
    for caminho in arquivos:
        grupos = defaultdict(dict)
        abrir = gzip.open if caminho.suffix == '.gz' else open
        with abrir(caminho, 'rt', encoding='utf-8') as entrada:
            for linha in entrada:
                r = json.loads(linha)
                if 'lado' not in r:
                    continue
                chave = r['caso'], r['rodada']
                if r['lado'] in grupos[chave]:
                    raise ValueError(f'Tomada duplicada em {caminho}: {chave}, {r["lado"]}')
                grupos[chave][r['lado']] = r
        for chave, grupo in grupos.items():
            if set(grupo) != set(LADOS) or any('falha' in r for r in grupo.values()):
                continue
            for r in grupo.values():
                assert r['ms'] >= 20000 and len(r['amostras']) == r['quadros'] >= 21, r
                assert r['modoReal'] == '3d' and r['sintese']['n'] == 1000 and r['passos'] > 0, r
                assert not r['erro'] and not r['pausou'], r
                assert len(r['cortes']) >= 2 if r['caso'].startswith('queda/') else not r['cortes'], r
            rodadas[chave] = grupo
    return rodadas


def comparar(grupos):
    resultado = {}
    for metrica in METRICAS:
        controles = [(g['original'][metrica] + g['aa'][metrica]) / 2 for g in grupos]
        aa = [100 * abs(g['original'][metrica] - g['aa'][metrica]) / a for g, a in zip(grupos, controles)]
        valores = {'v27': median(controles), 'aa': max(aa), 'aa_rodadas': aa}
        for lado in ('otimizado', 'antes'):
            tomadas = [g[lado][metrica] for g in grupos]
            deltas = [100 * (b / a - 1) for a, b in zip(controles, tomadas)]
            valores[lado] = {
                'mediana': median(tomadas),
                'delta': median(deltas),
                'aumentos': sum(d > 0 for d in deltas),
                'deltas': deltas,
            }
        resultado[metrica] = valores
    resultado['rodadas'] = [{
        lado: {m: grupo[lado][m] for m in ('p95', 'mediaIntervalo', 'fps')}
        for lado in LADOS
    } for grupo in grupos]
    return resultado


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('arquivos', type=Path, nargs='+')
    parser.add_argument('--parcial', action='store_true')
    args = parser.parse_args()
    rodadas = ler(args.arquivos)
    casos = [r['caso'] for r in json.loads(Path(__file__).with_name('plano.json').read_text())]
    agrupadas = {caso: [rodadas[caso, i] for i in range(1, 6) if (caso, i) in rodadas] for caso in casos}
    faltam = [(caso, i) for caso in casos for i in range(1, 6) if (caso, i) not in rodadas]
    if faltam and not args.parcial:
        parser.error(f'falta uma rodada válida para cada par {faltam}')
    resultado = {caso: comparar(grupos) for caso, grupos in agrupadas.items() if grupos}
    print(json.dumps(resultado, indent=2, ensure_ascii=False))


if __name__ == '__main__':
    main()
