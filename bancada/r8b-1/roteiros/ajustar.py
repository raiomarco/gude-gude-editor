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
shutil.copyfile(r/'dom.mjs',p.parent/'dom.mjs')
arq=p.with_name('provar.mjs')
s='import {compor} from "./dom.mjs";\n'+arq.read_text()
troca('const editor = fisica;', 'const editor = fisica;')
troca('const fisica = [...refs.keys()];\nconst editor = fisica;', 'const editor = [...refs.keys()];\nconst fisica = editor.filter(id=>!["11","22"].includes(id));')
troca('  { cena: "portas", nomes: fisica, modo: "3d", custo },','''  ...[759,760,761].map(largura=>({cena:"dom",gesto:String(largura),nomes:editor,custo})),
  { cena: "cartoes", nomes: editor, custo },
  { cena: "portas", nomes: fisica, modo: "3d", custo },''')
troca('viewport: ["f52","ciclo"].includes(cena)', 'viewport: cena==="dom" ? { width:Number(gesto),height:720 } : ["f52","ciclo"].includes(cena)')
troca('window.f46 = { aoTestar, desenharQuadroDoTeste };','window.f46 = { aoTestar, desenharQuadroDoTeste, codigoDOM:gerarCodigo };')
troca('    if (cena === "jogo" ||', '''    if (cena === "dom") {
      const fotos = await compor(pagina,Number(gesto),dpr,worker);
      anotar({tipo:"janela",id,largura:Number(gesto),fotos});
      assert.deepEqual(erros, []);
      return fotos;
    }
    if (cena === "cartoes") {
      const cards=await pagina.evaluate(miniaturas,"prova");
      assert.deepEqual(erros, []);
      return cards.flatMap(c=>c.fotos ? c.fotos.map((hash,i)=>({hash,i,tema:c.tema})) : [{hash:c.miniatura,jogo:c.jogo,comprimento:c.comprimento},{hash:c.cartao,jogo:c.jogo}]);
    }
    if (cena === "jogo" ||''')
arq.write_text(s)
troca('    const alvo = "pista.msDosEncontros', '''    if (etapa === "tempo") codigo=codigo.replace("  pista.ladoDasParedes = lados ?", "  window.guardar?.(ladosDasParedes,pista.paredes,pista.blocoDaParede,chaoDosBlocos);\\n  pista.ladoDasParedes = lados ?");
    const alvo = "pista.msDosEncontros''')
troca('if (cena === "tempo-maratona" || cena === "tempo-checkpoint")', 'if (cena === "tempo-blocos" || cena === "tempo-maratona" || cena === "tempo-checkpoint")')
troca('      return await pagina.evaluate(medirCheckpoint,', '''      if (cena === "tempo-blocos") return await pagina.evaluate(tempoBlocos,{nome:gesto,defExterna,pistas:pistas.toString()});
      return await pagina.evaluate(medirCheckpoint,''')
for nome in ['pistas.mjs','tempo-blocos.mjs']:
    shutil.copyfile(r/nome,p.parent/nome)
arq.write_text('import { pistas } from "./pistas.mjs";\nimport { tempoBlocos } from "./tempo-blocos.mjs";\n'+s)

troca('async function tomar(id, caso) {','async function tomar(id, caso, limiteF52 = null) {')
troca('const quadros = await tomar("base", c);','const quadros = await tomar("base", c, limiteF52);')
troca('        tomar: async id => (await tomar(id, caso))', '        prefixo: caso.cena==="f52" && caso.modo==="3d" ? async fim=>(await tomar("base",caso,fim)).map(q => ({hash:imagem(q),estado:estado(q)})) : undefined,\n        tomar: async id => (await tomar(id, caso))')
arq.write_text('import { pistas } from "./pistas.mjs";\nimport { tempoBlocos } from "./tempo-blocos.mjs";\n'+s)
troca('  if (process.env.R6B3_AMOSTRAS_BASE) {',(r/'controles.js').read_text()+'  if (process.env.R6B3_AMOSTRAS_BASE) {')
troca('of etapa !== "pixel" || process.env.R6B3_AMOSTRAS_BASE ?', 'of etapa !== "pixel" || process.env.R8_CONTROLES || process.env.R6B3_AMOSTRAS_BASE ?')
arq.write_text('import { pistas } from "./pistas.mjs";\nimport { tempoBlocos } from "./tempo-blocos.mjs";\n'+s)
# Retomar o que ainda não produziu uma prova, preservando divergências.
p1=p.with_name('provar.mjs')
s=p1.read_text()
troca('    const candidatas = nomes.filter(n => ativas.has(n)', '''    const ja=process.env.R8_RETOMAR?readFileSync(process.env.R8_RETOMAR,"utf8").split("\\n").filter(Boolean).map(JSON.parse).filter(x=>x.caso===campo&&x.tipo==="prova").map(x=>x.nome):[];
    const candidatas = nomes.filter(n => !ja.includes(n) && ativas.has(n)''')
p1.write_text(s)
p2=q.with_name('provar.mjs')
s=p2.read_text()
troca('  const nomes = Object.keys(alvos).filter(nome => !bloqueadas.has(nome));','''  const ja=process.env.R8_RETOMAR?readFileSync(process.env.R8_RETOMAR,"utf8").split("\\n").filter(Boolean).map(JSON.parse).filter(x=>x.caso?.nome===caso.nome&&x.tipo==="prova").map(x=>x.nome):[];
  const nomes = Object.keys(alvos).filter(nome => !ja.includes(nome) && !bloqueadas.has(nome));
  if(ja.length&&!nomes.length)return true;''')
p2.write_text(s)
shutil.copyfile(r/'tempo-passo.mjs',p.parent/'tempo-passo.mjs')
s='import {tempoPasso} from "./tempo-passo.mjs";\n'+p1.read_text()
troca('if (cena === "tempo-blocos" || cena === "tempo-maratona"', 'if (cena === "tempo-passo" || cena === "tempo-blocos" || cena === "tempo-maratona"')
troca('      if (cena === "tempo-blocos") return', '      if (cena === "tempo-passo") return await pagina.evaluate(tempoPasso,{nome:gesto,defExterna});\n      if (cena === "tempo-blocos") return')
p1.write_text(s)
troca('resultado = await pagina.evaluate(async gesto => {\n        const { executar }', 'resultado = await pagina.evaluate(async ({gesto,n}) => {\n        const { executar }')
troca('await executar({ n: 200, gesto, prova: true','await executar({ n, gesto, prova: true')
troca('return (await window.f42Rodar()).estados;\n      }, gesto);','return (await window.f42Rodar()).estados;\n      }, {gesto,n:Number(process.env.R8_PECAS??200)});')
p1.write_text(s)
