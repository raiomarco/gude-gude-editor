"""Sonda descartável da composição de Recomeçar, sempre contra dois controles puros."""
from pathlib import Path
import os,sys,subprocess
t=Path(sys.argv[1])
d=t/'r5'
# Varia intervenções só no JS servido do lado opt. Não muda os produtos nem o controle.
s=(d/'provar.mjs').read_text()
s=s.replace('instrumentar(nome, dado.toString())', 'instrumentar(nome, modificar(id,nome,dado.toString()))')
s=s.replace('const cache = new Map();', '''
let tratamento='intacto';
function modificar(id,nome,fonte) {
  if(id!=="opt")return fonte;
  if(nome==="desenho.js" && tratamento==='superficie') return fonte.replace("d.limparSuperficie ||", "(d.limparSuperficie && !d.rasterDeCobertura) ||");
  if(nome!=="externo.js")return fonte;
  const botao='$(\\"teste-largar\\").disabled = true;', aviso='situacaoDoTeste(\\"Carregando a física…\\");';
  if (tratamento==='botao'||tratamento==='ambos') {
    fonte=fonte.replace('if (!RAPIER) '+botao,'if (!RAPIER && !teste.sim) '+botao)
      .replace('async function recomecarNoWorker(vez, opcoes) {\\n  '+botao, 'async function recomecarNoWorker(vez, opcoes) {');
  }
  if (tratamento==='aviso'||tratamento==='ambos') {
    const i=fonte.indexOf("async function recomecarNoWorker(");
    fonte=fonte.slice(0,i)+fonte.slice(i).replace(aviso,'if(!teste.desenho) '+aviso);
  }
  return fonte;
}
const cache = new Map();''')
a=s.index('  for (const { nomes, ...caso } of etapa')
b=s.index('  if (bloqueadas.size)',a)
s=s[:a]+'''
  const caso=grupos.find(c=>c.cena==='dom' && c.gesto==='759');
  const {novaCena,finalizarTrio}=await import('./captura.mjs');
  for (const variante of ['intacto','botao','aviso','ambos','superficie']) {
    tratamento=variante;
    cache.clear();
    for(let i=1;i<=15;i++) {
      novaCena();
      const [a,aa,b]=await Promise.all(['base','base','opt'].map(id=>tomar(id,caso)));
      finalizarTrio();
      assert.deepEqual(a.map(estado),aa.map(estado));
      assert.deepEqual(a.map(estado),b.map(estado));
      anotar({tipo:"sonda",variante,i,a:a.map(imagem),aa:aa.map(imagem),b:b.map(imagem)});
    }
  }
'''+s[b:]
assert 'modificar(id,nome,dado.toString())' in s
(d/'isolar-janela.mjs').write_text(s)
(t/'r/isolar-janela.sh').write_text((t/'r/perfil.sh').read_text().replace('r5/provar.mjs','r5/isolar-janela.mjs'))
subprocess.run(['node','--check',d/'isolar-janela.mjs'],check=True)
if '--montar' not in sys.argv:
 with (t/'e/isolar-janela.jsonl').open('x') as f:
  subprocess.run(['bash','r/isolar-janela.sh',str(t),'r5','software','1','2','1'],cwd=t,env=dict(os.environ,ALVOS='opt'),stdout=f,check=True)
