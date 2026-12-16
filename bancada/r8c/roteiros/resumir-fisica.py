from pathlib import Path
from json import loads
import sys
p=Path(sys.argv[1])
for motor in ['principal','worker']:
 arquivos=list((p/'fisica-por-caso').glob(motor+'-*.log'))
 assert len(arquivos)==59
 for a in arquivos:
  s=a.read_text()
  assert s.count('IGUAL ')==1 and 'OK: tudo idêntico' in s and 'DIFERENTE' not in s
 dados=[loads(linha) for arq in (p/'recomecar').glob('*-'+motor+'.jsonl') for linha in arq.read_text().splitlines()]
 assert len(dados)==69 and len({(d['id'],d['caso']) for d in dados})==69
 assert all(d['repeticoes']==20 and d['passos']==300 and d['modo']==motor for d in dados)
 print(motor, '57 + 2, Recomeçar',sum(d['repeticoes'] for d in dados),'passos com primeiras corridas',sum((d['repeticoes']+1)*d['passos'] for d in dados))
