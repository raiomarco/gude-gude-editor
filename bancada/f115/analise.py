"""Confere a repintura de controle contra a fita. Os lotes inteiro e inicial
gravam todas as imagens calculadas. Nos demais a cena é recomposta na primeira
ocorrência de cada conteúdo do ladrilho em cada página."""
from collections import Counter
from pathlib import Path
from functools import cache
import gzip,hashlib,json,subprocess,sys

@cache
def conferir(lote,h,dpr):
    nome=f'{h}-{911*dpr}x{697*dpr}.rgba.gz'
    b=gzip.decompress((lote/'rgba'/nome).read_bytes())
    assert hashlib.sha256(b).hexdigest()==h
    assert b==gzip.decompress(subprocess.check_output(['git','show','687614e:bancada/f114/dados/rgba/'+nome]))

print('lote dpr página fonte quadro69 quadro72 ocorrências tentativas primeira'.replace(' ','\t'))
for l in map(Path,sys.argv[1:]):
    for file in sorted(l.glob('*.jsonl*')):
        with (gzip.open(file) if file.suffix=='.gz' else file.open()) as arq:
            for line in arq:
                x=json.loads(line)
                if x['tipo']!='controle': continue
                d=x['caso']['dpr']
                s=x['sonda']
                if 'controle' not in s: continue
                controle,=s['controle']
                inteiro=s.get('inteiro',False)
                indices=(range(69,73) if inteiro else [69,72]) if d==1 else [72]
                assert controle['hashes']==[x['hashes'][i] for i in indices],(file,x['tomada'])
                por_hash={}
                freq=Counter()
                primeira={}
                for j,r in enumerate(s['repeticoes'],1):
                    assert r['i']==j
                    h=r['tile']
                    if inteiro:
                        imagens=r['hashes']
                        assert len(imagens)==(4 if d==1 and imagens[0]!=controle['hashes'][0] else 1)
                    else:
                        if h not in por_hash: por_hash[h]=r['hashes']
                        imagens=por_hash[h]
                    for img in imagens:
                        if img.startswith(('4cff04e3','0af777b5','6544104c')): conferir(l,img,d)
                    chave=(h,imagens[0] if d==1 else '-',imagens[-1] if d==2 or len(imagens)>1 else '-')
                    primeira.setdefault(chave,j)
                    freq[chave]+=1
                for chave,n in freq.items():
                    print(l.name,d,x['tomada'],*chave,n,sum(freq.values()),primeira[chave],sep='\t')
