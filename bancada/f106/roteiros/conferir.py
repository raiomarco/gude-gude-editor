"""Confere as provas e os dois controles publicados, sem abrir o navegador."""
from pathlib import Path
import json
import subprocess
import sys

r = Path(__file__).resolve().parent
e = r.parent / 'evidencias'
def rodar(*args):
    return subprocess.check_output(args)

imagem = rodar('node', r/'verificar.mjs', e)
assert imagem == (e/'verificacao.json').read_bytes()
v = json.loads(imagem)
assert not v['pendentes'] and not v['variantes']
assert v['falhas']==24
for grupo,esperado in [('fluxo',1024), ('r5',6272), ('seis-cortes',3008)]:
    assert v['total'][grupo] == {'perfis':16,'quadros':esperado}
print('Física 44 + 6, checkpoints 6, diagnósticos 14, carga fria 12, A17 21 e A18 24')
print('Matriz 10.304 quadros sem variantes')

for serie,arquivo,n in [('controle','resumo.jsonl',6), ('confirmacao','confirmacao.jsonl',3)]:
    p = e/serie
    calculado = rodar(sys.executable,'-I',r/'controle.py',p)
    assert calculado == (e/arquivo).read_bytes()
    tentativas = [l.split('\t') for l in (p/'etapas.tsv').read_text().splitlines()]
    assert sum(rc=='0' for _,_,_,rc in tentativas)==n
    for _,_,id,rc in tentativas:
        inicio,*resto = [float(l.split()[1]) for l in (p/(id+'.tsv')).read_text().splitlines()]
        assert inicio<10
        if rc!='0':
            assert rc=='76' and max(resto)>15
    assert len(tentativas)-n == int(serie=='controle')
    print(serie,n*90,'ciclos válidos com carga e frequência')
