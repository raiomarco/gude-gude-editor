"""Reconta resultados da F111 sem precisar do navegador."""
from pathlib import Path
from collections import Counter, defaultdict
import hashlib,gzip,sys,json
e=Path(sys.argv[1])
def ler(nome):
    arq=e/nome
    dados=arq.read_bytes() if arq.exists() else gzip.decompress(arq.with_suffix(arq.suffix+'.gz').read_bytes())
    return [json.loads(l) for l in dados.splitlines()]
def perfil(d,w,rtx):
    assert d['base']==('be8a6d674fe742b32fe2d548893b4b334568caf2' if w else 'd0b95eca2013a2d4d6f1e82e060cbc415dc1d96b')
    assert ('ANGLE (NVIDIA, Vulkan' if rtx else 'SwiftShader') in d['renderer']
    assert d['raster']==d['canvas']==('enabled' if rtx else 'disabled_software')
    assert d.get('limite',d.get('memory'))=='4294967296'
for alvo in ['17','trio']:
    for tipo,n_arquivos,n_casos in [('referencia',8,57),('desvio',1,2)]:
        logs=list(e.glob(f'{alvo}-{tipo}-d0b95ec*.log'))
        assert len(logs)==n_arquivos and all(f.read_text().endswith('OK: tudo idêntico ao original\n') for f in logs)
        assert sum(f.read_text().count('IGUAL ') for f in logs)==n_casos
    cps=ler(f'{alvo}-checkpoint.jsonl')
    assert len(cps)==len({x['caso'] for x in cps})==6
    assert all(x['alvo']==alvo and x['passos']==300 and x['bolinhas']==30 for x in cps)
    normais=ler(f'transporte-{alvo}.jsonl')
    quedas=ler(f'queda-{alvo}.jsonl')
    assert len(normais)==12 and len(quedas)==6
    assert all(x['id']==alvo and x['workers']==1 and x['passos']==300+3*x['reinicio'] for x in normais+quedas)
    assert all(x['cortes'] and x['vivas']==0 for x in quedas)
    assert [x['assinatura'] for x in normais if not x['reinicio']]==[x['final'] for x in cps]
    print(alvo,'57 casos, 2 diagnósticos, 6 bandeiras, 12 partidas e 6 quedas')
m=ler('montagem.jsonl')
assert m[-1]['montagens']==sum('analise' in x for x in m)>0
print(m[-1])
if '--inicial' in sys.argv: sys.exit()
r=ler('recuperacao.jsonl')
perfil(r[0],True,True)
sigs=set()
for alvo in ['17','trio']:
    casos={x['caso']:x for x in r if x.get('id')==alvo}
    assert set(casos)=={'abertura','execucao','tela','reinicio','batalha'}
    b=casos['batalha']
    assert b['impulsos']>0 and len(b['choques'])==4 and all(a>0 and z==0 for k,a,z in b['choques'])
    assert 'falha-f111' in casos['execucao']['falha']
    for k in ['batalha','execucao','abertura']:
        x=casos[k]['seguinte']
        assert x['worker']==(k=='batalha')==bool(x['criacoes']) and x['indisponivel']!=x['worker']
        assert x['bolinhas']==30 and x['passos']==300 and len(x['assinaturas'])==301
        sigs.add(tuple(x['assinaturas']))
assert len(sigs)==1
lista=ler('lista.jsonl')
perfil(lista[0],False,True)
aberturas={x['id']:x['dados'] for x in lista if x['tipo']=='lista'}
assert set(aberturas)=={'base','14','trio'}
for alvo in ['14','trio']:
    a=aberturas[alvo]
    assert [x['resumo']['n'] for x in a]==[200,100,200]
    assert all(x['soltou'] and x['testar']==0 and x['abrir']>0 for x in a)
    assert [x['resumo'] for x in a]==[x['resumo'] for x in aberturas['base']]
print('Recuperação e lista OK')
if '--dirigida' in sys.argv: sys.exit()
arquivos={}
for f in (e/'rgba').glob('*'):
    if f.suffix=='.png':
        from PIL import Image
        b=Image.open(f).convert('RGBA').tobytes()
    else:
        b=gzip.decompress(f.read_bytes())
    h,dim=f.name.split('.')[0].split('-')
    w,a=map(int,dim.split('x'))
    assert len(b)==4*w*a and hashlib.sha256(b).hexdigest()==h
    arquivos[h]=f
soma=0
frequencias=[]
for grupo,(n,q) in {'r5':(26,644),'cortes':(3,282),'f73':(20,1670)}.items():
    for raster in ['rtx','software']:
        for dpr in (1,2):
            for custo in (2,9):
                for worker in (0,1):
                    nome=f'{grupo}-{raster}-{dpr}-{custo}-w{worker}'
                    if '--parcial' in sys.argv and f'\t{nome}\t0\n' not in (e/'etapas.tsv').read_text():continue
                    linhas=ler(nome+'.jsonl')
                    for extra in sorted((e/'controles').glob(nome+'_*.jsonl*')):
                        ext=ler('controles/'+extra.name.removesuffix('.gz'))
                        for chave in ('base','arvores','renderer','chromium','canvas','raster'):
                            assert ext[0][chave]==linhas[0][chave]
                        ancora,=[x for x in ext if x['tipo']=='ancora']
                        caso=ancora['caso']
                        assert any(x.get('caso')==caso and x['tipo']=='prova' and x['estadoSHA256']==ancora['estado'] for x in linhas)
                        assert ancora['total']==300 and ancora['paginas']==(1 if str(caso).startswith('dom/') else 3)
                        mais=[x for x in ext if x['tipo']=='controle']
                        assert [x['tomada'] for x in mais]==list(range(1,301))
                        assert all(x['caso']==caso and x['worker']==bool(worker) and x['custo']==custo and
                                   x['estadoSHA256']==ancora['esperado'] and len(x['hashes'])==ancora['tamanho'] for x in mais)
                        linhas.extend(mais)
                    casos=defaultdict(list)
                    for x in linhas:
                        if x['tipo'] in ['perfil','ambiente']:
                            perfil(x,worker,raster=='rtx')
                            assert x['arvores']=={'trio':'c9a050466793d6ae8b7baf68c9cab038635286f9'}
                        if 'caso' in x:
                            k=x['caso']
                            if isinstance(k,dict):
                                assert k['dpr']==dpr
                                k=k['nome']
                            casos[k].append(x)
                    assert linhas[0]['tipo'] in ['perfil','ambiente']
                    total=0
                    for k,g in casos.items():
                        provas=[x for x in g if x['tipo']=='prova']
                        if not provas:continue
                        assert len(provas)==1
                        b=provas[0]
                        assert b['worker']==bool(worker) and b['custo']==custo and b['nome']=='trio'
                        assert not b['rgba'] and not b['estados'],(nome,k,b['rgba'],b['estados'])
                        aa=[x for x in g if x['tipo']=='controle']
                        inteiras=[x for x in aa if not x['parcial']]
                        assert len(inteiras)>=2 and all(x['estadoSHA256']==b['estadoSHA256'] for x in inteiras)
                        assert b['quadros']==len(b['quadrosB'])==len(aa[0]['hashes'])
                        total+=b['quadros']
                        if grupo=='cortes':
                            assert any(x['tipo']=='fita' and x['id']=='trio' and len(x['cortes'])==6 and len(x['cameras'])==93 for x in g)
                        for i,h in enumerate(b['quadrosB']):
                            a=Counter(x['hashes'][i] for x in aa if len(x['hashes'])>i)
                            if i==0:a.update(x['hash'] for x in g if x['tipo']=='controle-abertura')
                            assert a[h],(nome,k,i,h,a)
                            if len(a)>1:
                                if '--parcial' not in sys.argv: assert sum(a.values())>=300,(nome,k,i,a)
                                for v,num in sorted(a.items()):
                                    assert v in arquivos,(nome,k,i,v)
                                    frequencias.append([nome,k,i,v,num,sum(a.values()),int(v==h),int(v==aa[0]['hashes'][i])])
                        for x in g:
                            if x['tipo']=='investigacao':
                                assert not x['estados']
                                assert any(y['tipo']=='lote' and y['quantidade']>=300 and
                                    (y['paginas']==3 or k.startswith('dom/')) for y in g)
                                for i,h,_ in x['ausentes']:
                                    assert sum(len(y['hashes'])>i for y in aa)+sum(i==0 and y['tipo']=='controle-abertura' for y in g)>=300
                    assert sum(x['tipo']=='prova' for x in linhas)==n and total==q,(nome,total)
                    soma+=total
                    print(nome,total)
if '--parcial' not in sys.argv:assert soma==41536
print(soma,'comparações,',len(arquivos),'imagens')
if '--frequencias' in sys.argv:
    print('série','caso','quadro','sha256','na_base','total_base','trio','primeira_base',sep='\t',file=sys.stderr)
    for l in frequencias:print(*l,sep='\t',file=sys.stderr)
