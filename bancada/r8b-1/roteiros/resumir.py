"""Resumo independente por quadro, recalculado dos hashes das tomadas."""
from pathlib import Path
from collections import Counter,defaultdict
import sys,json
import runpy
ler_lote=runpy.run_path(str(Path(__file__).with_name('reunir.py')))['ler_lote']
e=Path(sys.argv[1])
alvos=['8','9','89','11','22','todos']
with (e/'imagens.tsv').open('w') as tabela,(e/'variantes.tsv').open('w') as variantes:
    print('grupo','perfil','dpr','ms','worker','casos','base','investigações','variantes','fora','estados',*alvos,sep='\t',file=tabela)
    print('arquivo','caso','quadro','hash','frequência','candidatas',sep='\t',file=variantes)
    for f in sorted(e.glob('*-w?.jsonl')):
        if "--parcial" in sys.argv and f"\t{f.stem}\t0\n" not in (e/"etapas.tsv").read_text(): continue
        grupos=defaultdict(list)
        for x in ler_lote(f):
            if x['tipo'] not in ['controle','controle-abertura','investigacao','prova']:continue
            chave=x['caso'] if isinstance(x['caso'],str) else x['caso']['nome']
            grupos[chave].append(x)
        n=aa=fora=estados=incidentes=0
        por=Counter()
        for chave,tomadas in grupos.items():
            contagens=defaultdict(Counter)
            encontrados=defaultdict(list)
            for x in tomadas:
                if x['tipo'].startswith('controle'):
                    for i,h in enumerate(x['hashes'] if x['tipo']=='controle' else [x['hash']]):
                        contagens[i][h]+=1
                        aa+=1
                elif x['tipo']=='prova':
                    por[x['nome']]+=x['quadros']
                    estados+=len(x['estados'])
                    for i,h in enumerate(x['quadrosB']):
                        encontrados[i,h].append(x['nome'])

                elif x['tipo']=='investigacao':incidentes+=1
            fora+=sum(len(ids) for (i,h),ids in encontrados.items() if not contagens[i][h])
            for i,contagem in contagens.items():
                if len(contagem)>1:
                    n+=1
                    for h,nvezes in contagem.items():
                        print(f.stem,chave,i,h,nvezes,','.join(encontrados[i,h]) or '-',sep='\t',file=variantes)
        print(*f.stem.split('-'),len(grupos),aa,incidentes,n,fora,estados,*(por[k] for k in alvos),sep='\t',file=tabela)
