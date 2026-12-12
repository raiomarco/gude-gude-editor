"""Isola a limpeza em corrida e a do passo zero sem alterar o produto."""
from pathlib import Path
import os
import subprocess
import sys

t=Path(sys.argv[1])
assert t.parent==Path('/tmp') and t.name.startswith('gude-r6c2-')
def git(*args,source=None):
    return subprocess.check_output(['git',*args],input=source,text=True,env=dict(os.environ,GIT_INDEX_FILE=str(t/'cp31.index'))).strip()

alvo='!!teste.motor && (sim.passos === 0 || teste.motor.esperouEmCorrida)'
original=(t/'candidata/externo.js').read_text()
assert original.count(alvo)==1
with (t/'dados/grupos31.tsv').open('w') as saida:
    for nome,expressao in {
        'sem-toda-limpeza':'false',
        'sem-espera':'!!teste.motor && sim.passos === 0',
        'sem-checkpoint':'!!teste.motor && !noCheckpoint() && (sim.passos === 0 || teste.motor.esperouEmCorrida)',
        'sem-espera-checkpoint':'!!teste.motor && (sim.passos === 0 || (!noCheckpoint() && teste.motor.esperouEmCorrida))',
    }.items():
        codigo=original.replace(alvo,expressao)
        git('read-tree','5299be8')
        blob=git('hash-object','-w','--stdin',source=codigo)
        git('update-index','--cacheinfo','100644,'+blob+',externo.js')
        commit=git('commit-tree',git('write-tree'),'-p','5299be8','-m','Sonda R6c-2 do checkpoint '+nome)
        print(nome,commit,expressao,sep='\t',file=saida)

s=(t/'checkpoint31.sh').read_text()
s=s.replace('  sem-limpeza)', '  sem-*)').replace('CP31_SHA=$(awk \'$1=="sem-limpeza" {print $2}\' "$t/dados/grupos.tsv")',
    '''CP31_SHA=$(awk -v nome="$2" '$1==nome {print $2}' "$t/dados/grupos31.tsv")
    [[ $CP31_SHA =~ ^[0-9a-f]{40}$ ]]
    CP31_N=10''')
(t/'variantes31.sh').write_text(s)
s=(t/'fila31.sh').read_text().replace('while systemctl','while systemctl --user is-active --quiet gude-r6c2-fila-contexto.service || systemctl --user is-active --quiet gude-r6c2-fila31.service || systemctl',1)
(t/'fila-variantes31.sh').write_text(s.replace('bash "$t/checkpoint31.sh"','bash "$t/variantes31.sh"'))
