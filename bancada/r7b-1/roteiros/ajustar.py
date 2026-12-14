from pathlib import Path
import sys, shutil
t=Path(sys.argv[1])
p=t/'r5/pixels-r6b3.mjs'
q=t/'f/medir-r6b3.mjs'
r=t/'r'
for arq in (p,q):
    pasta=arq.parent
    shutil.copyfile(r/'captura.mjs',pasta/'captura.mjs')
    s='import { instalar } from "./captura.mjs";\n'+arq.read_text()
    def troca(a,b):
        global s
        assert a in s,a
        s=s.replace(a,b)
    troca('return id?.endsWith("-worker") ?? false;', 'return process.env.R6B1_WORKER === "1";')
    if arq==p:
        for nome in ('reinicio.mjs','bandeiras.mjs'):
            shutil.copyfile(r/nome,pasta/nome)
        s='import { medirCheckpoint } from "./reinicio.mjs";\nimport { bandeiras } from "./bandeiras.mjs";\n'+s
        troca('["lados","lados-worker"]','[...refs.keys()]')
        troca('["zoom","hover",...fisica]','fisica')
        troca('4-11','8-15')
        troca('  pagina.on("pageerror"', '  if (etapa === "pixel") await instalar(pagina);\n  pagina.on("pageerror"')
        troca('cena !== "tempo-maratona"', 'etapa !== "tempo"')
        troca('if (cena === "tempo-maratona") {','if (cena === "tempo-maratona" || cena === "tempo-checkpoint") {')
        troca('return await pagina.evaluate(maratona, { perfil: gesto, worker });','''if (cena === "tempo-maratona") return await pagina.evaluate(medirMaratona, gesto);
      const defExterna = gesto === "tudo-caro" ? JSON.parse(readFileSync(new URL("../pistas-estresse/tudo-caro.json", import.meta.url))) : null;
      return await pagina.evaluate(medirCheckpoint, { nome: gesto, defExterna, checkpoints: bandeiras[gesto] });''')
        s=s[:s.index('  if (etapa === "tempo") {')]+(r/'medir.js').read_text()+s[s.index('  const anteriores ='):]
        trocar=pasta/'navegador.sh'
        trocar.write_text(trocar.read_text().replace('4-11','8-15'))
    else:
        troca('  const pagina = await context.newPage();','  const pagina = await context.newPage();\n  await instalar(pagina);')
        troca('alvos.lados && ','')
        troca(' &&\n    (caso.pista !== "portal-bumper-v295" || nome.startsWith("lados"))','')
        troca('cpuNode: 28','cpuNode: 15')
    arq.with_name('provar.mjs').write_text(s)
    shutil.copyfile(r/'comparar-imagem.mjs', pasta/'comparar-imagem.mjs')
