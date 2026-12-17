from pathlib import Path
import os,sys,re,json,subprocess
t=Path(sys.argv[1])
serie,caso,indice,total,intervalo=sys.argv[2:7]
cadencia=int(sys.argv[7]) if len(sys.argv)>7 else 0
grupo,perfil,dpr,custo,worker=serie.split('-')
d=t/('r5' if grupo=='r5' else 'f')
def nome(x):
 k=x.get('caso')
 return k['nome'] if isinstance(k,dict) else k
registros=[json.loads(l) for l in (t/'e'/(serie+'.jsonl')).open()]
dados=[x for x in registros if nome(x)==caso]
prova,=[x for x in dados if x['tipo']=='prova']
assert not prova['estados']
primeira=[x for x in dados if x['tipo']=='controle' and x['tomada']==1][-1]
assert primeira['estadoSHA256']==prova['estadoSHA256']
cfg=dict(inicial=primeira['hashes'],estado=prova['estadoSHA256'],fim=int(indice),total=int(total),intervalo=int(intervalo))
cfg['cadencia']=cadencia
cfg['salvar']=[h for i,h in enumerate(cfg['inicial']) if any(x['tipo']=='controle' and len(x['hashes'])>i and x['hashes'][i]!=h for x in dados)]
# Uma variação pode aparecer só nos controles extras, quando o trio original
# já descartou os bytes. Preserve também o quadro pedido se o trio concordar.
cfg['salvar'].append(prova['quadrosB'][int(indice)])
dest=t/'e/controles'
dest.mkdir(exist_ok=True)
saida=dest/(serie+'_'+caso.replace('/','-')+'_'+indice+'_'+intervalo+('_cadencia'+str(cadencia) if cadencia else '')+'.jsonl')
(d/'trios-captura.mjs').write_text((d/'captura.mjs').read_text().replace('let trio=false;',"""let trio=false;
const {inicial,salvar}=JSON.parse(process.env.R8_TRIOS);
const gravar=new Set(salvar);""").replace('q.resolve(!iguais)','q.resolve(!iguais || gravar.has(hash) || hash!==inicial[i])').replace('imagens.set(hash, { gz, w, h });','imagens.set(hash, { gz, w, h }); gravar.delete(hash);'))
(d/'controles.mjs').write_text(Path(__file__).with_suffix('.mjs').read_text().replace('./captura.mjs','./trios-captura.mjs'))
(d/'trios.mjs').write_text((d/'provar.mjs').read_text().replace('./comparar-imagem.mjs','./controles.mjs').replace('./captura.mjs','./trios-captura.mjs'))
if caso.startswith('dom/'):
 assert grupo=='r5' and int(intervalo)==0
 p=d/'trios.mjs'
 p.write_text(p.read_text().replace('./dom.mjs','./trios-dom.mjs'))
 dom=(d/'dom.mjs').read_text().replace('./captura.mjs','./trios-captura.mjs')
 dom=dom.replace('export async function compor', 'let ordinal=0;\nexport async function compor')
 dom=dom.replace('const fotos=[];', """const fotos=[];
  const ordem=ordinal++, pausa=ms=>new Promise(ok=>setTimeout(ok,ms));
  const {cadencia}=JSON.parse(process.env.R8_TRIOS);""")
 dom=dom.replace('  await pagina.evaluate(()=>{\n    window.anteriorDOM=', """  if(cadencia) await pausa(ordem*7%37);
  await pagina.evaluate(()=>{
    window.anteriorDOM=""")
 dom=dom.replace('  await foto("Recomeçar","teste");', """  if(cadencia===2) await pagina.bringToFront();
  if(cadencia) await pausa(ordem*17%81);
  await foto("Recomeçar","teste");""")
 dom=dom.replace("    const {data}=await cdp.send", """    if(cadencia && nome==='Recomeçar') await pausa(ordem*11%37);
    const {data}=await cdp.send""")
 assert 'window.anteriorDOM=' in dom and 'pausa(ordem*7' in dom
 (d/'trios-dom.mjs').write_text(dom)
elif cadencia:
 assert grupo=='r5' and caso.endswith('/cima4/3d') and caso.startswith('f52/') and int(intervalo)==0
 p=d/'trios.mjs'
 js=p.read_text()
 # A fita fornece o intervalo à função injetada. O relógio interno, as entradas
 # e o produto servido permanecem iguais em todas as tomadas.
 js=js.replace('const f52 = await import', 'let tomadaR8=0;\nconst f52 = await import')
 js=js.replace('async function tomar(id, caso, limiteF52 = null) {', 'async function tomar(id, caso, limiteF52 = null) {\n  const ordemR8=tomadaR8++;')
 js=js.replace('intervaloReal, limiteF52 })"', 'intervaloReal, limiteF52, ordemR8, cadencia })"')
 js=js.replace('dpr, worker, limiteF52, intervaloReal: intervaloRTX', 'dpr, worker, limiteF52, ordemR8, cadencia:'+str(cadencia)+', intervaloReal: intervaloRTX')
 alvo='    .replace("  await abrir();'
 assert js.count(alvo)==1
 js=js.replace(alvo, """    .replace("    try { await window.f46RAF(dt, custo); }", `
    if (fase==="corrida" && i>=36 && i<=39) {
      const atraso = (ordemR8*17 + (i-36)*7 + cadencia*13)%41;
      await new Promise(ok=>setTimeout(ok,atraso));
    }
    try { await window.f46RAF(dt, custo); }`)
"""+alvo)
 p.write_text(js)
perfil_sh=(t/'r/perfil.sh').read_text().replace('programa=provar','programa=trios').replace('/provar.mjs','/trios.mjs').replace('R6B3_INTERVALO_RTX=0','R6B3_INTERVALO_RTX='+str(int(intervalo)))
(t/'r/trios.sh').write_text(perfil_sh)
filtro='^'+re.escape(caso)+(' ' if grupo=='r5' else '$')
with saida.open('x') as f:
 subprocess.run(['bash','r/trios.sh',str(t),grupo,perfil,dpr,custo,worker[-1],filtro],cwd=t,env=dict(os.environ,ALVOS='opt',R8_TRIOS=json.dumps(cfg)),stdout=f,check=True)
controles=[x for l in saida.open() if (x:=json.loads(l))['tipo']=='controle']
assert len(controles)==int(total) and all(nome(x)==caso for x in controles)
print(serie,caso,indice,intervalo,sum(x['hashes'][int(indice)]==prova['quadrosB'][int(indice)] for x in controles),'/',total,flush=True)
