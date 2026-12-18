"""Na raiz da auditoria, após copiar o script para /tmp, passar as pastas dos lotes."""
import gzip
import hashlib
import json
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path


def git(*args):
    return subprocess.check_output(['git', *args])


def registros(dados):
    return [json.loads(l) for l in dados.splitlines()]


def referencia(dpr, w):
    serie = f'f73-rtx-{dpr}-2-w{w}'
    return registros(gzip.decompress(git('show', f'86ca243:bancada/f113/dados/imagens/{serie}.jsonl.gz')))


def conferir(lote, dpr):
    caso = f'tudo-caro-normal-{dpr}-911x697'
    arq, = lote.glob(f'f73-rtx-{dpr}-2-w?_{caso}_72_0.jsonl*')
    w = int(arq.name.split('_')[0][-1])
    dados = arq.read_bytes()
    r = registros(gzip.decompress(dados) if arq.suffix == '.gz' else dados)
    a = r[0]
    assert a['tipo']=='ambiente' and a['canvas']==a['raster']=='enabled'
    assert 'NVIDIA GeForce RTX 4090' in a['renderer'] and a['memory']=='4294967296'
    assert a['base']==git('rev-parse','d0b95ec').decode().strip()
    assert a['cpus']=='8-15' and a['taxa']==1
    sha, total = (lote/'origem').read_text().split()
    assert a['arvores']=={'opt':sha}
    ancora, = [x for x in r if x['tipo']=='ancora']
    assert ancora['intervalo']==ancora['cadencia']==0 and ancora['fim']==72
    assert ancora['total']==int(total) and int(total)%3==0
    fitas = [x for x in r if x['tipo']=='fita']
    controles = [x for x in r if x['tipo']=='controle']
    assert len(fitas)==len(controles)==int(total)
    nav = [x for x in r if x['tipo']=='repeticao']
    assert len(r)==2+len(nav)+len(fitas)+len(controles)
    for y in (0,1):
        ref = referencia(dpr, y)
        assert a['chromium']==ref[0]['chromium']
        p, = [x for x in ref if x['tipo']=='prova' and x['caso']['nome']==caso]
        assert p['worker']==bool(y) and p['custo']==2 and p['quadros']==76 and not p['estados']
        assert p['estadoSHA256']==ancora['estado']
        f = next(x for x in ref if x['tipo']=='fita' and x['caso']==p['caso'] and x['id']=='opt')
        for x in fitas:
            assert x['id']=='opt' and all(x[k]==f[k] for k in ('cameras','cortes','quedas','fases'))
    for x in nav:
        assert x['motivo']=='O módulo do Testar ainda não inicializou' and not x['erros'] and x['caso']==p['caso']
    for x in fitas+controles:
        assert x['caso']==p['caso'] and x['worker'] is bool(w) and x['custo']==2 and x['perfil']=='rtx'
    for n,x in enumerate(controles,1):
        assert x['tomada']==n and x['formato']=='trio' and x['nome']=='opt'
        assert not x['parcial'] and x['estadoSHA256']==ancora['estado']
        assert x['mhz']>0 and x['load1']>=0
        assert len(x['hashes'])==76 and all(re.fullmatch('[0-9a-f]{64}',h) for h in x['hashes'])
    carga = [x['load1'] for x in controles]
    mhz = [x['mhz'] for x in controles]
    assert p['rgba']==([69,72] if dpr==1 else [72])
    for i in p['rgba']:
        alvo = p['quadrosB'][i]
        freq = Counter(x['hashes'][i] for x in controles)
        if freq[alvo]:
            nome = f'{alvo}-{911*dpr}x{697*dpr}.rgba.gz'
            rgba = gzip.decompress((lote/'rgba'/nome).read_bytes())
            assert len(rgba)==911*697*4*dpr*dpr and hashlib.sha256(rgba).hexdigest()==alvo
            assert rgba==gzip.decompress(git('show','687614e:bancada/f114/dados/rgba/'+nome))
        for h in sorted(set(freq)|{alvo}):
            ns = [str(x['tomada']) for x in controles if x['hashes'][i]==h]
            print(lote.name,sha,w,dpr,i,h,int(h==alvo),freq[h],total,min(carga),max(carga),
                  min(mhz),max(mhz),len(nav),(','.join(ns) or '-') if len(ns)<100 else '*',sep='\t')


print('lote sha worker dpr índice hash alvo ocorrências total load_min load_max mhz_min mhz_max navegações_repetidas tomadas'.replace(' ','\t'))
for lote in map(Path,sys.argv[1:]):
    for dpr in (1,2):
        conferir(lote,dpr)
