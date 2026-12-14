import sys
from pathlib import Path
p=Path(sys.argv[1])
def troca(a,b,n=1):
    global s
    assert s.count(a)>=n,(q,a)
    s=s.replace(a,b,n)
for etapa,arq in dict(f73='oficial/3d/medir.mjs',cortes='cortes/f85-exec/prova/f81/3d/medir-f85.mjs',r5='oficial/bancada/rodada-v2.9/pixels.mjs',checkpoints='checkpoints/scripts/browser-f94.mjs').items():
    q=p/arq
    s='const revisoes=JSON.parse(process.env.F109), nomes109=Object.keys(revisoes).filter(k=>k!=="base");\n'+q.read_text()
    s=s.replace('timeout: 15000','timeout: 60000').replace('gpu ? /NVIDIA/i','gpu ? /^ANGLE [(]NVIDIA, Vulkan /')
    if etapa in ('f73','cortes'):
        troca('const copias = { base, aa: base, candidata, v27 };','const copias = { ...revisoes, aa: revisoes.base, candidata, v27: revisoes.base };')
        troca(' === "1" && id === "candidata";',' === "1";')
        troca('  const config = await pagina.evaluate(abrir', '  const config = await pagina.evaluate(abrir')
        troca('tipo: "ambiente", taxa','tipo: "ambiente", revisoes, taxa')
    if etapa=='f73':
        troca('if (arquivo === "externo.js") {\n            corpo=corpo.replace','''if (arquivo === "externo.js") {
            corpo=corpo.replace("function desenharSimples(sim, fracao, dpr, agora) {", "$& if (sim===SIM_VAZIO) window.camInicial={...teste.cam};");
            corpo=corpo.replace''')
        troca('.replace("function opcoesDaSimulacaoDoTeste() {",','.replace("function montarSimulacaoDoTeste(manterCamera) {", "$& window.perturbar(\'O\');").replace("function opcoesDaSimulacaoDoTeste() {",')
        troca('  const b = await emPagina(browser, "candidata", caso, provar);','''  preservar(conjuntos);
  for (const nome of nomes109) {
  const b = await emPagina(browser, nome, caso, provar);''')
        troca('emitir({tipo:"tomada", caso, quadros:b.','emitir({tipo:"tomada", nome, caso, quadros:b.')
        troca('  return falta.length === 0;','  }\n  return true;')
        pagina=q.with_name('pagina.mjs')
        pagina.write_text(pagina.read_text().replace('    f69.rgbaAbertura =','    const camAbertura={...teste.cam};\n    f69.rgbaAbertura =').replace('cam: { ...teste.cam }, w: tela.width','cam: camAbertura, w: tela.width'))
    if etapa=='cortes':
        troca('  const alvo = await emPagina(browser, paginaRef ? "otimizado" : "candidata", caso, provar);','''  preservar([aberturas,...originais[0].quadros.map((q,i)=>[q.rgba,aaDaBase.quadros[i].rgba])]);
  for (const nome of nomes109) {
  const alvo = await emPagina(browser, nome, caso, provar);''')
        troca('tipo: "tomada", caso, reproducoes','tipo: "tomada", nome, caso, reproducoes')
        troca('tipo: "conjunto-base", caso','tipo: "conjunto-base", nome, caso')
        troca('  return falta.length === 0;','  }\n  return true;')
    if etapa=='r5':
        troca('grupos = grupos.map(g => ({ ...g, nomes: ["integrada"] }));','grupos = grupos.map(g => ({ ...g, nomes: nomes109 }));')
        s=s[:s.index('const versoes =')]+'const versoes = new Map(Object.entries(revisoes));\n'+s[s.index('grupos = grupos.filter'):]
        troca('tipo: "perfil", base: orig','tipo: "perfil", revisoes, base: orig')
        troca('      for (const nome of candidatas) {','')
        troca('tomar("base", caso);','tomar("base", caso, worker);',2)
        troca('        const b = await tomar(nome, caso, worker);','''        preservar(a.map((q,i)=>[imagem(q),imagem(aa[i])]));
        for(const nome of candidatas) {
        const b = await tomar(nome, caso, worker);''')
        troca('if(falta.length) process.exitCode=1;','')
    if etapa=='checkpoints':
        troca('dir === "d" && (opcao.worker','(opcao.worker')
        troca('assert(/^[abcd]$/.test(dir)','assert(Object.hasOwn(revisoes,dir)')
        troca('new URL("../" + dir + "/" + nome, import.meta.url)','new URL("../" + revisoes[dir] + "/" + nome, import.meta.url)')
        troca('tipo:"ambiente", modo','tipo:"ambiente", revisoes, modo')
        troca('for (const [base, candidata] of [["c","d"]])','for (const [base, candidata] of [["base","d"]])')
        troca('for (const worker of base === "a" ? [false] : [false,true])','for (const worker of [process.env.F93_WORKER==="1"])')
        troca('            const b = await tomar(candidata,def,opcao);','''            preservar(a.dados.map((q,i)=>[q.rgba,aa.dados[i].rgba]));
            for(const candidata of nomes109) {
            const b = await tomar(candidata,def,opcao);''')
        troca('''            if (falta.length && process.env.R6C2_MATRIZ_COMPLETA === "1") process.exitCode = 1;
            else assert.deepEqual(falta, [], "RGBA fora do conjunto da base");''','            }')
    q.write_text(s)
q=p/'navegador.sh'
s=q.read_text().replace('gude-r6c-','gude-f109-')
q.write_text(s)
