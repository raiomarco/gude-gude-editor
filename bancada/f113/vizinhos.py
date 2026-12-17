"""Repete só a base no caso da F73. Varia a ordem dos contextos anteriores e a espera entre quadros."""
import json
from pathlib import Path
from subprocess import run
import sys

t = Path(sys.argv[1])
dpr = int(sys.argv[3]) if len(sys.argv) > 3 else 1
assert dpr in (1, 2)
serie = f"f73-rtx-{dpr}-2-w1"
caso = "tudo-caro-normal-1-911x697" if dpr == 1 else "tudo-caro-normal-2-1280x720"
indices = (69, 72) if dpr == 1 else (3, 64)
original = t / "r/controles.py"
dest = t / "r/vizinhos.py"
fonte = original.read_text()
# O identificador do lote diferencia os históricos de navegador, sem mudar o custo da fita.
a = fonte.index("elif cadencia:")
b = fonte.index("perfil_sh=",a)
fonte = fonte[:a] + '''
elif cadencia:
 assert grupo=="f73" and caso in ("tudo-caro-normal-1-911x697", "tudo-caro-normal-2-1280x720") and int(intervalo)==0
 p=d/"trios.mjs"
 js=p.read_text().replace('from "./pagina-f85.mjs"', 'from "./vizinhos-f85.mjs"')
 js=js.replace('normal, corteOcupado: normal', 'ordemF113:ordem++, normal, corteOcupado: normal')
 js=js.replace('async function emPagina(', 'let ordem=0;\\nasync function emPagina(')
 # Os contextos anteriores não entram nos controles. Todos usam o mesmo renderer e a base sem Worker.
 pos=js.index("  await compararImagem({")
 js=js[:pos]+"""
  const {cadencia}=JSON.parse(process.env.R8_TRIOS);
  const historicos=[
    [],
    [["cima4",true,911,697]],
    [["cima4",false,911,697],["cima4",true,911,697]],
    [["tudo-caro",true,585,464],["cima4",true,911,697]],
    [["tudo-caro",false,1280,720]],
    [["cima4",true,585,464],["cima4",false,911,697]],
  ];
  const grandes=[
    [],
    [["cima4",true,1280,720]],
    [["cima4",false,1280,720],["cima4",true,1280,720]],
    [["tudo-caro",true,585,464],["cima4",true,1280,720]],
    [["tudo-caro",false,911,697]],
    [["cima4",true,585,464],["cima4",false,1280,720]],
  ];
  const anteriores=(caso.dpr===1?historicos:grandes)[(cadencia-1)%historicos.length];
  emitir({tipo:"historico",cadencia,anteriores});
  for(const [pista,queda,w,h] of anteriores) {
    novaCena();
    const trio=await Promise.all([1,2,3].map(()=>emPagina(browser,"base",{...caso,pista,queda,w,h},provar)));
    finalizarTrio();
    assert(trio.every(r=>r.quadros.length===(queda?90:75)));
  }
  ordem=(cadencia-1)*3;
""" +js[pos:]
 js=js.replace('import { instalar }','import { instalar, novaCena, finalizarTrio }')
 p.write_text(js)
 pagina=(d/'pagina-f85.mjs').read_text()
 pagina=pagina.replace('function provar({ normal,','function provar({ ordemF113, normal,')
 antes='    await window.f69Quadro(dt);'
 assert pagina.count(antes)==1
 pagina=pagina.replace(antes,"""    if ((fase==="turbo de perto" || (devicePixelRatio===2 && fase==="porteira")) && ordemF113>=18) {
      const pausa=(ordemF113*13+quadros.length*7)%37;
      await new Promise(ok=>setTimeout(ok,pausa));
    }
""" + antes)
 (d/"vizinhos-f85.mjs").write_text(pagina)
''' + fonte[b:]
dest.write_text(fonte)
dest.with_suffix(".mjs").write_text(original.with_suffix(".mjs").read_text())
for lote in range(1, int(sys.argv[2])+1):
    saida = t / f"visual/e/controles/{serie}_{caso}_{indices[-1]}_0_cadencia{lote}.jsonl"
    if not saida.exists():
        run([sys.executable,"-I",dest,t/"visual",serie,caso,str(indices[-1]),"3","0",str(lote)],check=True)
    linhas = [json.loads(l) for l in saida.read_text().splitlines()]
    controles = [x for x in linhas if x["tipo"]=="controle"]
    assert len(controles)==3
    print(lote,[[x["hashes"][i][:8] for i in indices] for x in controles],flush=True)
