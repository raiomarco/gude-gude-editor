import collections
import gzip
import json
import sys
from pathlib import Path


def linhas(arquivo):
    abrir = gzip.open if arquivo.suffix == '.gz' else open
    with abrir(arquivo, 'rt') as origem:
        for linha in origem:
            if linha.startswith('{'):
                yield json.loads(linha)


def quadro_de_referencia(arquivo):
    for linha in linhas(arquivo):
        if (linha.get('tipo') == 'pixels' and linha['base'] == 'c'
                and linha['id'] == 'cima1' and linha['dpr'] == 2
                and linha['worker'] and linha['custo'] == 2 and linha['modo'] == '3d'):
            assert linha['a']['dados'] == linha['aa']['dados']
            return linha['a']['dados']
    raise ValueError('Referência histórica ausente')


referencia = quadro_de_referencia(Path(sys.argv[1]))
for caminho in map(Path, sys.argv[2:]):
    contagens = collections.defaultdict(collections.Counter)
    divergencias = collections.defaultdict(collections.Counter)
    perfis = []
    for tomada in linhas(caminho):
        if tomada['tipo'] == 'ambiente':
            perfis.append(tomada)
        if tomada['tipo'] != 'tomada':
            continue
        versao = tomada['versao']
        quadros = tomada['dados']
        assert len(quadros) in (31, 43)
        assert tomada['quadro'] == quadros[30]
        contagens[versao][quadros[30]['rgba']] += 1
        for i, (quadro, original) in enumerate(zip(quadros, referencia, strict=False), 1):
            metadados = ('fase', 'camera', 'checkpoint', 'passos')
            assert all(quadro[k] == original[k] for k in metadados), (versao, tomada['numero'], i)
            if quadro['rgba'] != original['rgba']:
                divergencias[versao][f"{i}/{quadro['rgba']}"] += 1
    print(json.dumps({'arquivo': caminho.name, 'perfis': perfis, 'quadro31': contagens,
                      'quadrosDiferentes': divergencias}, ensure_ascii=False))
