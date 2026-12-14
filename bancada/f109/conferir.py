from pathlib import Path
from collections import Counter, defaultdict
from itertools import product
import hashlib, json, gzip, sys, re
d=Path('dados')
nomes=['recorte','canhao','pouso','quedas']
pistas=['cima4','tudo-caro']
tamanhos=[(1280,720),(320,239),(585,464),(911,697),(1920,1080)]
parcial='--parcial' in sys.argv
faltam=[]
def ler(serie):
    p=d/(serie+'.jsonl.gz')
    if not p.exists():
        faltam.append(serie)
        return []
    return [json.loads(l) for l in gzip.open(p,'rt')]
def chave(c):return (c['pista'],c['w'],c['h'],c['dpr'],c['queda'])
def ehash(h):return isinstance(h,str) and re.fullmatch('[a-f0-9]{64}',h)
def exigir(r):
    assert r
def frequencias(hs):
    f=Counter(hs)
    assert all(ehash(h) for h in f)
    return dict(f)
def conferir_foto(h):
    if h in conferidas:return
    fs=list(Path('imagens').glob(h+'.*.rgba.gz'))
    assert len(fs)==1,(h,'imagem ausente')
    w,a=map(int,fs[0].name.split('.')[1].split('x'))
    b=gzip.open(fs[0],'rb').read()
    assert len(b)==4*w*a and hashlib.sha256(b).hexdigest()==h
    conferidas.add(h)
conferidas=set()
vistas=defaultdict(Counter)
variantes=[]
for nome in nomes:
    l=(d/f'fisica-{nome}.log').read_text().splitlines()
    assert len([a for a in l if a.startswith('IGUAL ')])==50
    assert len([a for a in l if a.startswith('OK:')])==6
merges=[l.split() for l in (d/'mesclas.tsv').read_text().splitlines()]
assert len(merges)==56 and all(l[3]=='0' for l in merges)
for grupo,perfil,w in product(('f73','cortes','r5','checkpoints'),'ab',range(2)):
    rev={x[0]:x[4 if w else 1] for x in merges if x[2]=='17:97eb88f'}
    rev['base']='97eb88f477843a942b434c2fd9c52ca579350f21' if w else 'b340a533a79563364de8735aaa85bf66395daf67'
    for custo in ([2] if grupo=='checkpoints' else [2,9]):
      for dpr in (['1','2'] if grupo=='r5' else ['12']):
        serie=f'{grupo}-{perfil}-w{w}-{custo}-d{dpr}'
        linhas=ler(serie)
        if not linhas:continue
        def filtrar(tipo):return [x for x in linhas if x['tipo']==tipo]
        assert not filtrar('erro')
        ambiente,=filtrar('perfil' if grupo=='r5' else 'ambiente')
        assert ambiente['revisoes']==rev
        assert ('ANGLE (NVIDIA, Vulkan ' if perfil=='a' else 'SwiftShader') in ambiente['renderer']
        assert ambiente['canvas']==ambiente['raster']==('enabled' if perfil=='a' else 'disabled_software')
        extras=defaultdict(lambda:[{},{}])
        if grupo=='f73':
            base={chave(r['caso']):r for r in filtrar('referencia')}
            assert set(base)=={(p,x,y,z,q) for p,(x,y),z,q in product(pistas,tamanhos,(1,2),(False,True))}
            for tempo in (0,1):
                if any(r['variantes'] for r in filtrar('tomada')):
                    for r in ler(f'extras-{serie}-{tempo}'):
                        if r['tipo']!='base-extra':continue
                        c=chave(r['caso'])
                        assert r['cam']==r['efetiva']==base[c]['cam'] and r['tempo']==bool(tempo)
                        assert r['j'] not in extras[c][tempo]
                        extras[c][tempo][r['j']]=r['hashes']
        for nome in nomes:
            if grupo=='f73':
                rs=[r for r in filtrar('tomada') if r['nome']==nome]
                assert len(rs)==40 and {chave(r['caso']) for r in rs}==set(base)
                for r in rs:
                    c=chave(r['caso'])
                    b=base[c]
                    assert [q['cam'] for q in b['estados']]==r['cameras']
                    assert r['cortes']==b['cortes'] and r['quadros']==len(b['estados'])
                    assert len(b['aberturas'])>=(5 if c[0]=='cima4' and perfil=='a' else 2)
                    conjuntos=[b['aberturas']]+[list(q) for q in zip(b['ref'][1:],b['controle'][1:],strict=True)]
                    assert len(conjuntos)==len(r['candidata'])==r['quadros']+1
                    assert r['falta']==[i for i,h in enumerate(r['candidata']) if h not in conjuntos[i]]
                    assert [v['quadro'] for v in r['variantes']]==[i for i,h in enumerate(r['candidata']) if len(set(conjuntos[i]+[h]))>1]
                    if r['variantes']:
                        for e in extras[c]:
                            if e or not parcial:assert set(e)==set(range(300))
                    for i,h in enumerate(r['candidata']):
                        hs=conjuntos[i]+[v[i] for e in extras[c] for v in e.values() if len(v)>i]
                        if len(set(hs+[h]))>1:
                            for k in set(hs+[h]):conferir_foto(k)
                            variantes.append(dict(serie=serie,caso=c,nome=nome,quadro=i,base=frequencias(hs),candidata=h,passou=h in hs,extras=list(map(len,extras[c]))))
                    vistas[nome]['aberturas']+=1
            elif grupo=='cortes':
                tomadas=[r for r in filtrar('tomada') if r['nome']==nome]
                rs=[r for r in filtrar('conjunto-base') if r['nome']==nome]
                assert len(rs)==len(tomadas)==6
                for r in tomadas:
                    assert r['camerasPintadas']==r['camerasOriginais'] and len(r['cortes'])==6
                    assert len(r['camerasPintadas'])==r['quadros']
                    assert not r['candidata']['estados']
            elif grupo=='r5':
                rs=[r for r in filtrar('prova') if r['nome']==nome]
                assert len(rs)==15,(serie,len(rs))
                for r in rs:
                    assert r['worker']==bool(w) and r['sha']==rev[nome]
                    assert len(r['candidata'])==r['quadros']
                    assert r['falta']==[i for i,h in enumerate(r['candidata']) if h not in [x[i] for x in r['controles']]]
            else:
                rs=[r for r in filtrar('pixels') if r['candidata']==nome]
                assert len(rs)==16
                for r in rs:
                    assert r['worker']==bool(w)
                    assert all(x['camera']==y['camera']==z['camera'] for x,y,z in zip(r['a']['dados'],r['aa']['dados'],r['b']['dados'],strict=True))
            if grupo!='f73':
                for r in rs:
                    for v in r['variantes']:
                        for h in [*v['frequencias'],v['candidata']]:conferir_foto(h)
                        variantes.append(dict(serie=serie,caso=r.get('caso',r.get('id')),nome=nome,quadro=v['quadro'],base=v['frequencias'],candidata=v['candidata'],passou=False,extras=[]))
            vistas[nome][grupo]+=sum(r['quadros'] for r in rs)
print(json.dumps(dict(totais=vistas,fotos=len(conferidas),pendentes=faltam,variantes=len(variantes),exclusivas=sum(not v['passou'] for v in variantes)),ensure_ascii=False,indent=2))
if not parcial:
    assert not faltam
    (d/'variantes.jsonl').write_text(''.join(json.dumps(v,ensure_ascii=False)+'\n' for v in variantes))
