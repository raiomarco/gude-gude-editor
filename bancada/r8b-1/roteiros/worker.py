"""Controle de comparação, somente para as cópias locais. Falha fecha a prova."""
from pathlib import Path
from subprocess import check_output
import os,sys
t=Path(sys.argv[1])
os.environ["GIT_INDEX_FILE"]=str(t/"indice-worker")
def git(*args,entrada=None):
    return check_output(["git",*args],input=entrada,text=True)
s=(t/'base/externo.js').read_text()
w=git("show","97eb88f:externo.js")
def entre(f,a,b):
    i=f.index(a)
    return f[i:f.index(b,i)]
def trocar(a,b):
    global s
    assert s.count(a)==1,a
    s=s.replace(a,b)
trocar('const teste = { sim: null,','let aberturaDoTeste;\nconst teste = { sim: null, motor: null,')
trocar('  teste.def = def;', '  aberturaDoTeste = Symbol();\n  teste.def = def;')
trocar('  if (!RAPIER) {\n    situacaoDoTeste', '''  fecharMotorDoTeste();
  if (new URLSearchParams(location.search).get("worker") === "1") {
    return recomecarNoWorker(!teste.enquadrar, vez);
  }
  if (!RAPIER) {
    situacaoDoTeste''')
trecho=entre(w,'function fecharMotorDoTeste','  if (lugares && lugares.length')
trecho=trecho.replace('if (!teste.rodando) { teste.rodando = true; pedirQuadroDoTeste(); }','')
trecho=trecho.replace('mostrarSimulacaoDoTeste(motor.sim, opcoes.lugares, manterCamera);','mostrarSimulacaoDoTeste(motor.sim, opcoes.lugares, manterCamera);\n    teste.enquadrar = false;')
trecho=trecho.replace('    await recomecar(manterCamera);','    throw e;')
trocar(entre(s,'function montarSimulacaoDoTeste','  if (lugares && lugares.length'),trecho)
trocar('  cancelAnimationFrame(teste.quadro);','  cancelAnimationFrame(teste.quadro);\n  teste.quadroPendente = null;\n  fecharMotorDoTeste();')
trocar(entre(s,'$("teste-largar").addEventListener','$("teste-recomecar").addEventListener'),entre(w,'$("teste-largar").addEventListener','$("teste-recomecar").addEventListener'))
trocar('  if (!teste.erro) try { conferirCanvasDoTeste(); desenharQuadroDoTeste(agora);', '''  if (!teste.erro && teste.motor && teste.sim) return quadroNoWorker(agora);
  if (!teste.erro) try { conferirCanvasDoTeste(); desenharQuadroDoTeste(agora);''')
quadro=entre(w,'async function quadroNoWorker','// (SEGURANÇA:').replace('erroDoQuadro(e)','mostrarErroDoTeste(e, "desenhar a pista")').replace('pedirQuadroDoTeste();','teste.quadro = requestAnimationFrame(quadro);').replace('    teste.quadroPendente =','    conferirCanvasDoTeste();\n    teste.quadroPendente =',1)
trocar('function desenharQuadroDoTeste(agora)',quadro+'function desenharQuadroDoTeste(agora)')
pintura=entre(s,'    const fracao = teste.acumulado','function bandeirasDoTeste')
assert pintura.endswith('  }\n}\n')
nova=pintura[:-6].replace('teste.modo','modo').replace('teste.cam, tela.width','cam, tela.width').replace('desenharSimples(sim, fracao, dpr, agora);','desenharSimples(sim, fracao, dpr, agora, cam);').replace('desenharBandeirasDoTeste(sim, dpr);','desenharBandeirasDoTeste(sim, dpr, cam);').replace('        desenharQuadro(', '        teste.desenho.limparSuperficie = !!teste.motor;\n        desenharQuadro(')
nova=nova.replace('escolherModoDoTeste("simples");','escolherModoDoTeste("simples"); modo = "simples";')
trocar(pintura,'    pintarQuadroDoTeste(sim, agora, teste.cam, teste.modo);\n  }\n}\n'+entre(w,'async function desenharQuadroDoWorker','  const fracao = teste.acumulado')+nova+'}\n')
trocar(entre(s,'const naTelaDoTeste =','function bandeiraNoTeste'),entre(w,'const naTelaDoTeste =','function bandeiraNoTeste'))
trocar('function desenharSimples(sim, fracao, dpr, agora) {','function desenharSimples(sim, fracao, dpr, agora, cam = teste.cam) {')
trocar('cam = teste.cam, z = cam.zoom','z = cam.zoom')
(t/'externo-worker.js').write_text(s)
blob=git('hash-object','-w','--stdin',entrada=s).strip()
for sha in ['97eb88f','b340a53']:
    (t/sha).write_text(git('show',sha+':desenho.js'))
desenho=git('merge-file','-p',str(t/'base/desenho.js'),str(t/'b340a53'),str(t/'97eb88f'))
db=git('hash-object','-w','--stdin',entrada=desenho).strip()
for id in ['base','8','9','89','11','22','todos']:
    sha=(t/(id+'.sha')).read_text().strip()
    git('read-tree',sha)
    for arq,obj in [('externo.js',blob),('desenho.js',db)]+[(n,git('rev-parse','97eb88f:'+n).strip()) for n in ['teste-no-worker.js','teste-worker.js']]:
        git('update-index','--add','--cacheinfo','100644,'+obj+','+arq)
    tree=git('write-tree').strip()
    assert git('diff','--name-only',sha,tree).splitlines()==['desenho.js','externo.js','teste-no-worker.js','teste-worker.js']
    (t/(id+'.worker')).write_text(tree+'\n')
    print(id,tree)
