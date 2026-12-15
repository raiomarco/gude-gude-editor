from pathlib import Path
import sys
t=Path(sys.argv[1])
f=t/'f'
def change(path,a,b):
    p=f/path
    s=p.read_text()
    assert a in s,a
    p.write_text(s.replace(a,b))
change('instrumentar-f85.mjs','texto = texto.replace("function pintarQuadroDoTeste(sim, agora, cam, modo) {",','texto = texto.replace(/function pintarQuadroDoTeste\\(sim, agora, cam(, modo)?\\) \\{/,')
change('instrumentar-f85.mjs','    const placar =',r'''    texto=texto.replace(/(function desenharSimples\(sim, fracao, dpr, agora(, cam = teste\.cam)?\) \{)/,
      (_,assinatura,cam)=>assinatura+"\n  window.f69.aberturaEfetiva = { ..."+(cam?"cam":"teste.cam")+" };");
    const placar =''')
change('pagina-f85.mjs','f69.cameraAbertura = { ...teste.cam };','if (!f69.aberturaEfetiva) throw Error("Abertura sem câmera"); f69.cameraAbertura = f69.aberturaEfetiva;')
s=(f/'pagina-f85.mjs').read_text()
a=(f/'pagina.mjs').read_text()
fita=a[a.index('  for (let i = 0; i < 3; i++) await quadro("porteira"'):a.index('  return { quadros, cortes, abertura:')]
s=s.replace('  if (!queda) throw Error', '  if (normal) {\n'+fita+'''    return { quadros, cortes, abertura: f69.rgbaAbertura, cameraAbertura: f69.cameraAbertura, camerasPintadas };
  }
  if (!queda) throw Error''').replace('export async function provar({ worker,','export async function provar({ normal, worker,')
(f/'pagina-f85.mjs').write_text(s)
change('provar.mjs','const pistasDaProva =', 'const normal = process.env.BATERIA === "f73";\nconst pistasDaProva =')
change('provar.mjs','if (process.env.R6B3_PISTA_V295) pistasDaProva', 'if (!normal && process.env.R6B3_PISTA_V295) pistasDaProva')
change('provar.mjs','const nome = [pista, queda ? "queda" : "normal", dpr].join("-");','const nome = [pista, queda ? "queda" : "normal", dpr, w+"x"+h].join("-");')
change('provar.mjs','corteOcupado: process.env.F73_PROVA_PISO_OCUPADO === "1"', 'normal, corteOcupado: normal && caso.queda')
change('provar.mjs',' && !worker) await esperaDeCarga;', ') await esperaDeCarga;')
change('provar.mjs','if (!filtro || new RegExp(filtro).test(nome))', 'if (!filtro || new RegExp(filtro).test(nome))')
change('provar.mjs','const r = await emPagina(browser, id, caso, provar);','''const r = await emPagina(browser, id, caso, provar);
      assert.equal(r.quadros.length, normal ? caso.queda ? 90 : 75 : 93);
      assert.equal(r.cortes.length, normal ? caso.queda ? 4 : 0 : 6);
      assert.equal(r.quadros.length,r.camerasPintadas.length);''')
p=t/'r5/provar.mjs'
s=p.read_text().replace('id === "worker-testar-a4" : comWorker','id === "17" : comWorker').replace('    if (etapa !== "pixel") await pagina.bringToFront();','''    if (etapa !== "pixel") {
      await pagina.bringToFront();
      const cdp=await pagina.context().newCDPSession(pagina);
      await cdp.send("Emulation.setCPUThrottlingRate", {rate:4});
      await pagina.evaluate(()=>window.f42Passo=()=>new Promise(requestAnimationFrame));
    }''').replace('pagina.evaluate(medirMaratona, gesto)','pagina.evaluate(maratona, { perfil: gesto, worker })')
s=s[:s.index('    const ensaios = [')]+'''    const ensaios = [
      ...["miniatura","abertura"].map(g=>["miniaturas", g, ["base","13","A2"]]),
      ...["abrir","testar"].map(g=>["tempo-montagem", g, ["base","14","A2"]]),
      ["tempo-maratona",perfilCPU,["base","17","A2"]],
    ];
'''+s[s.index('    const medirCPU ='):]
p.write_text(s)
