# Aplicar à árvore de ensaio criada pela F111 em 4b6a906.
from pathlib import Path
import sys
t=Path(sys.argv[1])
for name in ['perfil','dirigir','dirigida','serie']:
 p=t/'r'/(name+'.sh')
 s=p.read_text().replace('gude-f111','gude-r8c').replace("ALVOS='17 trio'",'ALVOS=opt').replace("ALVOS='14 trio'",'ALVOS=opt').replace('ALVOS=trio','ALVOS=opt').replace('sleep 15','timeout 30 sleep 30 || true').replace('if [[ $dpr = 1 ]]; then export PAGINAS=3; else export PAGINAS=2; fi','export PAGINAS=3')
 p.write_text(s)
for grupo in ['f','r5']:
 d=t/grupo
 p=d/'cortes.mjs'
 s=p.read_text().replace('export function habilitarCortes(arquivo, fonte) {','''export function habilitarCortes(arquivo, fonte) {
  // O produto integrado já sabe cortar e recuar. A velocidade vem da sonda da v2.95.
  if (arquivo === "teste-no-worker.js" && fonte.includes("derrubarBlocos(ids)")) return fonte;
  if (arquivo === "teste-worker.js" && fonte.includes("function salvarMarco(")) {
    return trocar(fonte, 'if (acao.acao === "largar") largar(sim);',
      'if (acao.acao === "largar") { largar(sim); if(pedido.opcoes.r6Velocidade) sim.bolinhas[0].corpo.setLinvel(pedido.opcoes.r6Velocidade,true); }');
  }''')
 p.write_text(s)
 p=d/'provar.mjs'
 s=p.read_text().replace('if (arquivo === "teste-no-worker.js") assert(corpo.includes("motor.adiantar();"));','')
 p.write_text(s)
 p=d/'comparar-imagem.mjs'
 s=p.read_text().replace('  const base = await tomar("base");','''  assert.equal(nomes.length,1);
  const [base, segunda, candidata] = await Promise.all(["base","base",nomes[0]].map(id=>tomar(id)));
  finalizarTrio();''').replace('import { conferir, novaCena }','import { conferir, novaCena, finalizarTrio }').replace('registrar(await tomar("base"));','registrar(segunda);',1)
 a=s.index('  while (aberturas < minimo)')
 b=s.index('  for (let j = 0;',a)
 s=s[:a]+'''  const lote=3;
  if(aberturas<minimo) {
    for (const q of await Promise.all(Array.from({length:3},()=>tomar("base")))) registrar(q);
  }
'''+s[b:]
 s=s.replace('const resultados = await Promise.allSettled(ids.map(tomar));','const resultados = [{status:"fulfilled",value:candidata}];')
 s=s.replace('if(lote!==1) await serie(3,300);','await serie(3,300);').replace('if(lote===1 || ausentes().length) await serie(1,300);','')
 p.write_text(s)
 p=d/'captura.mjs'
 s=p.read_text().replace('export function novaCena() { imagens.clear(); }','''let trio=false;
const pendentes=new Map(), originais=new Set();
export function novaCena() { imagens.clear(); pendentes.clear(); originais.clear(); trio=true; }
export function finalizarTrio() { trio=false; assert.equal(pendentes.size,0); }''')
 if grupo=='f':
  # Só envia RGBA ao processo de prova quando os hashes diferem.
  s=s.replace('  await pagina.exposeFunction("receberRGBA"', '''  let indice=0;
  await pagina.exposeFunction("compararPixels", hash=>{
    if (!trio) return !originais.has(hash) && !imagens.has(hash);
    const i=indice++;
    const fila=pendentes.get(i)??[];
    pendentes.set(i,fila);
    const {promise,resolve,reject}=Promise.withResolvers();
    const timer=setTimeout(()=>reject(Error("Trio incompleto no quadro "+i)),90000);
    fila.push({hash,resolve,timer});
    if(fila.length===3){
      const iguais=fila.every(q=>q.hash===hash);
      if(iguais) originais.add(hash);
      for(const q of fila){clearTimeout(q.timer);q.resolve(!iguais)}
      pendentes.delete(i);
    }
    return promise;
  });
  await pagina.exposeFunction("receberRGBA"''').replace('if (!salvas.has(hash)) {','if (await window.compararPixels(hash) && !salvas.has(hash)) {').replace('  assert(imagem, "RGBA ausente " + hash);','  if (!imagem && originais.has(hash)) return;\n  assert(imagem, "RGBA ausente " + hash);')
 p.write_text(s)
# Como na R6c, o Worker só roda no lado otimizado. A base é sempre a v2.97 publicada.
for p in [t/'r5/provar.mjs',t/'f/provar.mjs']:
 s=p.read_text().replace('function usaWorker(id) { return process.env.R6B1_WORKER === "1"; }','function usaWorker(id) { return id !== "base" && process.env.R6B1_WORKER === "1"; }')
 p.write_text(s)
for nome in ['perfil','dirigir']:
 p=t/'r'/(nome+'.sh')
 s=p.read_text().replace('if [[ $worker = 1 ]]; then sha=', 'if [[ $worker = 1 && $id != base ]]; then sha=').replace('R6B3_CONTROLE_WORKER="$worker"','R6B3_CONTROLE_WORKER=0')
 p.write_text(s)
# F111 usava um Worker síncrono no corte. O integrado produz via MessageChannel.
# Esperar uma mensagem futura confirma que o recuo vai mesmo acontecer.
p=t/'r5/provar.mjs'
s=p.read_text().replace('return codigo.replace("function aplicarRetrato(sim, m) {",','''return codigo.replace("} else fila.set(m.passos, m);", "} else { fila.set(m.passos,m); window.f46.previu?.(m.passos); }").replace("function aplicarRetrato(sim, m) {",''')
p.write_text(s)
p=t/'r5/janela.mjs'
s=p.read_text().replace('          motor.adiantar();','''          await new Promise((ok,falhar) => {
            const fim=setTimeout(()=>falhar(Error("Previsão não recebida")),20000);
            window.f46.previu=k=>{ if(k>sim.passos) { clearTimeout(fim); delete window.f46.previu; ok(); } };
            motor.adiantar();
          });''')
p.write_text(s)
(t/'r5/captura.mjs').write_text((t/'f/captura.mjs').read_text())
