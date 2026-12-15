"""Resume a sonda do primeiro 3D em relação à primeira página de controle."""
from pathlib import Path
import gzip,hashlib,json
d=Path(__file__).parent/'dados'
registros=list(map(json.loads,gzip.open(d/'sonda.jsonl.gz','rt')))
perfil=registros[0]
assert perfil==json.loads(next(gzip.open(d/'trio.jsonl.gz','rt')))
sondas=[r for r in registros if r['tipo']=='sonda']
assert [r['id'] for r in sondas]==['base','base','13','14','17','base','base','base']
base=sondas[0]['observado']
hashes=sondas[0]['hashes']
arquivos=set()
for f in (d/'fontes').glob('*.rgba.gz'):
    raw=gzip.decompress(f.read_bytes())
    w,h=map(int,f.name.split('-')[1].split('.')[0].split('x'))
    assert len(raw)==4*w*h and hashlib.sha256(raw).hexdigest()==f.name[:64]
    arquivos.add(f.name[:64])
def resumir(s):
    return ','.join(map(str,s)) or '-'
print('arvore lote contextos alteracao_contextos alteracao_fontes quadros_diferentes restauracoes caches_q3 caches_q4 atlas_q4 ladrilho_q4'.replace(' ','\t'))
for r in sondas:
    assert r['estadoSHA256']=='44fbd57152a3edba604b133af6991deaaf73d66d9efdc9d72e12efd4b43a2a5c'
    b=r['observado']
    quadros=b['quadros']
    assert len(quadros)==len(r['hashes'])==12
    assert not any(q['desenho'] for q in quadros[:4])
    assert all(q['desenho'] and q['limpar'] for q in quadros[4:])
    dif=[i for i,(a,c) in enumerate(zip(b['ordem'],base['ordem'])) if a!=c]
    fontes=[k for k,h in b['hashes'].items() if h!=base['hashes'][k]]
    for k in fontes:
        assert {b['hashes'][k],base['hashes'][k]}<=arquivos
    mudancas=[i for i,h in enumerate(r['hashes']) if h!=hashes[i]]
    assert all(r['hashes'][i] in arquivos or hashes[i] in arquivos for i in mudancas)
    print(r['id'],resumir(r['lote']),len(b['ordem']),resumir(dif),resumir(fontes),resumir(mudancas),len(b['restauracoes']),
          resumir(quadros[3].get('caches',[])),resumir(quadros[4].get('caches',[])),
          quadros[4]['atlas'],quadros[4]['ladrilho'],sep='\t')
