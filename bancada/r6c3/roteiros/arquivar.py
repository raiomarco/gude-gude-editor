"""Valida origem, estados e contagens. Lê tanto os arquivos brutos quanto o acervo."""
import csv
import gzip
import json
import statistics
import sys
from collections import Counter
from pathlib import Path

e = Path(__file__).resolve().parent.parent / 'evidencias'
d = Path(sys.argv[1]) / 'dados' if len(sys.argv) > 1 else e
anterior = e.parent.parent / 'r6c2/evidencias'
with gzip.open(anterior/'matriz/f73/f73-a-w0-2.jsonl.gz', 'rt') as f:
    historico = [json.loads(l) for l in f if l.startswith('{')]
erro, = [i for i in historico if i['tipo']=='tomada' and i['falta']]
ref, = [i for i in historico if i['tipo']=='referencia' and i['caso']==erro['caso']]
alvo = erro['candidata'][0]
assert alvo.startswith('1709cc59')
hashes = {l['hash-base'] for l in csv.DictReader((anterior/'conjuntos.tsv').open(), delimiter='\t')
          if l['perfil']=='f73-a-w0-2'}
assert alvo in hashes
shas = dict(v27='b340a533a79563364de8735aaa85bf66395daf67', candidata='5299be87ce43086fd786c780f135676cb8c8be94')

def ler(g):
    arq = d/f'{g}.jsonl'
    log = (d/f'{g}.log').read_text()
    assert 'Finished with result: success' in log
    raw = arq.read_bytes() if d != e else gzip.decompress((e/f'{g}.jsonl.gz').read_bytes())
    dados = [json.loads(l) for l in raw.splitlines()]
    env, padrao = dados[:2]
    assert env['canvas']==env['raster']=='enabled' and env['renderer'].startswith('ANGLE (NVIDIA, Vulkan ')
    assert all(env[k]==v for k,v in shas.items())
    assert padrao['tipo']=='referencia-local' and padrao['caso']==ref['caso'] and padrao['alvo']==alvo
    assert padrao['grupo']==g and padrao['lote']==(1 if g=='atlas' else 4)
    vista = {k:padrao['padrao'][k] for k in ('cam','w','h')}
    assert [vista['w'],vista['h']]==[3840,2160]
    assert vista['cam']==dict(x=-4365.7035,y=23341.986376135286,zoom=0.019309817312657882)
    itens = [i for i in dados if i['tipo']=='busca']
    lados = ['v27','candidata'] if g=='tempos' else ['candidata' if g in ('atlas','candidata') else 'v27']
    total = {'atlas':1, 'tempos':40}.get(g,300)
    assert len(itens)==len(lados)*total
    for lado in lados:
        assert [i['ordem'] for i in itens if i['id']==lado]==list(range(1,total+1))
    for i in itens:
        assert i['caso']==ref['caso'] and i['vista']==vista and i['sha']==shas[i['id']]
        assert i['atingiu']==(i['hashes'][0]==alvo)
        n = 1 if g=='atlas' else len(ref['estados']) if i['atingiu'] else 0
        assert n==i['estadosConferidos']==len(i['hashes'])-1
        assert i['cortes']==(ref['cortes'] if n>1 else [])
        if n>1:
            print(g, i['ordem'], 'fita idêntica', i['hashes']==erro['candidata'])
    if d != e:
        (e/f'{g}.jsonl.gz').write_bytes(gzip.compress(raw,mtime=0))
        (e/f'{g}.log').write_text(log)
    return itens, sum(i['tipo']=='repeticao' for i in dados)

grupos = ['candidata','meia','inteira','dobro','canvas','timeout']
linhas = []
for g in grupos:
    if not (d/f'{g}.jsonl' if d!=e else e/f'{g}.jsonl.gz').exists(): continue
    if d!=e and not (d/f'{g}.jsonl').stat().st_size: continue
    if 'Finished with result: success' not in (d/f'{g}.log').read_text(): continue
    dados, repeticoes = ler(g)
    freq = Counter(i['hashes'][0] for i in dados)
    atrasos = [i['trabalho']['decorrido'] for i in dados if 'trabalho' in i]
    if g!='candidata':
        assert len(atrasos)==300 and all(i['trabalho']['grupo']==g for i in dados)
    med = round(statistics.median(atrasos),3) if atrasos else '-'
    print(g, med, repeticoes, freq)
    for h in sorted(hashes|set(freq)):
        linhas.append([g, h, freq[h], len(dados), med, repeticoes])
with (e/'frequencias.tsv').open('w') as f:
    w = csv.writer(f,delimiter='\t',lineterminator='\n')
    w.writerow(['grupo','sha256-rgba','frequencia','tomadas','duracao-mediana-ms','reaberturas'])
    w.writerows(linhas)

if (d/'tempos.log').exists() and 'Finished with result: success' in (d/'tempos.log').read_text():
    atlas = ler('atlas')[0][0]['primeiroDesenho']
    assert atlas['atlas']==[48,120] and atlas['chamadas']==1
    medidas, _ = ler('tempos')
    colunas = ['load','testar','preQuadro','inicio','fim','load-fim','testar-inicio',
               'pintura','testar-fim','longas','soma-longas','maior-longa']
    linhas = {}
    for lado in shas:
        amostra = []
        for i in medidas:
            if i['id']!=lado: continue
            a = i['tempos']
            assert a['cam']==i['vista']['cam'] and not a['atlasNaAbertura']
            assert a['load']<=a['testar']<=a['preQuadro']<=a['inicio']<=a['fim']<=a['leitura']
            longas = [x[2] for x in a['longas']]
            amostra.append([a[k] for k in colunas[:5]] + [a['fim']-a['load'], a['inicio']-a['testar'],
                a['fim']-a['inicio'], a['fim']-a['testar'], len(longas),sum(longas),max(longas,default=0)])
        linhas[lado] = list(zip(*amostra))
    with (e/'tempos.tsv').open('w') as f:
        w = csv.writer(f, delimiter='\t',lineterminator='\n')
        w.writerow(['metrica','base-p50','base-p95','candidata-p50','candidata-p95','delta-p50'])
        for k,b,c in zip(colunas,*linhas.values()):
            delta = statistics.median(c)-statistics.median(b)
            vals = [statistics.median(b),sorted(b)[37],statistics.median(c),sorted(c)[37],delta]
            w.writerow([k,*[round(v,3) for v in vals]])
            if k=='fim':
                parametros = dict(delta=round(abs(delta),3),atlas=atlas['atlas'])
                assert parametros['delta']>0
                for local in {d,e}:
                    (local/'parametros.json').write_text(json.dumps(parametros)+'\n')
