"""Recalcula a regra de conjunto a partir dos hashes originais e de cada controle."""
from collections import Counter
from pathlib import Path
import gzip,hashlib,json,sys
from runpy import run_path
checagem=run_path(str(Path(__file__).with_name("conferir.py")))
ler,renderer,base,candidata=(checagem[k] for k in ("ler","renderer","base","candidata"))

def chave(c):return (c['nome'],c['w'],c['h'])
def tabela():
    totais=Counter()
    saida=['serie\tcaso\tjanela\tquadro\tcandidata\tbase_matriz\tbase_limpa\tbase_tempo\tfora']
    for arq in sorted(Path('dados').glob('f73-*.jsonl.gz')):
        serie=arq.name.split('.')[0]
        ds=ler(serie)
        casos={chave(d['caso']):d for d in ds if d['tipo']=='tomada'}
        refs={chave(d['caso']):d for d in ds if d['tipo']=='referencia'}
        assert len(casos)==len(refs)==40
        assert ds[0]['base']==base and ds[0]['candidata']==candidata
        renderer(ds[0],serie[4])
        alvos={k for k,d in casos.items() if d['falta']}
        grupos={}
        for grupo in ('limpa','tempo'):
            if not alvos:continue
            nome=grupo+'-'+serie
            ambiente,*linhas=ler(nome)
            renderer(ambiente,serie[4])
            assert ambiente['base']==base and ambiente['candidata']==candidata
            extras=[x for x in linhas if x['tipo']=='base-extra']
            assert not any(x['tipo']=='erro' for x in linhas)
            assert len(extras)==300*len(alvos)
            for k in alvos:
                d=casos[k]
                controles=[x for x in extras if chave(x['caso'])==k]
                assert sorted(x['j'] for x in controles)==list(range(300))
                if nome=='limpa-f73-a-w0-2' and Path('dados/parcial/'+nome+'.jsonl.gz').exists():
                    parcial,*anteriores=ler('parcial/'+nome)
                    assert parcial['base']==base
                    renderer(parcial,serie[4])
                    validas=[x for x in anteriores if x['tipo']=='base-extra' and chave(x['caso'])==k]
                    assert len(validas)==len(set(x['j'] for x in validas))
                    controles.extend(validas)
                for x in controles:
                    assert x['serie']==serie and x['comTempo']==(grupo=='tempo')
                    assert x['cam']==x['efetiva']==refs[k]['cam']
                    assert x['caso']==d['caso']
                    assert len(x['hashes'])>max(d['falta'])
                    assert x['acertos']==[i for i in d['falta'] if x['hashes'][i]==d['candidata'][i]]
                grupos[k,grupo]=controles
                totais['extras']+=len(controles)
        for k,d in casos.items():
            r=refs[k]
            assert r['ref']==d['ref'] and r['controle']==d['controle']
            assert len(r['estados'])==d['quadros']==len(d['cameras'])
            assert [q['cam'] for q in r['estados']]==d['cameras']
            assert r['cortes']==d['cortes']
            fora=[]
            for i,h in enumerate(d['candidata']):
                conta=Counter(r['aberturas'] if i==0 else [r['ref'][i],r['controle'][i]])
                if h not in conta:fora.append(i)
                limpo,tempo=[Counter(t['hashes'][i] for t in grupos.get((k,g),[]) if i<len(t['hashes'])) for g in ('limpa','tempo')]
                conjunto=conta+limpo+tempo
                ausente=h not in conjunto
                tipo='abertura' if i==0 else 'corrida'
                totais[serie[4],tipo]+=1
                totais[serie[4],tipo,'fora']+=int(ausente)
                if len(conjunto)==1 and not ausente:continue
                for sha in set(conjunto)|{h}:
                    f,=Path('imagens').glob(sha+'.*.rgba.gz')
                    if sha not in verificados:
                        w,alt=map(int,f.name.split('.')[1].split('x'))
                        raw=gzip.decompress(f.read_bytes())
                        assert len(raw)==w*alt*4 and hashlib.sha256(raw).hexdigest()==sha
                        verificados.add(sha)
                linha=[serie,k[0],f'{k[1]}x{k[2]}',str(i),h]+[json.dumps(g,sort_keys=True,separators=(',',':')) for g in (conta,limpo,tempo)]+[str(int(ausente))]
                saida.append('\t'.join(linha))
                if i in fora: print(*linha[:5],conta[h],limpo[h],tempo[h],'fora' if ausente else 'reproduzido')
            assert fora==d['falta']
            totais['exclusivos']+=len(fora)
    Path('variantes.tsv').write_text('\n'.join(saida)+'\n')
    for k,n in totais.items():print(k,n)
    print(len(verificados),'imagens verificadas')
    return any(totais[p,t,'fora'] for p in 'ab' for t in ['abertura','corrida'])
verificados=set()
sys.exit(int(tabela()))
