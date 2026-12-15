"""Reconstrói universo de aceitação por índice, sem transferência de perfis."""
import sys,json,gzip,hashlib,csv,statistics
from pathlib import Path
from collections import Counter

p=Path(sys.argv[1])/'bancada/r8b-2/resultados'
dados=Path(__file__).parent/'dados'
def ler(arq):
    with (gzip.open(arq,'rt') if arq.suffix=='.gz' else arq.open()) as f:
        return [json.loads(l) for l in f]
def sha(d):
    return hashlib.sha256(d).hexdigest()
nome='r5-rtx-1-2-w1'
caso='ciclo/2/maratona'
inicial=ler(p/(nome+'.jsonl'))
perfil=inicial[0]
assert perfil['renderer'].startswith('ANGLE (NVIDIA, Vulkan') and 'RTX 4090' in perfil['renderer']
assert perfil['canvas']==perfil['raster']=='enabled'
assert perfil['base']=='be8a6d674fe742b32fe2d548893b4b334568caf2'
assert perfil['baseComWorker'] and perfil['worker'] and perfil['dpr']==1 and perfil['custo']==2
provas={r['nome']:r for r in inicial if r.get('caso')==caso and r['tipo']=='prova'}
assert set(provas)=={'13','14','17','trio'} and not any(r['estados'] for r in provas.values())
alvos=provas['13']['quadrosB']
indices=list(range(4,12))
assert all(r['rgba']==(indices if k=='13' else []) for k,r in provas.items())
original=next(r for r in inicial if r.get('caso')==caso and r['tipo']=='controle')
ref=original['hashes']
estado={32:original['estadoSHA256'],12:'44fbd57152a3edba604b133af6991deaaf73d66d9efdc9d72e12efd4b43a2a5c'}
assert [k for k in range(32) if alvos[k]!=ref[k]]==indices
series={}
salvos=set()
def validar(id,regs,n,lote,espera=False):
    assert regs[0]==perfil
    ancoras=[r for r in regs if r['tipo'].startswith('ancora')]
    if id!='rodada':
        assert len(ancoras)==(2 if n==32 else 1)
        for a in ancoras:
            assert a['digest']==estado[32] and len(a['hashes'])==32
            if a['tipo']=='ancora':
                assert (a['lote'],a['total'],a['esperado'])==(lote,300,estado[n])
            if id in novas:
                salvos.update(h for k,h in enumerate(a['hashes']) if h!=ref[k])
            print(id,a['tipo'],'alvos fora da contagem',[k for k in indices if a['hashes'][k]==alvos[k]])
    controles=[r for r in regs if r.get('caso')==caso and r['tipo']=='controle']
    assert [r['tomada'] for r in controles]==list(range(1,301))
    for r in controles:
        assert (r['perfil'],r['dpr'],r['worker'],r['custo'])==('rtx',1,True,2)
        assert r['estadoSHA256']==estado[n] and len(r['hashes'])==n and r['parcial']==(n<32)
        if id in novas:
            salvos.update(h for k,h in enumerate(r['hashes']) if h!=ref[k])
            assert (r.get('espera',0)>=3.25)==espera
    if espera:
        valores=[r['espera'] for r in controles]
        print(id,'espera real mín/mediana/máx',min(valores),statistics.median(valores),max(valores))
    series[id]=[r['hashes'] for r in controles]
    if id in novas:
        acertos=[r for r in controles if r['hashes']==alvos[:n]]
        print(id,'sequência completa lida igual à dupla',[r['tomada'] for r in acertos])
        if id=='trio' and acertos:
            r=acertos[0]
            with (dados/'tomada85.jsonl').open() as f:
                extrato=[json.loads(l) for l in f]
            if '--original' in sys.argv:
                assert extrato==[perfil,r] and r['tomada']==85
            for k in indices:
                h=alvos[k]
                raw=[gzip.decompress(next((pasta/'rgba').glob(h+'-*.rgba.gz')).read_bytes())
                     for pasta in (p,dados)]
                assert raw[0]==raw[1] and sha(raw[0])==h
            print('Oito RGBA comparados byte a byte')
    print(id,'novas tentativas de navegação',sum(r['tipo']=='repeticao' for r in regs))
novas=['trio','ambas','espera','carga']
validar('rodada',inicial,32,3)
for j,lote in [(1,3),(2,2)]:
    validar('extra'+str(j),ler(p/'controles'/f'{nome}-ciclo-{j}.jsonl'),12,lote)
for id in novas:
    f=dados/(id+'.jsonl.gz')
    if '--parcial' in sys.argv and not f.exists():continue
    validar(id,ler(f),32 if id=='trio' else 12,3,id in ('espera','ambas'))
if '--original' in sys.argv:
    assert [i+1 for i,q in enumerate(series['trio']) if q==alvos]==[85]
    assert [i+1 for i,q in enumerate(series['espera']) if q==alvos[:12]]==[75]
    for k in indices:
        assert [sum(q[k]==alvos[k] for q in series[n]) for n in novas]==[1,0,1,0]
for f in (dados/'rgba').glob('*.rgba.gz'):
    raw=gzip.decompress(f.read_bytes())
    assert len(raw)==1280*720*4 and sha(raw)==f.name[:64]
    salvos.discard(sha(raw))
assert not salvos,salvos
print('Imagens RGBA verificadas',len(list((dados/'rgba').glob('*.rgba.gz'))))
with (dados/'frequencias.tsv').open('w') as f:
    print('indice','sha256','alvo',*series,'resultado',sep='\t',file=f)
    for k in range(32):
        cont={id:Counter(q[k] for q in qs if len(q)>k) for id,qs in series.items()}
        todos=set().union(*cont.values(),[alvos[k]])
        if len(todos)<2:continue
        for h in sorted(todos):
            freq=[a[h] if a else '-' for a in cont.values()]
            alvo=h==alvos[k] and k in indices
            if alvo: assert sum(freq[:3])==0
            res=('passa' if any(freq) else 'reprova') if alvo else '-'
            print(k,h,int(alvo),*freq,res,sep='\t',file=f)
            if alvo:print(k,h[:8],*freq,res)
