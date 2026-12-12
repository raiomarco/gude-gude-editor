"""Verifica as tomadas concluídas, separando sondas, base e revisões."""
from collections import Counter
import csv
import gzip
import json
from pathlib import Path
import shutil
import sys

raiz = Path(sys.argv[1])/'dados'
d = Path('bancada/r6c2/evidencias/desvios')
d.mkdir(exist_ok=True)
shutil.copyfile(raiz/'grupos.tsv', d/'grupos.tsv')
grupos = {nome:sha for nome,sha,_ in (l.split('\t') for l in (d/'grupos.tsv').read_text().splitlines())}
base = 'b340a533a79563364de8735aaa85bf66395daf67'
candidata = '5299be87ce43086fd786c780f135676cb8c8be94'
with (d/'frequencias.tsv').open('w') as arquivo, (d/'quadros.tsv').open('w') as outros:
    tabela, quadros = (csv.writer(arq, delimiter='\t', lineterminator='\n') for arq in (arquivo, outros))
    tabela.writerow(['caso','grupo','lado','sha','n','referencia','alvo','outras','fita-inteira'])
    quadros.writerow(['caso','grupo','lado','quadro','sha-rgba','n'])
    for nome in ('abertura', 'porteira'):
        hist = json.loads((raiz/f'{nome}.json').read_text())
        j = hist['indice']
        vistas = []
        for caminho in sorted(raiz.glob('diag-'+nome+'-*.jsonl')):
            log = caminho.with_suffix('.err')
            if 'Finished with result: success' not in log.read_text():
                continue
            dados = [json.loads(l) for l in caminho.read_text().splitlines() if l.startswith('{')]
            assert not any(r['tipo'] == 'erro' for r in dados)
            a, = (r for r in dados if r['tipo']=='ambiente')
            p, = (r for r in dados if r['tipo']=='referencia-local')
            g = p['grupo']
            assert a['base']==base and a['candidata']==grupos.get(g,candidata)
            assert a['renderer'].startswith('ANGLE (NVIDIA, Vulkan ') and a['raster']==a['canvas']=='enabled'
            assert p['alvo']==hist['alvo'] and p['caso']==hist['caso'] and p['indice']==j
            vista = {k:p['padrao'][k] for k in ['cam','w','h']}
            vistas.append(vista)
            assert vista==vistas[0]
            for id in p['ids']:
                tom = [r for r in dados if r['tipo']=='busca' and r['id']==id]
                assert [r['ordem'] for r in tom] == list(range(1,p['total']+1))
                freq = [Counter() for _ in hist['ref']]
                sha = base if id=='v27' else a['candidata']
                for r in tom:
                    assert r['sha']==sha and r['vista']==vista and r['caso']==hist['caso']
                    assert r['estadosConferidos']==len(r['hashes'])-1
                    assert r['atingiu']==(r['hashes'][j]==hist['alvo'])
                    assert len(r['hashes'])==(len(hist['ref']) if r['atingiu'] else j+1)
                    assert r['cortes']==(hist['cortes'] if r['atingiu'] else [])
                    for i,h in enumerate(r['hashes']):
                        freq[i][h]+=1
                lado = 'base' if id=='v27' else id
                ref, alvo = freq[j][hist['ref'][j]], freq[j][hist['alvo']]
                tabela.writerow([nome,g,lado,sha,len(tom),ref,alvo,len(tom)-ref-alvo,sum(r['atingiu'] for r in tom)])
                for i,hs in enumerate(freq):
                    for h,n in sorted(hs.items()):
                        quadros.writerow([nome,g,lado,i,h,n])
            shutil.copyfile(log, d/log.name)
            with caminho.open('rb') as entrada, (d/(caminho.name+'.gz')).open('wb') as saida:
                with gzip.GzipFile(filename='',fileobj=saida,mode='wb',mtime=0) as z:
                    shutil.copyfileobj(entrada,z)
