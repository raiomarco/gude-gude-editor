"""Cruza o acervo com a F73 e valida o PNG RGBA que corresponde à tomada alvo."""
import csv
import gzip
import hashlib
import json
from collections import Counter
from pathlib import Path
from PIL import Image

e = Path(__file__).resolve().parents[1]/'evidencias'
anterior = e.parent.parent/'r6c2/evidencias'
with gzip.open(anterior/'matriz/f73/f73-a-w0-2.jsonl.gz','rt') as f:
    registros = [json.loads(l) for l in f if l.startswith('{')]
caso, = (x for x in registros if x['tipo']=='tomada' and x['falta'])
assert caso['falta']==[0] and caso['caso']['nome']=='cima4-queda-2'
alvo = caso['candidata'][0]
with gzip.open(e/'inteira.jsonl.gz','rt') as f:
    serie = [x for x in map(json.loads,f) if x['tipo']=='busca']
assert len(serie)==300
for t in serie:
    assert t['sha']=='b340a533a79563364de8735aaa85bf66395daf67'
    assert t['caso']==caso['caso'] and t['trabalho']['ms']==35.3
    assert t['trabalho']['decorrido']>=35.3
tomada, = [t for t in serie if t['hashes'][0]==alvo]
assert tomada['ordem']==55 and tomada['estadosConferidos']==caso['quadros']==90
assert tomada['cortes']==caso['cortes'] and tomada['hashes']==caso['candidata']
png = e/'base-1709cc59.png'
assert png.read_bytes()==(anterior/'desvios/ordem-1709cc59.png').read_bytes()
with Image.open(png) as im:
    assert im.size==(3840,2160)
    assert hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()==alvo
freq = Counter(t['hashes'][0] for t in serie)
with (anterior/'conjuntos.tsv').open() as f:
    dados = list(csv.reader(f, delimiter='\t'))
antigos = [l for l in dados[1:] if l[0]=='f73-a-w0-2']
assert sum(int(l[4]) for l in antigos)==4535
for l in antigos:
    freq[l[3]]+=int(l[4])
assert sum(freq.values())==4835 and freq[alvo]==1
with (e/'conjuntos.tsv').open('w') as f:
    w = csv.writer(f,delimiter='\t',lineterminator='\n')
    w.writerow(dados[0])
    for sha in sorted(freq):
        w.writerow(['f73-a-w0-2',0,alvo,sha,freq[sha],sum(freq.values()),1,'OK'])
    for l in dados[1:]:
        if l[0]!='f73-a-w0-2':
            assert l[-1]=='OK'
            w.writerow(l)
print('Abertura e 90 quadros idênticos, PNG conferido.',freq)
