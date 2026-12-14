"""Instrumenta cada prova depois da adaptação da F98. Aplicar uma vez."""
from pathlib import Path
import sys
t=Path(sys.argv[1])
for etapa,nome in dict(f73='oficial/3d/medir.mjs',cortes='cortes/f85-exec/prova/f81/3d/medir-f85.mjs',r5='oficial/bancada/rodada-v2.9/pixels.mjs',arrasto='editor/editor.mjs',checkpoints='checkpoints/scripts/browser-f94.mjs').items():
    p=t/nome
    s=p.read_text()
    def mudar(x,y):
        global s
        assert x in s,(etapa,x)
        s=s.replace(x,y,1)
    s="const {instalar,receber,preservar}=await import(process.cwd()+'/capturar.mjs');\n"+s
    mudar('(req, res) => {','''(req, res) => {
  if(req.url.startsWith('/rgba/')) return receber(req,res);''')
    page='page' if etapa=='checkpoints' else 'pagina'
    mudar(page+'.on("pageerror",',f'await instalar({page});\n  '+page+'.on("pageerror",')
    if etapa=='f73':
        mudar('const context = await browser.newContext(','''const numero=++sequencia;
  emitir({tipo:'contexto',numero,caso,id,inicio:Date.now()});
  const context = await browser.newContext(''')
        mudar('async function emPagina(', 'let sequencia=0;\nasync function emPagina(')
        mudar('    await context.close();',"""    emitir({tipo:'fim-contexto',numero,fim:Date.now()});
    await context.close();""")
        mudar('          if (arquivo === "desenho.js" && process.env.F73_OMITIR_CANHAO)', '''          if (arquivo === "externo.js") {
            corpo=corpo.replace("function desenharSimples(sim, fracao, dpr, agora, cam = teste.cam) {", "$& if (sim===SIM_VAZIO) window.camInicial={...cam};");
            if(process.env.F98C_TEMPO) corpo=corpo
              .replace("desenharSimples(SIM_VAZIO,", "window.perturbar('A'); $&")
              .replace("function opcoesDaSimulacaoDoTeste() {", "$& window.perturbar('O');");
          }
          if (arquivo === "desenho.js" && process.env.F73_OMITIR_CANHAO)''')
        mudar('    if (config.fitaAteAbertura) {','''    const abertura = config.abertura ?? config;
    assert.deepEqual(abertura.efetiva,abertura.cam);
    assert.deepEqual([abertura.w,abertura.h],[caso.w*caso.dpr,caso.h*caso.dpr]);
    if (config.fitaAteAbertura) {''')
        mudar('    alvoAbertura: extraInicial?.alvoAbertura,','    alvoAbertura: extraInicial?.alvoAbertura, pausa:extraInicial?.pausa,')
        mudar('    conjuntos[0].push((await emPagina(browser, "v27", caso, null, true)).rgba);','''    const inicial=await emPagina(browser,"v27",caso,null,true);
    conferirAbertura({config:{abertura:inicial}});
    conjuntos[0].push(inicial.rgba);''')
        mudar('aberturas: conjuntos[0], ref, controle, estados:', 'cam:a.config.abertura.cam, aberturas: conjuntos[0], ref, controle, estados:')
        # A matriz nunca retesta automaticamente. Primeiro salva e versiona as imagens.
        s=s[:s.index('  const soAberturaExtra')] + '''  preservar(conjuntos.map((grupo,i)=>[...grupo,candidata[i]]));
''' + s[s.index('  const variantes = conjuntos.flatMap'):]
        mudar('    if (process.env.R6C2_ISOLAR === "1") {','''    if(process.env.F98C_REPETIR){
      const {repetir}=await import(process.cwd()+'/repetir.mjs');
      await repetir({browser,casos,emPagina,provar,emitir,preservar});
    } else if (process.env.R6C2_ISOLAR === "1") {''')
        mudar('assert.match(renderer, gpu ? /NVIDIA/i','assert.match(renderer, gpu ? /^ANGLE [(]NVIDIA, Vulkan /')
        p2=p.with_name('pagina.mjs')
        z=p2.read_text().replace('somenteAbertura, alvoAbertura })','somenteAbertura, alvoAbertura, pausa })').replace('  const erro = f69.aoTestar','''  const espera={};
  if (pausa) window.perturbar=campo=>{
    const agora=Performance.prototype.now.bind(performance);
    const t=agora();
    if(pausa[campo]) while(agora()-t<pausa[campo]) {}
    espera[campo]=agora()-t;
  };
  const erro = f69.aoTestar''').replace('abertura = { rgba:', 'abertura = { efetiva:window.camInicial, espera, rgba:').replace('quadros[j - 1].rgba === sha','(j ? quadros[j - 1].rgba : f69.rgbaAbertura) === sha')
        p2.write_text(z)
    else:
        if etapa=='cortes':
            inicio='  for (let extra = 0; (falta.'
            comando='preservar(conjuntos.map((grupo,i)=>[...grupo,candidataRGBA[i]]));'
        else:
            inicio='for (let extra = 1; (falta.'
            comando={'r5':'preservar(b.map((q,i)=>[imagem(q),imagem(a[i]),imagem(aa[i])]));',
            'arrasto':'preservar(conjuntos.map((grupo,i)=>[...grupo,dados.b.quadros[i].rgba]));',
            'checkpoints':'preservar(conjuntos.map((grupo,i)=>[...grupo,b.dados[i].rgba]));'}[etapa]
        s=s[:s.index(inicio)] + comando+'\n          '+s[s.index('const variantes =',s.index(inicio)):]
        if etapa=='r5': mudar('assert.deepEqual(falta, [], "RGBA da R5 fora do conjunto da base");','if(falta.length) process.exitCode=1;')
    p.write_text(s)
