"""Confronta as fitas dos trios com o estado e os SHA-256 da F113."""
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
publicada = 'cea94e1010d961232c3e26d91ea0de82e89781f3'
candidata = '96a7ae80355789431e8aa210461080595112f09d'
pasta = Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent/'dados'


def arquivo(nome):
    return subprocess.check_output(['git','show','86ca243:bancada/f113/dados/imagens/'+nome])


def ler(dados):
    return [json.loads(l) for l in dados.splitlines()]


@cache
def serie_f113(serie):
    return ler(gzip.decompress(arquivo(serie+'.jsonl.gz')))


def pixels(hash_, caso):
    w, h = caso['w']*caso['dpr'], caso['h']*caso['dpr']
    nome = f'rgba/{hash_}-{w}x{h}.rgba.gz'
    dados = gzip.decompress((pasta/nome).read_bytes())
    assert len(dados) == w*h*4 and hashlib.sha256(dados).hexdigest()==hash_
    assert dados == gzip.decompress(arquivo(nome))


def validar(registros, lado, sha, serie, caso, indices):
    orig = serie_f113(serie)
    prova, = [x for x in orig if x['tipo']=='prova' and x['caso']['nome']==caso]
    assert prova['worker'] and prova['custo']==2 and not prova['estados']
    assert prova['rgba']==list(indices) and prova['quadros']==76
    assert orig[0]['arvores']['opt']==candidata
    ambiente = registros[0]
    assert ambiente['tipo']=='ambiente' and ambiente['perfil']=='rtx'
    assert ambiente['canvas']==ambiente['raster']=='enabled'
    assert 'NVIDIA GeForce RTX 4090' in ambiente['renderer']
    assert ambiente['memory']=='4294967296' and ambiente['base']==base
    assert ambiente['chromium']==orig[0]['chromium']
    if lado!='base':
        assert ambiente['arvores']['opt']==sha
    ancora, = [x for x in registros if x['tipo']=='ancora']
    assert ancora['estado']==prova['estadoSHA256'] and ancora['intervalo']==0
    fitas = [x for x in registros if x['tipo']=='fita']
    controles = [x for x in registros if x['tipo']=='controle']
    assert len(fitas)==len(controles)==ancora['total'] and len(controles)%3==0
    # Navegação repetida antes da abertura da fita, sem amostra de imagem.
    repeticoes = [x for x in registros if x['tipo']=='repeticao']
    for x in repeticoes:
        assert x['motivo']=='O módulo do Testar ainda não inicializou'
        assert not x['erros'] and x['caso']==prova['caso']
    assert len(registros)==2+2*len(controles)+len(repeticoes)
    ref = next(x for x in orig if x['tipo']=='fita' and x['caso']==prova['caso'] and x['id']=='opt')
    for f in fitas:
        assert f['id']==('base' if lado=='base' else 'opt')
        for k in ('cameras','fases','cortes','quedas'):
            assert f[k]==ref[k]
    for x in fitas+controles:
        assert x['caso']==prova['caso'] and x['worker']==(lado!='base')
        assert x['perfil']=='rtx' and x['custo']==2
    for n,x in enumerate(controles,1):
        assert x['tomada']==n and not x['parcial'] and x['estadoSHA256']==ancora['estado']
        assert len(x['hashes'])==76 and all(re.fullmatch('[0-9a-f]{64}',h) for h in x['hashes'])
    cargas = [x['load1'] for x in controles]
    for i,(alvo,anteriores) in indices.items():
        assert prova['quadrosB'][i]==alvo
        contagem = Counter(x['hashes'][i] for x in controles)
        if contagem[alvo]:
            pixels(alvo,prova['caso'])
        for h in sorted(set(contagem)|{alvo}):
            print(lado,caso,i,h,int(h==alvo),contagem[h],len(controles),anteriores,
                  min(cargas),max(cargas),sep='\t')


alvos = {}
for linha in arquivo('frequencias.tsv').decode().splitlines()[1:]:
    serie,caso,i,h,n,total,b = linha.split('\t')
    if n=='0' and b=='1':
        alvos.setdefault((serie,caso),{})[int(i)]=(h,int(total))
assert len(alvos)==3 and sum(map(len,alvos.values()))==5
print('versão','caso','índice','sha256','alvo','ocorrências','tomadas','base_F113','load1_min','load1_max',sep='\t')
for lado,sha in [('base',base),('opt',publicada)]:
    if lado=='opt' and not (pasta/lado).exists():
        continue
    for (serie,caso),indices in alvos.items():
        caminho, = (pasta/lado).glob(serie+'_'+caso+'_*.jsonl*')
        dados = caminho.read_bytes()
        if caminho.suffix=='.gz':
            dados = gzip.decompress(dados)
        validar(ler(dados),lado,sha,serie,caso,indices)
