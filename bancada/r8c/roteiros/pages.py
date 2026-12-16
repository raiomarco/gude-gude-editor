from pathlib import Path
from subprocess import check_output,run
import sys
t=Path(sys.argv[1])
pages=t/'pages'
def git(*args):return check_output(['git','-C',pages,*args])
def rev(a): return git('rev-parse',a).decode().strip()
for lado, ref in [('original','d0b95ec'),('otimizado','otimizado-2.97')]:
 dest=pages/lado
 run(['tar','xf','-','-C',dest], input=git('archive',ref),check=True)
 p=dest/'externo.js'
 s=p.read_text()
 def trocar(a,b):
  global s
  assert s.count(a)==1,(a,s.count(a))
  s=s.replace(a,b)
 prefix='chaveDaMontagem, ' if lado=='otimizado' else ''
 trocar('import { '+prefix+'distanciaNoCaminho','import { PISTAS_OFICIAIS, '+prefix+'distanciaNoCaminho')
 trocar('PASSO, RAIO, alturaDoQuique','PASSO, RAIO, assinatura, alturaDoQuique')
 trocar('let rapierPronto = null;', 'let rapierPronto = null, demo = null;')
 trocar('teste.comeco = teste.checkpoints.length', 'teste.comeco = !demo && teste.checkpoints.length')
 trocar('console.error("TESTE:", e);','console.error("TESTE:", e);\n  demo?.erro(motivoDoErro(e));')
 trocar('const semente = 100000000 + Math.floor(Math.random() * 4194967295);','const semente = demo?.semente ?? (100000000 + Math.floor(Math.random() * 4194967295));')
 trocar('$("teste-largar").disabled = false;', '$("teste-largar").disabled = false;\n  demo?.pronta(sim, teste.motor);')
 trocar('if (b !== null && b !== teste.comeco)', 'if (!demo && b !== null && b !== teste.comeco)')
 trocar('const sim = teste.sim;', 'const sim = teste.sim, inicioDaDemo = demo && performance.now();')
 trocar('if (sim.largou || !noCheckpoint()) passo(sim);','if (sim.largou || !noCheckpoint()) { passo(sim); demo?.passou(sim); }')
 if lado=='otimizado':
  trocar('  });\n  teste.motor = motor;', '  }, demo?.intervaloAssinatura);\n  teste.motor = motor;')
  trocar('async function desenharQuadroDoWorker(agora) {','async function desenharQuadroDoWorker(agora) {\n  const inicioDaDemo = demo && performance.now();')
  for cam,espaco in [('teste.cam','    '),('cam','  ')]:
   linha=f'pintarQuadroDoTeste(sim, agora, {cam});'
   trocar(linha,linha+'\n'+espaco+'if (demo) demo.quadro(sim, performance.now() - inicioDaDemo);')
  run(['git','apply','--directory=otimizado','--include=otimizado/teste-*.js','-'],input=git('show','1086e21:bancada/gancho-otimizado-v2.95.diff'),cwd=pages,check=True)
 else:
  linha=next(l for l in s.splitlines() if '$("teste-tempo").textContent =' in l)
  trocar(linha,linha+'\n    if (demo) demo.quadro(sim, performance.now() - inicioDaDemo);')
 old=git('show','1086e21:'+lado+'/externo.js').decode()
 p.write_text(s+old[old.index('\n\n\n// O gancho só entra'):])
 pasta=pages/'bancada'
 diff=b''
 for nome in ['externo.js']+(['teste-no-worker.js','teste-worker.js'] if lado=='otimizado' else []):
  a=git('rev-parse',ref+':'+nome).decode().strip()
  b=git('hash-object','-w',str(dest/nome)).decode().strip()
  assert a!=b
  diff+=git('diff','-U2',a,b).replace(a.encode(),nome.encode()).replace(b.encode(),nome.encode())
 (pasta/('gancho-'+lado+'-v2.97.diff')).write_bytes(diff)
for nome in ['comparacao.js','index.html','README.md']:
 p=pages/nome
 s=git('show','1086e21:'+nome).decode().replace('2.95','2.97')
 if nome=='README.md':
  s=s[:s.index('Na [matriz')].replace(rev('5299be8'),rev('otimizado-2.97')).replace(rev('b340a53'),rev('d0b95ec')).replace('pages-2.9` em `'+rev('100c702'),'pages-2.95` em `'+rev('1086e21'))
  s+='A [auditoria da v2.97](https://github.com/raiomarco/gude-gude-editor/tree/aud/r8c/bancada/r8c) compara a física, o Recomeçar, a câmera e as imagens. As duas versões preservam a leitura compartilhada da velocidade no empurrão da batalha.\n'
 p.write_text(s)
