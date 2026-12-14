from pathlib import Path
import gzip,json,hashlib,sys
pasta=Path('dados')
for nome in sys.argv[1:]:
    fim=(pasta/(nome+'.err')).read_text()
    assert 'Finished with result:' in fim,nome
    arquivo=pasta/(nome+'.jsonl')
    texto=arquivo.read_bytes()
    ds=list(map(json.loads,texto.splitlines()))
    assert not any(d.get('tipo')=='erro' for d in ds),nome
    falhas=[d for d in ds if d.get('falta')]
    assert ('Finished with result: success' in fim) == (not falhas)
    if nome.startswith('f73-'): assert sum(d['tipo']=='tomada' for d in ds)==40
    for d in ds:
        for v in d.get('variantes',[]):
            for h in set(v['frequencias'])|{v['candidata']}:
                f,=Path('imagens').glob(h+'.*.rgba.gz')
                assert hashlib.sha256(gzip.decompress(f.read_bytes())).hexdigest()==h
    arq=arquivo.with_suffix('.jsonl.gz')
    if arq.exists(): assert gzip.decompress(arq.read_bytes())==texto
    else: arq.write_bytes(gzip.compress(texto,compresslevel=5,mtime=0))
    print(nome,len(falhas),'casos fora',sum(len(d['falta']) for d in falhas),'hashes fora')
