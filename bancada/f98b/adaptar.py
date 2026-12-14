from pathlib import Path
import gzip,json
aux=Path('/tmp/gude-f98b-aux')
f=aux/'bancada/f98'
p=aux/'serie/oficial/3d'
casos=[]
for arq in sorted((f/'dados').glob('f73-a-*.jsonl.gz')):
    serie=arq.name.split('.')[0]
    dados=[json.loads(l) for l in gzip.open(arq,'rt')]
    for d in dados:
        if not d.get('falta'): continue
        c=d['caso']
        ref,=[x for x in dados if x['tipo']=='referencia' and x['caso']==c]
        lote=f"lote-{serie}-{c['nome']}-{c['w']}x{c['h']}.jsonl.gz"
        ab=next(x['abertura'] for x in map(json.loads,gzip.open(f/'dados'/lote,'rt')) if x['tipo']=='isolada')
        alvos={i:d['candidata'][i] for i in d['falta']}
        nome=next(iter(alvos.values()))[:8]
        hist=dict(ref,cam=ab['cam'],alvos=alvos,serie=serie)
        (aux/(nome+'.json')).write_text(json.dumps(hist))
        casos.append([nome,serie[-3],serie[-1],c['dpr'],c['nome'],f"{c['w']}x{c['h']}"])
(aux/'casos').write_text(''.join(' '.join(map(str,r))+'\n' for r in casos))
def sub(s,a,b):
    assert s.count(a)==1,a
    return s.replace(a,b)
def ler(nome):
    arq=p/nome
    original=p/(nome+'.f98')
    if not original.exists(): original.write_bytes(arq.read_bytes())
    return original.read_text()
s=ler('medir.mjs')
s=s[:s.index('async function isolar(')] + Path('isolar.mjs').read_text() + s[s.index('async function revalidar('):]
s=sub(s,'      alvoAbertura: extraInicial?.alvoAbertura,','      extraInicial,')
s=sub(s,'          if (arquivo === "desenho.js" && process.env.F73_OMITIR_CANHAO)', '''          if (arquivo === "externo.js") {
            corpo=corpo.replace("desenharSimples(SIM_VAZIO,", "window.f98.abrir(); $&")
              .replace("async function aoPrepararTeste(montagem, revisaoAtual) {", "$& window.f98.ocioso++;")
              .replace(/function opcoesDaSimulacaoDoTeste\\([^)]*\\) \\{/, "$& window.f98.opcoes();")
              .replace("return { quantas, semente, lugares };", "window.f98.fimOpcoes(); $&")
              .replace("function mostrarSimulacaoDoTeste(sim, lugares, manterCamera) {", "$& window.f98.pronta();")
              .replace("function desenharSimples(sim, fracao, dpr, agora, cam = teste.cam) {", "$& if(sim===SIM_VAZIO) window.f98.cam = {...cam};");
          }
          if (arquivo === "desenho.js" && process.env.F73_OMITIR_CANHAO)''')
(p/'medir.mjs').write_text(s)
s=ler('pagina.mjs')
s=sub(s,'somenteAbertura, alvoAbertura })','somenteAbertura, extraInicial })')
s=sub(s,'  const erro = f69.aoTestar', '''  const agora=Performance.prototype.now.bind(performance);
  const inicioTeste=agora();
  const dados={ocioso:0,checkpoint:definicao.checkpoints?.length??0};
  const parar=ms=>{
    const t=agora();
    if(ms) while(agora()-t<ms) {}
    return agora()-t;
  };
  window.f98={
    ...dados,
    abrir(){dados.esperaA=parar(extraInicial.esperaA); dados.inicioPintura=agora()-inicioTeste},
    opcoes(){dados.esperaO=parar(extraInicial.esperaO); dados.inicioO=agora()-inicioTeste},
    fimOpcoes(){dados.opcoes=agora()-inicioTeste-dados.inicioO},
    pronta(){dados.pronta=agora()-inicioTeste}
  };
  window.fotos={};
  window.fotografar=async (q,hash,copia)=>{
    if (extraInicial.fotos[q]?.includes(hash)) return;
    if (!(q in extraInicial.fotos)) return;
    window.fotos[q]=new Uint8Array(await (await copia.convertToBlob()).arrayBuffer()).toBase64();
  };
  const erro = f69.aoTestar''')
s=sub(s,'    const tela = $("teste-tela");','    dados.fimPintura=agora()-inicioTeste;\n    const tela = $("teste-tela");')
s=sub(s,'    if (somenteAbertura) return abertura;', '''    await window.fotografar(0,abertura.rgba,cx.canvas);
    Object.assign(abertura,{efetiva:window.f98.cam,dados,fotos:window.fotos});
    if (somenteAbertura) return abertura;''')
s=sub(s,'if (alvoAbertura !== undefined && abertura.rgba !== alvoAbertura) {','if (extraInicial.limite===0 && abertura.rgba!==extraInicial.alvos[0]) {')
s=sub(s,'    if (observarLadrilhos && quadros.length === 0) {','    await window.fotografar(quadros.length+1,rgba,copia);\n    if (observarLadrilhos && quadros.length === 0) {')
s=sub(s,'({ quadros, cortes, abertura: f69.rgbaAbertura, captura,','({ quadros, cortes, fotos:window.fotos, ocioso:window.f98.ocioso, abertura: f69.rgbaAbertura, captura,')
s=sub(s,'!extraInicial.alvos.some(([j, sha]) => quadros[j - 1].rgba === sha);','!Object.entries(extraInicial.alvos).some(([j, sha]) => quadros[j - 1].rgba === sha);')
(p/'pagina.mjs').write_text(s)
s=(p/'medir.mjs').read_text()
s=sub(s,'  const worker = process.env.F93_WORKER === "1";','  const worker = extraInicial?.worker ?? (process.env.F93_WORKER === "1");')
s=sub(s,'custo: Number(process.env.F93_CUSTO) || undefined','custo: extraInicial?.custo ?? (Number(process.env.F93_CUSTO) || undefined)')
s=sub(s,'      await isolar(browser, casos[0]);','      if (process.env.F98_MISTURA) await misturar(browser); else await isolar(browser, casos[0]);')
(p/'medir.mjs').write_text(s+"\n"+Path('misturar.mjs').read_text())

# Contextos que desenhavam em paralelo aos casos grandes na primeira F73.
for nome,serie,pista,limite in [('normal2','f73-a-w1-2','tudo-caro-normal-2',75),
                                ('queda1','f73-a-w1-2','tudo-caro-queda-1',65),
                                ('maratona2','f73-a-w0-2','cima4-normal-2',28)]:
    d=next(x for x in map(json.loads,gzip.open(f/'dados'/(serie+'.jsonl.gz'),'rt'))
           if x['tipo']=='referencia' and x['caso']['nome']==pista and x['caso']['w']==1920)
    (aux/(nome+'.json')).write_text(json.dumps(dict(d,serie=serie,limite=limite,alvos={})))
