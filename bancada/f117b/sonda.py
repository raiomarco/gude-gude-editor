# Usa o capturador e a barreira de repintura da F109b. A chamada precisa
# ocorrer imediatamente após o quadro alvo, antes de a física avançar.
from pathlib import Path
import subprocess,sys
t=Path(sys.argv[1])
v=t/'visual'
r=t/'sonda'
(r/'r').mkdir(parents=True,exist_ok=True)
(r/'f').mkdir(exist_ok=True)
def trocar(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
for p in (v/'f').glob('*'):
 if p.is_file() and p.name not in ['repintar.mjs','pagina-repintura.mjs']:
  (r/'f'/p.name).write_bytes(p.read_bytes())
(r/'f/chromium.sh').chmod(0o755)
s=(v/'r/perfil.sh').read_text()
trocar('"$t/f/provar.mjs" prova','"${t%/visual}/sonda/f/repintar.mjs" prova')
trocar('RGBA="$t/e/rgba"', 'RGBA="${t%/visual}/sonda/rgba"')
(r/'r/perfil.sh').write_text(s)
s=(r/'f/provar.mjs').read_text()
if sys.argv[2]=='cortes-rtx-1-2-w0':
 trocar('cortes: i<13 ? []','cortes: i<3 ? []')
(r/'f/provar.mjs').write_text(s)
s=(t/'repintar.mjs').read_text()
trocar('if(n<64&&n>3)return;', 'if(n!==window.quadroAlvo&&n>3)return;')
trocar('if(!window.testeDoEditor.pausado||indice<=f.n-12||inicio<=f.n-12||indice>f.n)throw Error("Fora do trecho pausado");',
       'if(!imediata||f.n!==indice||inicio!==indice)throw Error("Repintura fora do quadro");')
trocar('original,entradas,hashes,anteriores,','original,entradas,hashes,anteriores,originais:fita.map(q=>q.hash),')
s=s.replace('cortes: i<3 ?', 'cortes: i<13 ?') if sys.argv[2]!='cortes-rtx-1-2-w0' else s
(r/'gerar.mjs').write_text(s)
subprocess.run(['node',str(r/'gerar.mjs'),str(r)],check=True)
s=(r/'f/pagina-f85.mjs').read_text()
trocar('quedas: sim.quedas.length });','''quedas: sim.quedas.length });
    if (window.quadroAlvo === quadros.length) window.sondaImediata=await window.repetirAgora();''')
(r/'f/pagina-repintura.mjs').write_text(s)
