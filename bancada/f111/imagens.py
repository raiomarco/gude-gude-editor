from pathlib import Path
import sys
t=Path(sys.argv[1])
for pasta in ['r5','f']:
    p=t/pasta/'provar.mjs'
    s=p.read_text()
    arvores='Object.fromEntries(refs)' if pasta=='r5' else 'alvos'
    a='renderer, limite,' if pasta=='r5' else 'renderer, memory,'
    assert s.count(a)==1
    s=s.replace(a,'arvores: '+arvores+', '+a)
    p.write_text(s)
    p=p.with_name('comparar-imagem.mjs')
    s=p.read_text()
    a=s.index('        if (tomarAbertura && faltam.every')
    b=s.index('      }\n      const rgba =',a)
    # Na F111 só há uma candidata. Para uma variante inédita, manter
    # controles nas duas condições. A composição HTML precisa do foco.
    s=s[:a]+'''        const fim=Math.max(...faltam);
        const soAbrir=!!tomarAbertura && fim===0;
        const serie=async (paginas,quantidade)=>{
          emitir({tipo:"lote",paginas,quantidade,fim,soAbrir,primeira:aberturas+1});
          for(let i=0;i<quantidade;i+=paginas){
            const grupo=await Promise.all(Array.from({length:paginas},()=>
              soAbrir?tomarAbertura():prefixo?prefixo(fim):tomar("base")));
            for(const q of grupo){
              if(soAbrir) await registrarAbertura(q);
              else {
                if(prefixo) assert.equal(q.length,fim+1);
                registrar(q,!!prefixo);
              }
            }
          }
        };
        if(lote!==1) await serie(3,300);
        if(lote===1 || ausentes().length) await serie(1,300);
''' +s[b:]
    s=s.replace('nome, quadros: alvo.length,','nome, estadoSHA256: createHash("sha256").update(JSON.stringify(alvo.map(q=>q.estado))).digest("hex"), quadros: alvo.length,')
    p.write_text(s)
