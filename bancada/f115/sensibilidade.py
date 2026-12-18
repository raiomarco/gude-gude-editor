"""Compara canais alterados da fonte com as leituras forçadas na base."""
from pathlib import Path
from functools import lru_cache
import gzip,sys,json,hashlib
import numpy as np
raiz=Path(sys.argv[1])
pastas=['barbase','barbase2']
arquivos={f.name[:64]:f for nome in ['desenho','externo',*pastas] for f in (raiz/nome/'rgba').glob('*-520x520.rgba.gz')}
@lru_cache(maxsize=10)
def fonte(h):
    dados=gzip.decompress(arquivos[h].read_bytes())
    assert hashlib.sha256(dados).hexdigest()==h
    return np.frombuffer(dados,np.uint8)
def obter(prefixo):
    h,=[k for k in arquivos if k.startswith(prefixo)]
    return fonte(h)
ref=obter('650238db')
alvos={h:obter(h) for h in ('bb364a91','f27314c2','a7b3db1a','12a9210c')}
print('dpr','op','canvas','método','mistura','hash','canais','alvo','total_alvo','iguais','comuns',sep='\t')
for nome in pastas:
    for arq in sorted((raiz/nome).glob('*.jsonl')):
        vistos=set()
        for line in arq.open():
            x=json.loads(line)
            if x['tipo']!='controle': continue
            dpr=x['caso']['dpr']
            s=x['sonda']
            for r in s['repeticoes']:
                i=(300+s['ordem']*206 if 'ordem' in s else 0)+r['i']
                h=r['tile']
                if (i,h) in vistos or i>len(s['operacoes']): continue
                vistos.add((i,h))
                v=fonte(h)
                a=v!=ref
                n=np.count_nonzero(a)
                for alvo,w in alvos.items():
                    b=w!=ref
                    print(dpr,i,*s['operacoes'][i-1],h,n,alvo,np.count_nonzero(b),
                        np.count_nonzero(b & (w==v)),np.count_nonzero(a & b),sep='\t')
