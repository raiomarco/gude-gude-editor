from pathlib import Path
from collections import Counter,defaultdict
from json import loads
import gzip,sys
d=Path(sys.argv[1])
totais=Counter()
def ler(p):
 with gzip.open(d/'imagens'/p,'rt') as f:
  for linha in f:yield loads(linha)
def estado(q,*ignorar):
 return {k:v for k,v in q.items() if k not in ignorar}
print('série\tpista\tquadro\tsha256\tocorrências\ttotal\tcandidata')
for perfil in ['a','b']:
 for worker in [0,1]:
  trios=defaultdict(dict)
  for x in ler(f'arrasto-{perfil}-w{worker}.jsonl.gz'):
   if 'tomada' in x:trios[x['nome'],x['dpr'],x['custo']][x['tomada']]=x['quadros']
   if x.get('tipo')=='conjunto-base':
    assert not x['falta'] and not x['variantes']
  assert len(trios)==8
  for trio in trios.values():
   a,aa,b=[trio[k] for k in ('a','aa','b')]
   assert len(a)==len(aa)==len(b)==16
   for i in range(16):
    assert estado(a[i],'recalculos','pintados')==estado(aa[i],'recalculos','pintados')==estado(b[i],'recalculos','pintados')
   totais['arrasto']+=len(a)
 extras=defaultdict(list)
 for x in ler(f'checkpoints-{perfil}.jsonl.gz'):
  if x['tipo'] not in ('base-extra','pixels'):continue
  k=tuple(x[c] for c in ('id','modo','dpr','custo','worker'))
  if x['tipo']=='base-extra':
   extras[k].append(x['hashes'])
   continue
  assert not x['falta']
  a,aa,b=[x[c]['dados'] for c in ('a','aa','b')]
  assert len(a)==len(aa)==len(b)==x['quadros']
  for i,q in enumerate(b):
   assert estado(q,'rgba')==estado(a[i],'rgba')==estado(aa[i],'rgba')
   cont=Counter([a[i]['rgba'],aa[i]['rgba']]+[l[i] for l in extras[k]])
   assert q['rgba'] in cont
   if len(cont)>1:
    assert len(extras[k])==300
    assert [v['frequencias'] for v in x['variantes'] if v['quadro']==i+1]==[cont]
    for h,n in sorted(cont.items()):
     print(f'checkpoints-{perfil}-{k[2]}-{k[3]}-w{int(k[4])}',k[0],i+1,h,n,sum(cont.values()),int(q['rgba']==h),sep='\t')
  totais['checkpoints']+=len(a)
assert totais=={'arrasto':512,'checkpoints':1856}
demo=[loads(l) for l in (d/'pages-ensaio.jsonl').read_text().splitlines()]
assert len(demo)==8
for off in [0,4]:
 for i,modo in enumerate(['simples','3d'],1):
  x=demo[off+i]
  assert x['modo']==modo and x['original']==x['otimizado'] and x['original']['passo']>=60
 assert 'Assinaturas iguais' in demo[off+3]['aoVivo']
rec={q['caso']:q for l in (d/'recuperacao.jsonl').read_text().splitlines() if (q:=loads(l))['tipo']=='recuperacao'}
assert len(rec)==5 and rec['batalha']['impulsos']==930
sigs=set()
for k in ('batalha','abertura','execucao'):
 q=rec[k]['seguinte']
 assert q['worker']==(k=='batalha') and len(q['assinaturas'])==301
 sigs.add(tuple(q['assinaturas']))
assert len(sigs)==1
print(dict(totais), 'demo e recuperação OK',file=sys.stderr)
