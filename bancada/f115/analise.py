"""Confere o controle pós-fita e relaciona as fontes às imagens da repintura."""
from collections import Counter
import gzip,json,sys
from pathlib import Path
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
                assert controle['hashes']==[x['hashes'][i] for i in ([69,72] if d==1 else [72])],(file,x['tomada'])
                por_hash={}
                freq=Counter()
                for j,r in enumerate(s['repeticoes'],1):
                    assert r['i']==j
                    h=r['tile']
                    if h not in por_hash:
                        por_hash[h]=(j,r['hashes'])
                    freq[h]+=1
                for h,(n,imagens) in por_hash.items():
                    print(l.name,d,x['tomada'],h,imagens[0] if d==1 else '-',imagens[-1],freq[h],sum(freq.values()),n,sep='\t')
