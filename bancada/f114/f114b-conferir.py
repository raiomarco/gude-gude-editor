"""F114b: confere os lotes da base em 911×697 e conta os hashes dos três alvos.

Uso: python3 -I f114b-conferir.py <tsv|faltam> <rgba-ref> <lote>...
Cada <lote> é uma pasta com os JSONL (ou .jsonl.gz) de um lote e, em rgba/,
os RGBA gravados por ele. <rgba-ref> é bancada/f114/dados/rgba.
Rode na raiz da auditoria: a prova original vem de 86ca243 (F113).
'tsv' imprime as frequências. 'faltam' imprime os casos cujos alvos a base
ainda não reproduziu com RGBA idêntico e sai com 3 se não faltar nenhum.
"""
from collections import Counter
from functools import cache
import gzip
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

base = 'd0b95eca2013a2d4d6f1e82e060cbc415dc1d96b'
candidata = '96a7ae80355789431e8aa210461080595112f09d'
alvos = {
    ('f73-rtx-1-2-w1', 'tudo-caro-normal-1-911x697'): {
        69: '4cff04e3bd90a101058f97057bbf24a06100d0a93b2e296d7e90870ca6300663',
        72: '0af777b503af342d7f7899ec0249edc89ee04cd43e807a629fd4e274e1a5d9a5'},
    ('f73-rtx-2-2-w1', 'tudo-caro-normal-2-911x697'): {
        72: '6544104cbf6d674dde367d29d03d75ae0d65c1aa51445236d85308c28777d8d6'},
}
modo, ref, *lotes = sys.argv[1:]
assert modo in ('tsv', 'faltam')
ref = Path(ref)


def ler(dados):
    return [json.loads(l) for l in dados.splitlines()]


@cache
def serie_f113(serie):
    dados = subprocess.check_output(['git', 'show', f'86ca243:bancada/f113/dados/imagens/{serie}.jsonl.gz'])
    return ler(gzip.decompress(dados))


def rgba_igual(lote, hash_, caso):
    w, h = caso['w']*caso['dpr'], caso['h']*caso['dpr']
    nome = f'{hash_}-{w}x{h}.rgba.gz'
    arquivo = lote/'rgba'/nome
    if not arquivo.exists():
        return False
    dados = gzip.decompress(arquivo.read_bytes())
    assert len(dados) == w*h*4 and hashlib.sha256(dados).hexdigest() == hash_
    assert dados == gzip.decompress((ref/nome).read_bytes()), nome
    return True


def validar(registros, serie, caso):
    orig = serie_f113(serie)
    prova, = [x for x in orig if x['tipo'] == 'prova' and x['caso']['nome'] == caso]
    assert prova['worker'] and prova['custo'] == 2 and not prova['estados']
    assert orig[0]['arvores']['opt'] == candidata
    ambiente = registros[0]
    assert ambiente['tipo'] == 'ambiente' and ambiente['perfil'] == 'rtx'
    assert ambiente['canvas'] == ambiente['raster'] == 'enabled'
    assert 'NVIDIA GeForce RTX 4090' in ambiente['renderer']
    assert ambiente['memory'] == '4294967296' and ambiente['base'] == base
    assert ambiente['chromium'] == orig[0]['chromium']
    ancora, = [x for x in registros if x['tipo'] == 'ancora']
    assert ancora['estado'] == prova['estadoSHA256'] and ancora['intervalo'] == 0
    fitas = [x for x in registros if x['tipo'] == 'fita']
    controles = [x for x in registros if x['tipo'] == 'controle']
    assert len(fitas) == len(controles) == ancora['total']
    repeticoes = [x for x in registros if x['tipo'] == 'repeticao']
    for x in repeticoes:
        assert x['motivo'] == 'O módulo do Testar ainda não inicializou'
        assert not x['erros'] and x['caso'] == prova['caso']
    assert len(registros) == 2+2*len(controles)+len(repeticoes)
    ref_fita = next(x for x in orig if x['tipo'] == 'fita' and x['caso'] == prova['caso'] and x['id'] == 'opt')
    for f in fitas:
        assert f['id'] == 'base'
        for k in ('cameras', 'fases', 'cortes', 'quedas'):
            assert f[k] == ref_fita[k]
    # A F114 não gravava formato nem MHz: os lotes dela são trios.
    formatos = {x.get('formato', 'trio') for x in controles}
    assert len(formatos) == 1
    for x in fitas+controles:
        assert x['caso'] == prova['caso'] and x['worker'] is False
        assert x['perfil'] == 'rtx' and x['custo'] == 2
    for n, x in enumerate(controles, 1):
        assert x['tomada'] == n and not x['parcial'] and x['estadoSHA256'] == ancora['estado']
        assert x['nome'] == 'base'
        assert len(x['hashes']) == 76 and all(re.fullmatch('[0-9a-f]{64}', h) for h in x['hashes'])
    for i, alvo in alvos[(serie, caso)].items():
        assert prova['quadrosB'][i] == alvo
    return prova, controles, formatos.pop()


linhas = []
achados = {}
for lote in map(Path, lotes):
    for (serie, caso), indices in alvos.items():
        caminhos = list(lote.glob(f'{serie}_{caso}_*.jsonl*'))
        if not caminhos:
            continue
        caminho, = caminhos
        dados = caminho.read_bytes()
        if caminho.suffix == '.gz':
            dados = gzip.decompress(dados)
        registros = ler(dados)
        # Lote interrompido: o JSONL parcial não conta.
        ancora = [x for x in registros if x['tipo'] == 'ancora']
        controles = [x for x in registros if x['tipo'] == 'controle']
        if not ancora or len(controles) != ancora[0]['total']:
            print('incompleto', caminho, len(controles), file=sys.stderr)
            continue
        prova, controles, formato = validar(registros, serie, caso)
        cargas = [x['load1'] for x in controles]
        mhz = [x['mhz'] for x in controles if 'mhz' in x] or ['']
        for i, alvo in indices.items():
            contagem = Counter(x['hashes'][i] for x in controles)
            if contagem[alvo]:
                assert rgba_igual(lote, alvo, prova['caso']), (lote, alvo)
                tomadas = [x['tomada'] for x in controles if x['hashes'][i] == alvo]
                achados.setdefault((serie, caso, i), []).append((lote.name, formato, tomadas))
            for h in sorted(set(contagem) | {alvo}):
                linhas.append((lote.name, formato, caso, i, h, int(h == alvo), contagem[h], len(controles),
                               min(cargas), max(cargas), min(mhz), max(mhz)))

if modo == 'tsv':
    print('lote', 'formato', 'caso', 'índice', 'sha256', 'alvo', 'ocorrências', 'tomadas',
          'load1_min', 'load1_max', 'mhz_min', 'mhz_max', sep='\t')
    for l in linhas:
        print(*l, sep='\t')
    for chave, lista in sorted(achados.items()):
        print('#', *chave, 'reproduzido em', *(f'{l}/{f}/tomadas {",".join(map(str, t))}' for l, f, t in lista),
              file=sys.stderr)
    sys.exit(0)
faltam = [(serie, caso) for (serie, caso), indices in alvos.items()
          if any((serie, caso, i) not in achados for i in indices)]
for serie, caso in faltam:
    print(serie, caso)
sys.exit(0 if faltam else 3)
