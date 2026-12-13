"""Validação offline na pasta já publicada. Sem navegador, rede ou gravação no checkout."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json, subprocess, shutil, sys
r=Path(__file__).resolve().parent
raiz=r.parent
a,b=raiz/'corridas',raiz/'memoria'
def executar(*args):
    return subprocess.check_output(args,cwd=raiz)
def py(nome,*args):
    return executar(sys.executable,'-I',r/nome,*args)
def conferir(e,nome,conteudo):
    assert (e/nome).read_bytes()==conteudo,nome
def verificar_matriz(e,script,*extra):
    saida=executar('node',script,e,*extra)
    v=json.loads(saida)
    assert not v['pendentes'] and v['falhas']==24
    assert [v['total'][k]['quadros'] for k in ['fluxo','r5','seis-cortes']]==[1024,6272,3008]
    conferir(e,'verificacao.json',saida)
    print(e.name,v)
with TemporaryDirectory(prefix='gude-f105-checar-') as tmp:
    pasta=Path(tmp)/'roteiros'
    shutil.copytree(r,pasta)
    py('variante.py',pasta)
    py('dupla.py','--verificar',tmp)
    for e,fonte in [(a,r),(b,pasta)]:
        etapas=[l.split('\t') for l in (e/'etapas.tsv').read_text().splitlines()]
        assert all(rc=='0' for _,nome,rc in etapas)
        for nome in ('maratona','longa'):
            for i in (1,2,3):
                chave=f'memoria-{nome}-{i}'
                reserva=float((e/(chave+'.err')).read_text().split()[0])
                assert reserva<10 and any(c==chave and float(l)==reserva and ocupada=='0'
                    for _,c,l,ocupada in (linha.split('\t') for linha in (e/'janelas.tsv').read_text().splitlines()))
        for log in (e/'a17.log', e/'a18-rtx.log', e/'a18-software.log'):
            dados=[json.loads(l) for l in log.read_text().splitlines()]
            for caso in dados[1:]:
                if caso['ref'] not in ('7e6eb1d','a630813'): continue
                assert caso['cenas'][0]['mundos']==1
                for q in caso['cenas']:
                    assert len(q['rgba'])==64 and q['camera']['zoom']>0

        executar(sys.executable,'-I',fonte/'memoria.py',e,'fria')
        conferir(e,'memoria.jsonl',executar(sys.executable,'-I',fonte/'memoria.py',e,'resumo'))
        for linha in (e/'memoria.jsonl').read_text().splitlines():
            d=json.loads(linha)
            if d['medida']=='reentrada': assert d['candidata']-d['base']<=d['aaMax']
            if e==b and d['medida']=='heap': assert d['base']-d['candidata']>d['aaMax']
            if e==b and d['medida']=='devolvido': assert d['candidata']-d['base']>d['aaMax']
    conferir(a,'controle.jsonl',py('controle.py',a))
    confirmar=json.loads((a/'controle.jsonl').read_text().splitlines()[0])
    assert abs(confirmar['delta'])<=confirmar['amplitude']
    conferir(raiz/'perfil','resumo.jsonl',py('analisar.py',raiz/'perfil'))
    verificar_matriz(a,r/'verificar.mjs')
    verificar_matriz(b,pasta/'verificar.mjs','final',a)
