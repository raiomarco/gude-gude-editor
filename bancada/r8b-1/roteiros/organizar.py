from pathlib import Path
from collections import Counter
import json,sys,hashlib,gzip
import runpy
ler_lote=runpy.run_path(str(Path(__file__).with_name('reunir.py')))['ler_lote']
e=Path(sys.argv[1])
def ler(f):
    return [json.loads(l) for l in (e/f).read_text().splitlines()]
ids=['8','9','89','11','22','todos']
for id in ids:
    refs=list(e.glob(f'{id}-referencia-d0b95ec*.log'))
    assert len(refs)==8
    n=0
    for ref in refs:
        dados=ref.read_text()
        assert dados.endswith('OK: tudo idêntico ao original\n')
        n+=dados.count('IGUAL ')
    assert n==57
    desv=(e/f'{id}-desvio-d0b95ec.json.log').read_text()
    assert desv.endswith('OK: tudo idêntico ao original\n') and desv.count('IGUAL ')==2
    cps=ler(f'{id}-checkpoint.jsonl')
    assert len(cps)==6 and len({cp['caso'] for cp in cps})==6 and all(cp['alvo']==id and cp['passos']==300 and cp['bolinhas']==30 for cp in cps)
    print(id,n,2,len(cps))
assert len(ler('mundos.jsonl'))==35
for id in ['11','22','1122','todos']:
    x=ler('montagem-'+id+'.jsonl')[-1]
    assert x['arrays']==192 and x['montagens']>=76 and x['chapados']>0 and x['naoFinitos']>=120000*(id!='11')
    print(x)
if '--fisica' in sys.argv:sys.exit()
transporte=ler("transporte.jsonl")
assert len(transporte)==6 and all(x['workers']==1 and x['passos']==300 for x in transporte)
for id in ids:
    assert [x['assinatura'] for x in transporte]==[x['final'] for x in ler(f'{id}-checkpoint.jsonl')]
for f in (e/'rgba').glob('*.rgba.gz'):
    assert hashlib.sha256(gzip.decompress(f.read_bytes())).hexdigest()==f.name[:64]
for grupo in ('r5','cortes'):
    for raster in ('rtx','software'):
        for dpr in (1,2):
            for custo in (2,9):
                for w in (0,1):
                    f=f'{grupo}-{raster}-{dpr}-{custo}-w{w}.jsonl'
                    if '--parcial' in sys.argv and f"\t{f[:-6]}\t0\n" not in (e/'etapas.tsv').read_text(): continue
                    dados=ler_lote(e/f)
                    assert 'ANGLE (NVIDIA, Vulkan' in dados[0]['renderer'] if raster=='rtx' else 'SwiftShader' in dados[0]['renderer']
                    total=Counter()
                    casos=set()
                    for x in dados:
                        assert x['tipo']!='erro'
                        if x['tipo']=='investigacao':
                            assert not x['estados']
                            for i,h,_ in x['ausentes']:
                                n=sum(1 for y in dados if y.get('caso')==x['caso'] and ((y['tipo']=='controle' and len(y['hashes'])>i) or (i==0 and y['tipo']=='controle-abertura')))
                                assert n>=300,(f,x['caso'],i,n)
                        if x['tipo']!='prova':continue
                        assert x['worker']==bool(w) and x['custo']==custo and not x['estados'],(f,x['nome'],x['caso'])
                        chave=json.dumps(x['caso'])
                        assert (x['nome'],chave) not in casos
                        casos.add((x['nome'],chave))
                        controles=[y for y in dados if y['tipo']=='controle' and y['caso']==x['caso']]
                        abertura={y['hash'] for y in dados if y['tipo']=='controle-abertura' and y['caso']==x['caso']}
                        assert len(controles)>=2 and x['quadros']==len(x['quadrosB'])
                        for i,h in enumerate(x['quadrosB']):
                            assert (i==0 and h in abertura) or any(i<len(y['hashes']) and y['hashes'][i]==h for y in controles)
                        total[x['nome']]+=x['quadros']
                    assert len(casos)==(25*4+13*2 if grupo=='r5' else 12),(f,len(casos))
                    assert total==Counter({k:282 for k in ['8','9','89','todos']} if grupo=='cortes' else {k:(275 if k in ['11','22'] else 587) for k in ids}),(f,total)
                    print(f,sum(total.values()),dict(total))
