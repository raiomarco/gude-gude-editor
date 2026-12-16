from pathlib import Path
import sys
d=Path(sys.argv[1])
p=d/'editor/editor.mjs'
s=p.read_text().replace('const endereco = `${origem}/${lado}/index.html`;','const endereco = `${origem}/${lado}/index.html${process.env.F93_WORKER === "1" && lado==="d" ? "?worker=1" : ""}`;')
s=s.replace('for (const tomada of ordem) dados[tomada] = await registrar(tomada, tomada === "b" ? candidata : base);','await Promise.all(ordem.map(async tomada=>{ dados[tomada] = await registrar(tomada,tomada==="b"?candidata:base); }));')
s=s.replace('for (let extra = 1; (falta.length || (extra > 1 && extra <= 30)) && extra <= 300; extra++) {\n            const resultado = await registrar("extra", base, extra);','''const total = falta.length ? 300 : conjuntos.some(([a,b])=>a!==b) ? 3 : 0;
          for(let i=1;i<=total;i+=3) for (const resultado of await Promise.all([i,i+1,i+2].map(extra=>registrar("extra",base,extra)))) {''')
p.write_text(s)
p=d/'checkpoints/scripts/browser-f94.mjs'
s=p.read_text().replace('const a = await tomar(base,def,opcao);\n            const aa = await tomar(base,def,opcao);\n            const b = await tomar(candidata,def,opcao);','const [a,aa,b] = await Promise.all([base,base,candidata].map(lado=>tomar(lado,def,opcao)));')
s=s.replace('for (let extra = 1; (falta.length || (extra > 1 && extra <= 30)) && extra <= 300; extra++) {\n              const controle = await tomar(base,def,opcao);','''const total = falta.length ? 300 : conjuntos.some(([a,b])=>a!==b) ? 3 : 0;
            let extra=0;
            for(let i=1;i<=total;i+=3) for (const controle of await Promise.all([1,2,3].map(()=>tomar(base,def,opcao)))) {
              extra++;''')
p.write_text(s)
