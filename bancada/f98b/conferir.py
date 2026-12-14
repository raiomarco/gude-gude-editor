"""Valida amostras e calcula as frequências sem misturar modos nem versões."""
from collections import Counter,defaultdict
from pathlib import Path
from statistics import median
from hashlib import sha256
from PIL import Image
import json,gzip
aux=Path('/tmp/gude-f98b-aux')
casos={k:json.loads((aux/(k+'.json')).read_text()) for k,*_ in map(str.split,(aux/'casos').read_text().splitlines())}
def ler(nome):
    gz=Path('dados',nome+'.jsonl.gz')
    with gzip.open(gz,'rt') if gz.is_file() else open('dados/'+nome+'.jsonl') as f:
        return list(map(json.loads,f))
def contar():
    freq=defaultdict(Counter)
    achados=defaultdict(list)
    ambientes=[]
    for serie,n,ids in [('piloto-'+k,3,['v27','candidata']) for k in casos]+[('busca',12,['v27','candidata']),('base1',150,['v27']),('base2',150,['v27']),('inversao',30,['v27']),('dupla',30,['v27']),('encaixe',12,['v27']),('vizinhos',8,['v27'])]:
        ambiente,*tomadas,fim=ler(serie)
        assert fim['tipo']=='rede' and ambiente['tipo']=='ambiente'
        assert ambiente['base'].startswith('5299be8') and ambiente['candidata'].startswith('39f4f3b')
        assert ambiente['canvas']==ambiente['raster']=='enabled' and ambiente['renderer'].startswith('ANGLE (NVIDIA, Vulkan ') and 'RTX 4090' in ambiente['renderer']
        ambientes.append(ambiente['renderer'])
        grupo=[serie[7:]] if serie.startswith('piloto-') else list(casos)
        if serie=='inversao': grupo=['dfd4c640','77171536','4412a666','64c88674']
        if serie=='dupla': grupo=['dfd4c640','64c88674']
        if serie=='encaixe': grupo=[k for k in casos if k!='dfd4c640']
        if serie=='vizinhos': grupo=['normal2','queda1','77171536','maratona2','4412a666']
        vistos=set()
        for t in tomadas:
            if t['tipo']=='repeticao':continue
            assert t['tipo']=='f98b'
            k=t.get('nome',grupo[0])
            ref=casos[k] if k in casos else json.loads((aux/(k+'.json')).read_text())
            assert t['caso']==ref['caso'] and t.get('serie',ref['serie'])==ref['serie']
            assert t['efetiva']==t['cam']==ref.get('cam',t['cam'])
            assert t.get('ocioso',0)==t['dados']['checkpoint']==0
            chave=(k,t['id'],t['j'])
            assert chave not in vistos
            vistos.add(chave)
            hs=t['hashes']
            hits=[q for q,h in ref['alvos'].items() if hs[int(q)]==h]
            assert hits==t['acertos']
            if hits: assert len(hs)==len(ref['ref'])
            for i,h in enumerate(hs):
                assert len(bytes.fromhex(h))==32
                freq[k,t['id'],i,serie][h]+=1
                if ref['alvos'].get(str(i))==h: achados[h].append((t['id'],serie,t['j']))
        def quantidade(k):
            if serie=='dupla' and k=='dfd4c640':return 8
            if serie=='encaixe' and k=='64c88674':return 24
            return n
        assert vistos=={(k,id,j) for k in grupo for id in ids for j in range(1,1+quantidade(k))}
    assert len(set(ambientes))==1
    print(len(ambientes),'séries',ambientes[0])
    with open('frequencias.tsv','w') as f:
        print('caso','versao','quadro','serie','hash','n',sep='\t',file=f)
        for chave,hs in sorted(freq.items()):
            for h,n in hs.most_common():print(*chave,h,n,sep='\t',file=f)
    for k,ref in casos.items():
        for q,h in ref['alvos'].items():
            print(k,q,h[:12],achados[h])
            for id in ['v27','candidata']:
                valores=sum((v for (x,y,z,s),v in freq.items() if (x,y,z)==(k,id,int(q))),Counter())
                total=327 if ref['caso']['w']==585 else {'dfd4c640':353,'64c88674':399}.get(k,365)
                assert valores.total()==(total if id=='v27' else 15)
                print(id,valores.total(),[(x[:10],y) for x,y in valores.most_common()])
    for d in map(json.loads,open('imagens/indice.jsonl').readlines()+open('imagens/cruzado.jsonl').readlines()):
        for lado in ['base','comparada']:
            arq=Path(d['diretorio'])/(lado+'.png')
            with Image.open(arq) as im:
                assert sha256(im.convert('RGBA').tobytes()).hexdigest()==d[lado].split('-')[-1]
def tempo():
    meta,*dados=ler('tempo')
    assert meta['renderer'].startswith('ANGLE (NVIDIA, Vulkan ') and 'RTX 4090' in meta['renderer']
    for tipo in ['opcoes','ocioso']:
        trios=[d for d in dados if d['tipo']==tipo and d['i']>=0]
        assert [x['i'] for x in trios]==list(range(51))
        v=[tuple(x['tempos'][l]*1e6/x['n'] for l in ['a','b','aa']) for x in trios]
        print(tipo,'ns por chamada A/B/A2',*[round(median(l),2) for l in zip(*v)],
              'delta B-controles',round(median(b-(a+c)/2 for a,b,c in v),2),
              'ruído absoluto A/A',round(median(abs(a-c) for a,b,c in v),2))
if __name__=='__main__':
    contar()
    tempo()
