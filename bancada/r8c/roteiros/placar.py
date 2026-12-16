"""Verifica a matriz e escreve o conjunto de hashes em TSV. Índices começam em zero."""
from pathlib import Path
from collections import Counter,defaultdict
from json import loads
from gzip import open as ler_gzip
from hashlib import sha256
from itertools import product
import sys

d=Path(sys.argv[1])
final='--final' in sys.argv
concluidas='--concluidas' in sys.argv
produto='61be2f56ffbf4deaa97e53bd66f40acae84748e3' if '--primeira' in sys.argv else 'cea94e1010d961232c3e26d91ea0de82e89781f3'
placar=Counter()
variantes=[]
faltam=[]
def ler(p):
 with (ler_gzip(p,'rt') if p.suffix=='.gz' else p.open()) as f:
  for l in f:
   if l.strip(): yield loads(l)
def nome(c):
 return c if isinstance(c,str) else c['nome']
def contar(gg,i):
 return Counter(hashes[i] for c in gg if len(hashes:=(c.get('hashes') or [c.get('hash')]))>i)
arquivos=set()
if final:
 for p in (d/'rgba').glob('*'):
  h,dim=p.name.split('.')[0].split('-')
  w,a=map(int,dim.split('x'))
  if p.suffix=='.png':
   from PIL import Image
   dados=Image.open(p).convert('RGBA').tobytes()
  else:
   with ler_gzip(p) as f:dados=f.read()
  assert len(dados)==w*a*4 and sha256(dados).hexdigest()==h
  arquivos.add(h)
esperado={'r5':(26,644),'cortes':(3,282),'f73':(20,1670)}
series=set()
for p in sorted(d.iterdir()):
 if not p.name.startswith(('f73-','r5-','cortes-')) or '.jsonl' not in p.name: continue
 serie=p.name.split('.')[0]
 grupo,raster,dpr,custo,w=serie.split('-')
 assert serie not in series
 series.add(serie)
 ids=set()
 casos=defaultdict(list)
 fitas=defaultdict(list)
 extras=defaultdict(list)
 lotes={}
 soma=0
 linhas=list(ler(p))
 if not linhas and not final:continue
 env=linhas[0]
 assert env['tipo'] in ('perfil','ambiente')
 for x in sorted((d/'controles').glob(serie+'_*.jsonl*')):
  out=list(ler(x))
  if not final and not any(q['tipo']=='ancora' for q in out):continue
  for campo in ['renderer','chromium','base','arvores','canvas','raster']:
   assert out[0][campo]==env[campo]
  a,=[q for q in out if q['tipo']=='ancora']
  b,=[q for q in linhas if q['tipo']=='prova' and q['caso']==a['caso']]
  assert a['estado']==b['estadoSHA256']
  ctrl=[q for q in out if q['tipo']=='controle']
  if final: assert len(ctrl)==a['total'] and a['total']%3==0
  for pos,q in enumerate(ctrl,1):
   assert q['tomada']==pos and q['caso']==b['caso'] and q['custo']==int(custo) and q['worker']==(w=='w1')
   assert q['estadoSHA256']==(a['prefixo'] if q['parcial'] else a['estado'])
   assert len(q['hashes'])==(a['fim']+1 if q['parcial'] else b['quadros'])
   extras[nome(b['caso'])].append(q)
 for q in linhas:
  if q['tipo'] in ['perfil','ambiente']:
   assert q['base']=='d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b' and q['arvores']=={'opt':produto}
   assert not q.get('baseComWorker')
   assert q['canvas']==q['raster']==('enabled' if raster=='rtx' else 'disabled_software')
   assert ('ANGLE (NVIDIA, Vulkan' if raster=='rtx' else 'SwiftShader') in q['renderer']
   assert q.get('dpr',int(dpr))==int(dpr)
  if q['tipo']=='fita':
   assert q['worker']==(q['id']=='opt' and w=='w1')
   assert q['caso']['dpr']==int(dpr)
   fitas[nome(q['caso'])].append(q)
  if q['tipo']=='lote':
   assert q['paginas']==3 and q['quantidade']>=300 and q['quantidade']%3==0
   lotes[nome(q['caso'])]=q
  if q['tipo'] not in ['prova','controle','controle-abertura']:continue
  k=nome(q['caso'])
  if q['tipo']!='prova':
   if q['tipo']=='controle' and q['tomada']==1: casos[k]=[]
   casos[k].append(q)
   continue
  assert k not in ids,(k,p)
  ids.add(k)
  assert q['nome']=='opt' and not q['estados'],(k,p,q['estados'])
  assert q['worker']==(w=='w1') and q['custo']==int(custo)
  assert len(casos[k])==q['aberturas']>=2,(p,k)
  if k in lotes:
   lote=lotes[k]
   assert q['aberturas']==lote['primeira']-1+lote['quantidade']
   assert [x['tomada'] for x in casos[k]]==list(range(1,q['aberturas']+1))
  elif '--primeira' not in sys.argv:
   assert q['aberturas'] in (2,5)
  for c in casos[k]:
   if c['tipo']=='controle' and not c.get('parcial'):assert c['estadoSHA256']==q['estadoSHA256']
  assert len(q['quadrosB'])==q['quadros']==len(casos[k][0]['hashes'])
  if grupo!='r5':
   alvo,=[x for x in fitas[k] if x['id']=='opt'][-1:]
   assert len(alvo['cameras'])==q['quadros']-1
   assert len(alvo['cortes'])==(6 if grupo=='cortes' else 4 if q['caso']['queda'] else 0)
   assert sum(x['id']=='base' and x['cameras']==alvo['cameras'] and x['cortes']==alvo['cortes'] for x in fitas[k])>=2
  for i,h in enumerate(q['quadrosB']):
   cont=contar(casos[k],i)
   assert (i in q['rgba'])==(h not in cont)
   if len(cont)>1:assert dict(q['variantes'])[i]==cont
   if h not in cont:assert sum(cont.values())>=300
   cont.update(contar(extras[k],i))
   if h not in cont:
    faltam.append((serie,k,i,h,sum(cont.values())))
    cont[h]=0
   if len(cont)>1:
    assert sum(cont.values())>=5
    for a,n in sorted(cont.items()):
     if final and a not in arquivos: print('Sem cópia RGBA, SHA presente na fita',serie,k,i,a,file=sys.stderr)
     variantes.append([serie,k,str(i),a,str(n),str(sum(cont.values())),str(int(h==a))])
  soma+=q['quadros']
  placar[grupo]+=q['quadros']
  placar[grupo+'-casos']+=1
  for prefixo in ['arena','dom','editor']:
   if k.startswith(prefixo+'/'):placar[prefixo]+=q['quadros']
 if final or concluidas:assert (len(ids),soma)==esperado[grupo],(serie,len(ids),soma)
if final or concluidas:
 etapas=[l.split('\t') for l in (d/'etapas.tsv').read_text().splitlines()]
 assert series=={s for _,s,rc in etapas if rc=='0'}
if final:
 assert series=={'-'.join(s) for s in product(esperado,['rtx','software'],'12','29',['w0','w1'])}
 assert placar['dom']==384 and placar['arena']==912 and placar['editor']==2576
 print(len(arquivos),'imagens validadas',file=sys.stderr)
print(dict(placar),file=sys.stderr)
print('série\tcaso\tíndice\tsha256\tocorrências\ttotal\tcandidata')
for linha in variantes:print(*linha,sep='\t')
for item in faltam:print('EXCLUSIVA',*item,file=sys.stderr)
if faltam:sys.exit(1)
