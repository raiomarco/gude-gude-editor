from pathlib import Path
import sys
t=Path(sys.argv[1])
f=t/'visual/f'
def trocar(de,para):
 global s
 assert s.count(de)==1,de
 s=s.replace(de,para)
def trecho(de,ate,novo):
 global s
 i=s.index(de)
 s=s[:i]+novo+s[s.index(ate,i):]
s=(t/'comparar-imagem.mjs').read_text()
trecho('// Dois trios','// Controles','// Duas bases e um porte sincronizados pela barreira da R8c.\n')
trecho('  assert.equal(nomes.length,4);','  const vistos', '''  assert.deepEqual(nomes,["cores"]);
  const [base,segunda,c] = await lote(["base","base","cores"]);
  const inicial = base.map(q => q.hash);
  const alvos=[c];
''')
trocar('    novaCena(ids.length, inicial);','''    while (Number((await import("node:fs")).readFileSync("/proc/loadavg","utf8").split(" ")[0])>60)
      await new Promise(ok=>setTimeout(ok,20000));
    novaCena(ids.length, inicial);''')
(f/'comparar-imagem.mjs').write_text(s)
s=(f/'captura.mjs').read_text()
if 'let trio=false;' in s:
 trocar('let trio=false;', 'let trio=false, tamanho, referencia;')
 trocar('function novaCena() {','function novaCena(n, inicial) { tamanho=n; referencia=inicial;')
 trocar('fila.length===3','fila.length===tamanho')
 trocar('q.resolve(!iguais)','q.resolve(!iguais || (referencia && hash!==referencia[i]))')
 trocar('90000','180000')
 (f/'captura.mjs').write_text(s)
for nome in ['provar.mjs','pagina-f85.mjs']:
 p=f/nome
 original=t/(nome+'.orig')
 if not original.exists(): original.write_bytes(p.read_bytes())
 s=original.read_text()
 if nome=='provar.mjs':
  trecho('const pistasDaProva =','for (const [w, h]', '''const pistasDaProva = ["canhoes-198","tudo-caro","cima4"];
''')
  trocar('ler("bancada-2.9",','ler("240b7872692e1763e013175a884533d21310967e",')
  trocar('        if (usarWorker && ["teste-no-worker.js"', '''        if (arquivo==="fisica.js") {
          const ponto="sim.largou = true;";
          assert(corpo.toString().includes(ponto));
          corpo=corpo.toString().replace(ponto,`$&
            const [vx117,vy117]=sim.pista.canhoes[0].dir;
            sim.bolinhas[0].corpo.setLinvel({x:8*vx117,y:8*vy117},true);`);
        }
        if (arquivo==="desenho.js") {
          const ponto="if (!(disparo < 8)) return;";
          assert(corpo.toString().includes(ponto));
          corpo=corpo.toString().replace(ponto,`$&
            if (window.f69?.alvo117===c) window.f69.clarao117=disparo;`);
        }
        if (usarWorker && ["teste-no-worker.js"''')
  trocar(' : 93);',' : 103);')
  trocar('cortes: r.cortes, cameras:', '''canhoes:r.canhoes, alvo:r.alvo, claroes:r.quadros.map(q=>q.clarao),
        abertura:r.cameraAbertura, cortes: r.cortes, cameras:''')
  trocar('      return [{ hash: r.abertura,', '''      if (!porteira) {
        assert.equal(r.canhoes,{"canhoes-198":198,"tudo-caro":18,cima4:7}[caso.pista]);
        assert(r.quadros.slice(3,13).some(q=>q.clarao!=null),"Sem clarão no canhão enquadrado");
      }
      return [{ hash: r.abertura,''')
 else:
  trocar('const quantas = pista === "portal-bumper-v295" ? 200 : 1000;','const quantas = pista === "canhoes-198" ? 200 : 1000;')
  trocar('"/apoio/pistas-estresse/tudo-caro.json"','"/apoio/pistas-estresse/"+pista+".json"')
  trocar('p => Q.lugaresEspalhados(F, p, quantas);','''p => {
    const lugares=Q.lugaresEspalhados(F,p,quantas);
    const {de,dir}=p.canhoes[0];
    lugares[0]=de.map((x,i)=>x-dir[i]*2);
    return lugares;
  };''')
  trocar('    retrato = null;', '    retrato = null; f69.clarao117=null;')
  trocar('quadros.push({ fase, tremendo:', 'quadros.push({ fase, clarao:f69.clarao117, tremendo:')
  trocar('  const centros = new Map();','''  const cameraInicial={...teste.cam};
  const alvo=f69.alvo117=teste.pista.canhoes[0];
  for(const zoom of [.49,.76,1.15,1.6,1.15,.76,.49,.25,.13,.04]){
    Object.assign(teste.cam,{x:alvo.de[0]+2.4375,y:alvo.de[1]-1.0625,zoom});
    await quadro("disparo e zoom",16.6667);
  }
  Object.assign(teste.cam,cameraInicial);
  const centros = new Map();''')
  trocar('cameraAbertura: f69.cameraAbertura, captura, canhao,','cameraAbertura: f69.cameraAbertura, canhoes:teste.pista.canhoes.length,alvo:alvo.de,captura,canhao,')
 p.write_text(s)
if "--primeira" in sys.argv: sys.exit(0)
# Nos controles extras, encerrar no fim do zoom caso todas as ausências
# estejam antes do primeiro corte. A matriz e o A/A permanecem integrais.
p=f/'comparar-imagem.mjs'
s=p.read_text()
trocar('    emitir({tipo:"lote", porteira, estadoPrefixo:digest(base.slice(0,4)),', '''    const zoom = !porteira && alvos.flatMap(faltam).every(i=>i<=13);
    emitir({tipo:"lote", porteira, zoom, estadoPrefixo:digest(base.slice(0,zoom?14:4)),''')
trocar('await trio(porteira);','await trio(zoom?"zoom":porteira);')
p.write_text(s)
p=f/'provar.mjs'
s=p.read_text()
trocar('porteira ? 3 : normal ?', 'porteira==="zoom" ? 13 : porteira ? 3 : normal ?')
trocar('cortes: i<3 ? [] : r.cortes', 'cortes: i<13 ? [] : r.cortes')
p.write_text(s)
p=f/'pagina-f85.mjs'
s=p.read_text().replace('if (porteira) return','if (porteira===true) return')
trocar('  Object.assign(teste.cam,cameraInicial);','''  if(porteira==="zoom")return {quadros,cortes,abertura:f69.rgbaAbertura,cameraAbertura:f69.cameraAbertura,camerasPintadas};
  Object.assign(teste.cam,cameraInicial);''')
p.write_text(s)
