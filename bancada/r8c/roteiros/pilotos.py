"""Confere a repetição das duas cenas da primeira reprovação após a correção."""
import sys,json,gzip
from collections import Counter
from pathlib import Path
d=Path(sys.argv[1])
for alvo,caso,n,i,h in [('janela','dom/759/2',8,6,'428e790f'),('maratona','f52/2/cima4/3d',66,42,'e9d2949d')]:
 controles=[]
 candidatas=[]
 for rodada in range(1,6):
  p=d/f'piloto-{alvo}-{rodada}.jsonl'
  with (p.open() if p.is_file() else gzip.open(str(p)+'.gz','rt')) as f:
   linhas=[json.loads(l) for l in f]
  assert linhas[0]['arvores']=={'opt':'cea94e1010d961232c3e26d91ea0de82e89781f3'}
  assert linhas[0]['base']=='d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b'
  b,=[x for x in linhas if x['tipo']=='prova']
  assert b['caso']==caso and b['quadros']==n and b['worker'] and b['custo']==2 and b['dpr']==1
  assert not b['estados'] and not b['rgba']
  a=[x for x in linhas if x['tipo']=='controle']
  assert len(a)==b['controles'] and all(x['estadoSHA256']==b['estadoSHA256'] for x in a if not x['parcial'])
  for j,hash_b in enumerate(b['quadrosB']):
   assert any(x['hashes'][j]==hash_b for x in a if j<len(x['hashes']))
  controles.extend(x['hashes'] for x in a)
  candidatas.append(b['quadrosB'])
 for j in range(n):
  cont=Counter(l[j] for l in controles if j<len(l))
  if len(cont)>1 or j==i:print(alvo,j,dict(cont),dict(Counter(l[j] for l in candidatas)))
 print(alvo,n*len(candidatas),'comparações')
