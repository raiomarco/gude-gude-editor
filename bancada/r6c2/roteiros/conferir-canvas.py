"""Compara o traço do Canvas em ordem e confirma os dois grupos de diferenças."""
from pathlib import Path
import gzip
import hashlib
import json
raiz=Path(__file__).resolve().parents[1]/'evidencias/desvios'
tracos=[]
for r in map(json.loads,(raiz/'canvas.jsonl').open()):
    if r['tipo']!='canvas':
        continue
    conteudo=gzip.decompress((raiz/('canvas-'+r['id']+'.json.gz')).read_bytes())
    assert hashlib.sha256(conteudo).hexdigest()==r['sha']
    tracos.append(json.loads(conteudo))
a,b=tracos
assert (len(a),len(b))==(50077,50081)
assert [e[1] for e in b[101:103]+b[105:107]]==['getContext','isContextLost','isContextLost','isContextLost']
assert a[103:110]==b[47678:47685]
assert all(e[0][0]=='Path2D' for e in a[110:47681])
assert a[:103]+a[110:47681]+a[103:110]+a[47681:]==b[:101]+b[103:105]+b[107:]
print('Todos os eventos e argumentos coincidem ao descontar quatro consultas e recolocar os sete comandos do fundo.')
