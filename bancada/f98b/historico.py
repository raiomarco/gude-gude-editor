"""Reconstrói os alvos e as interseções a partir dos registros da F98."""
import gzip,json,collections
from pathlib import Path
p=Path('/tmp/gude-f98b-aux/bancada/f98')
alvos=[linha.split('\t') for linha in (p/'variantes.tsv').read_text().splitlines() if linha.split('\t')[8]=='1']
assert len(alvos)==9
print('serie','caso','tamanho','quadro','sha256','controles_F98','acertos_no_caso','mesmo_quadro_em_outro_caso_da_base',sep='\t')
for serie,nome,tam,q,controle,h,bs,cs,*_ in alvos:
    dados=list(map(json.loads,gzip.open(p/'dados'/(serie+'.jsonl.gz'),'rt')))
    q=int(q)
    def chave(d):
        c=d['caso']
        return c['nome'],str(c['w'])+'x'+str(c['h'])
    tomada,=[d for d in dados if d['tipo']=='tomada' and chave(d)==(nome,tam)]
    ref,=[d for d in dados if d['tipo']=='referencia' and chave(d)==(nome,tam)]
    assert tomada['candidata'][q]==h and q in tomada['falta']
    assert tomada['cameras']==[e['cam'] for e in ref['estados']]
    assert tomada['cortes']==ref['cortes']
    conjunto=collections.Counter(json.loads(controle))+collections.Counter(json.loads(bs))
    assert conjunto.total()>=300 and h not in conjunto
    cruzados=collections.Counter(chave(d) for d in dados if d['tipo']=='base-extra' and len(d['hashes'])>q and d['hashes'][q]==h)
    print(serie,nome,tam,q,h,conjunto.total(),conjunto[h],dict(cruzados),sep='\t')
