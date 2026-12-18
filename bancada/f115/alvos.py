"""Exige a origem, o passo, os pares e o quadro intermediário do acerto na base."""
import gzip,hashlib,json,sys
from pathlib import Path

p=Path(sys.argv[1])
for d,ordem,prefixos,fonte,outra,par in [
    (1,676,['4cff04e3','9d213b15','44202e44','0af777b5'],'bb364a91',3,['3c037cf8','e49b61a2']),
    (2,1614,['6544104c'],'f27314c2',1,['5a2f4de9'])]:
    arq,=p.glob(f'f73-rtx-{d}-2-w0_*.jsonl.gz')
    with gzip.open(arq) as f:
        a,*dados=map(json.loads,f)
    assert a['arvores']['opt']==a['base']=='d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b'
    registros=[x for x in dados if x['tipo']=='controle']
    assert len(registros)==3
    for x in registros:
        s=x['sonda']
        assert x['worker'] is False and x['custo']==2 and s['inteiro']
        assert s['passos'][68:72]==[71]*4
        assert len(s['repeticoes'])==ordem
        for r in s['repeticoes'][:-1]:
            assert not r['hashes'][0].startswith(prefixos[0])
    acerto=registros[1]['sonda']['repeticoes'][-1]
    assert acerto['i']==ordem and acerto['tile'].startswith(fonte)
    assert [h[:8] for h in acerto['hashes']]==prefixos
    if d==1: assert acerto['hashes'][1:3]==registros[1]['hashes'][70:72]
    fonte_rgba,=(p/'rgba').glob(acerto['tile']+'-520x520.rgba.gz')
    assert hashlib.sha256(gzip.decompress(fonte_rgba.read_bytes())).hexdigest()==acerto['tile']
    vizinha=registros[outra-1]['sonda']['repeticoes'][-1]
    assert [h[:8] for h in vizinha['hashes'][::3]]==par
    print('DPR',d,'página 2, repetição',ordem,'fonte',fonte,'imagens',*prefixos)
