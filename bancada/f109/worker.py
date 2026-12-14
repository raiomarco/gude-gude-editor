from pathlib import Path
import sys
p=Path(sys.argv[1])
for etapa,arq in dict(f73='oficial/3d/medir.mjs',cortes='cortes/f85-exec/prova/f81/3d/medir-f85.mjs',r5='oficial/bancada/rodada-v2.9/pixels.mjs').items():
    q=p/arq
    s='import {habilitarCortes} from "./cortes.mjs";\n'+q.read_text()
    if etapa=='r5':
        ponto='function instrumentar(nome, codigo) {'
        assert ponto in s
        s=s.replace(ponto,ponto+'''
  if (process.env.F93_WORKER === "1" && ["teste-no-worker.js","teste-worker.js"].includes(nome)) {
    codigo = habilitarCortes(nome,codigo);
  }''').replace('rtx ? /NVIDIA/i','rtx ? /^ANGLE [(]NVIDIA, Vulkan /')
        s=s.replace('controles:controles.slice(0, 2)', 'cameras:b.map(q=>q.camera),controles:controles.slice(0, 2)')
        pagina=q.with_name('pagina.mjs')
        z=pagina.read_text().replace('nome: "carregamento/" + i, rgba:', 'nome: "carregamento/" + i, camera:{...window.f46.cameraPintada}, rgba:').replace('nome, passo: sim.passos, rgba:', 'nome, passo: sim.passos, camera:{...window.f46.cameraPintada}, rgba:')
        pagina.write_text(z)
    else:
        ponto='          corpo = instrumentar(arquivo, corpo.toString(),'
        assert ponto in s
        s=s.replace(ponto,'''          if (process.env.F93_WORKER==="1") {
            corpo=habilitarCortes(arquivo,corpo.toString()).replaceAll("motor.adiantar();","");
          }
'''+ponto)
    q.write_text(s)
