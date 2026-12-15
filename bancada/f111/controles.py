"""Complementa as variantes A/A com séries de 300 da mesma base."""
import sys, os, subprocess, json, time
from pathlib import Path
from collections import defaultdict
t=Path(sys.argv[1])
e=t/'e'
(e/'controles').mkdir(exist_ok=True)
for etapa in (e/'etapas.tsv').read_text().splitlines():
    _,nome,rc=etapa.split()
    if rc!='0': continue
    grupo,perfil,dpr,custo,modo=nome.split('-')
    casos=defaultdict(list)
    for l in (e/(nome+'.jsonl')).open():
        x=json.loads(l)
        if 'caso' not in x: continue
        k=x['caso']
        if isinstance(k,dict):k=k['nome']
        casos[k].append(x)
    for k,g in casos.items():
        base=[x['hashes'] if x['tipo']=='controle' else [x['hash']] for x in g if x['tipo'] in ('controle','controle-abertura')]
        if not base:continue
        faltam=[]
        for i in range(len(base[0])):
            a=[q[i] for q in base if len(q)>i]
            if len(set(a))>1 and len(a)<300:faltam.append(i)
        if not faltam: continue
        b,=[x for x in g if x['tipo']=='prova']
        assert not b['estados'] and not b['rgba']
        arquivo=e/'controles'/(nome+'_'+k.replace('/','-')+'.jsonl')
        if arquivo.exists() and sum(json.loads(l)['tipo']=='controle' for l in arquivo.open())==300:continue
        while os.getloadavg()[0]>60:time.sleep(15)
        cfg=dict(estado=b['estadoSHA256'],fim=max(faltam),paginas=1 if k.startswith('dom/') else 3,total=300,quadroInicial=base[0])
        print(nome,k,faltam,flush=True)
        env=dict(os.environ,ALVOS='trio',F111_CONTROLE=json.dumps(cfg))
        with arquivo.open('w') as f:
            subprocess.run(['bash','r/base-f111.sh',str(t),grupo,perfil,dpr,custo,modo[-1],'^'+k+(' ' if grupo=='r5' else '$')],env=env,stdout=f,check=True)
        assert sum(json.loads(l)['tipo']=='controle' for l in arquivo.open())==300
