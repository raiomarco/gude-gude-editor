from pathlib import Path
import sys
t=Path(sys.argv[1])
p=t/'f'
s=(p/'pagina-f85.mjs').read_text().replace('function provar({ normal,','function provar({ limite, normal,')
a='  for (let i = 0; i < 3; i++) await quadro("porteira", 70);'
assert s.count(a)==2
s=s.replace(a,a+'''
  if (limite===3) return { quadros, cortes, abertura: f69.rgbaAbertura, cameraAbertura: f69.cameraAbertura, camerasPintadas };''',1)
(p/'pagina-controle.mjs').write_text(s)
s=(p/'provar.mjs').read_text().replace('"./pagina-f85.mjs"','"./pagina-controle.mjs"')
s='import { createHash } from "node:crypto";\nimport {novaCena,conferir} from "./captura.mjs";\nlet limite;\n'+s
s=s.replace('normal, corteOcupado: normal && caso.queda','limite, normal, corteOcupado: normal && caso.queda')
a=s.index('async function prova(browser, caso) {')
b=s.index('async function revalidar',a)
trecho=s[s.index('      return [{ hash: r.abertura',a):s.index('\n    },\n  });',a)]
s=s[:a]+'''async function prova(browser, caso) {
  const {nome,fim,total,lote,digest}=JSON.parse(process.env.R8_F73);
  assert(casos.length===1 && caso.nome===nome && !caso.queda && normal && [3,75].includes(fim));
  novaCena();
  const medir=async ()=>{
      const r=await emPagina(browser,"base",caso,provar);
      assert.equal(r.quadros.length,limite??75);
      assert.equal(r.quadros.length,r.camerasPintadas.length);
      assert.equal(r.cortes.length,0);
'''+trecho+'''
  };
  const estados=q=>createHash("sha256").update(JSON.stringify(q.map(x=>x.estado))).digest("hex");
  const original=await medir();
  assert.equal(estados(original),digest);
  const esperado=estados(original.slice(0,fim+1));
  const registrar=dados=>emitir({caso,worker:usaWorker("base"),custo:Number(process.env.F84_CUSTO),...dados});
  registrar({tipo:"ancora",digest,esperado,hashes:original.map(x=>x.hash),lote,total});
  limite=fim;
  for (let i=0;i<total;i+=lote) {
    const grupo=await Promise.all(Array.from({length:Math.min(total-i,lote)},medir));
    for(const [j,q] of grupo.entries()){
      for(const [k,x] of q.entries()) if(x.hash!==original[k].hash) {
        conferir(x.hash,true);conferir(original[k].hash,true);
      }
      assert.equal(estados(q),esperado);
      registrar({tipo:"controle",tomada:i+j+1,parcial:fim<75,estadoSHA256:esperado,hashes:q.map(x=>x.hash)});
    }
  }
  return true;
}

'''+s[b:]
(p/'controle.mjs').write_text(s)
