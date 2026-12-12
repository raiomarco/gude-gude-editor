"""Reverte na abertura a posição do Path2D e, em controles separados, as consultas."""
from pathlib import Path
import os
import subprocess
import sys

t=Path(sys.argv[1])
assert t.parent==Path('/tmp') and t.name.startswith('gude-r6c2-')
def git(*args,source=None):
    return subprocess.check_output(['git',*args],input=source,text=True,env=dict(os.environ,GIT_INDEX_FILE=str(t/'ordem.index'))).strip()

x=(t/'candidata/externo.js').read_text()
a='  const caminhos = caminhosDaPista(p), camadas = camadasDoTeste(p, paleta, p.tema, cam.zoom, dpr, agora, teste.aberturaDaCamada);'
b='  if (!base) {\n    if (camadas) ctx.drawImage(camadas.chao'
assert x.count(a)==x.count(b)==1
ordem=x.replace(a,'''  let caminhos, camadas;
  if (sim !== SIM_VAZIO) {
    caminhos = caminhosDaPista(p);
    camadas = camadasDoTeste(p, paleta, p.tema, cam.zoom, dpr, agora, teste.aberturaDaCamada);
  }''').replace(b,'''  if (sim === SIM_VAZIO) {
    caminhos = caminhosDaPista(p);
    camadas = camadasDoTeste(p, paleta, p.tema, cam.zoom, dpr, agora, teste.aberturaDaCamada);
  }
'''+b)
def consultas(s):
    return s.replace('    ctx = tela.getContext("2d");','    ctx ??= tela.getContext("2d");').replace('!ctx || ctx.isContextLost?.()', '!ctx')
with (t/'dados/ordem.tsv').open('w') as saida:
    for nome,codigo in [('ordem',ordem),('consultas',consultas(x)),('ordem-consultas',consultas(ordem))]:
        git('read-tree','5299be8')
        blob=git('hash-object','-w','--stdin',source=codigo)
        git('update-index','--cacheinfo','100644,'+blob+',externo.js')
        commit=git('commit-tree',git('write-tree'),'-p','5299be8','-m','Sonda R6c-2 de abertura '+nome)
        print(nome,commit,'externo.js',sep='\t',file=saida)
