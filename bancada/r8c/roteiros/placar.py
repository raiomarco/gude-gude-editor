from pathlib import Path
from collections import Counter,defaultdict
from json import loads
from gzip import open as ler_gzip
import sys
d=Path(sys.argv[1])
placar=Counter()
v=[]
def ler(p):
 with (ler_gzip(p,'rt') if p.suffix=='.gz' else p.open()) as f:
  for l in f:
   if l.strip(): yield loads(l)
for p in sorted(d.iterdir()):
 if not p.name.startswith(('f73-','r5-','cortes-')) or '.jsonl' not in p.name: continue
 grupo=p.name.split('-')[0]
 ids=set()
 casos=defaultdict(list)
 for q in ler(p):
  if q['tipo'] in ['perfil','ambiente']:
   assert q['base'].startswith('d0b95ec') and q['arvores']['opt'].startswith('61be2f5')
  if q['tipo'] not in ['prova','controle','controle-abertura']:continue
  caso=q['caso']
  k=caso if isinstance(caso,str) else caso['nome']
  if q['tipo']!='prova':
   if q['tipo']=='controle' and q['tomada']==1: casos[k]=[]
   casos[k].append(q)
   continue
  assert k not in ids,(k,p)
  ids.add(k)
  assert q['nome']=='opt' and not q['estados'] and not q['rgba'],(k,p,q['estados'],q['rgba'])
  assert len(casos[k])==q['aberturas']>=2,(p,k)
  for c in casos[k]:
   if c['tipo']=='controle' and not c.get('parcial'): assert c['estadoSHA256']==q['estadoSHA256']
  assert len(q['quadrosB'])==q['quadros']
  for i,h in enumerate(q['quadrosB']):
   cont=Counter(hashes[i] for c in casos[k] if len(hashes:=(c.get('hashes') or [c.get('hash')]))>i)
   assert h in cont,(k,i,p,cont)
   if len(cont)>1:
    assert dict(q['variantes'])[i]==cont
    for a,n in cont.items():
     v.append([p.name.split('.')[0],k,str(i),a,str(n),str(sum(cont.values())),str(int(h==a))])
  placar[grupo]+=q['quadros']
  placar[grupo+'-casos']+=1
  if k.startswith('arena/'):placar['arena']+=q['quadros']
  if k.startswith('dom/'):placar['dom']+=q['quadros']
  if k.startswith('editor/'):placar['editor']+=q['quadros']
print(dict(placar),file=sys.stderr)
print('série\tcaso\tíndice\tsha256\tocorrências\ttotal\tcandidata')
for linha in v:print(*linha,sep='\t')
