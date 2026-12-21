from pathlib import Path
import sys
v=Path(sys.argv[1])
def mudar(nome,pares):
    p=v/nome
    s=p.read_text()
    for a,b in pares:
        assert s.count(a)==1,a
        s=s.replace(a,b)
    p.write_text(s)
mudar("r/perfil.sh", [("gude-r8c","gude-f123"),('$HOME/.cache/ms-playwright/chromium-1255','$t/..')])
mudar("f/provar.mjs",[
    ('["cima4", "tudo-caro"]','["cima4", "tudo-caro", "canhoes-198"]'),
    ('id,porteira=false','id,porteira=true'),
    ('cortes: r.cortes, cameras:', 'fatias:r.fatias, pronta:r.pronta, cortes: r.cortes, cameras:'),
    ('corpo = instrumentar(arquivo,', '''if (arquivo==="externo.js" && id==="antes") corpo=corpo.toString()
            .replace("trabalho.avancar();","$& window.f69.fatias++; window.f69.pronta=!!trabalho.pronta;")
            .replace("sombrasPendentes = trabalho;","$& window.f69.fatias=0; window.f69.pronta=false;");
          corpo = instrumentar(arquivo,'''),
])
mudar("f/pagina-f85.mjs",[
    ('const quantas = pista === "portal-bumper-v295" ? 200','const quantas = pista === "portal-bumper-v295" || pista === "canhoes-198" ? 200'),
    ('"/apoio/pistas-estresse/tudo-caro.json"','"/apoio/pistas-estresse/"+pista+".json"'),
    ('  const erro = f69.aoTestar', '''  document.querySelector('[data-modo="3d"]').click();
  const erro = f69.aoTestar'''),
    ('    await window.f69LiberarCarga?.();','''    const comeco=Date.now();
    while(f69.pronta===false){
      if(Date.now()-comeco>90000) throw Error("Sombras pendentes");
      await new Promise(ok=>setTimeout(ok,5));
    }
    await window.f69LiberarCarga?.();'''),
])
p=v/'f/pagina-f85.mjs'
p.write_text(p.read_text().replace('if (porteira) return {quadros','if (porteira) return {fatias:f69.fatias,pronta:f69.pronta,quadros'))
