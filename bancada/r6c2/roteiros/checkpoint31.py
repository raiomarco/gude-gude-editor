"""Isola o quadro 31 do Circuito Espacial sem mudar os comandos da fita."""
from pathlib import Path
import json
import sys

t = Path(sys.argv[1])
assert t.parent == Path('/tmp') and t.name.startswith('gude-r6c2-')
with Path(sys.argv[2]).open() as arquivo:
    casos = (json.loads(l) for l in arquivo if l.startswith('{'))
    d = next(r for r in casos if r['tipo']=='pixels' and r['id']=='cima1' and r['modo']=='3d'
             and r['dpr']==2 and r['worker'] and r['custo']==2)
assert d['falta']==[30] and d['variantes'][0]['quadro']==31
assert d['b']['dados'][30]['rgba'].startswith('4293f1c0') and d['a']['dados'][30]['rgba'].startswith('8c93400a')
(t/'dados/checkpoint31.json').write_text(json.dumps(d))
script = t/'checkpoints/scripts/browser-f94.mjs'
s = script.read_text()
inicio = s.index('  for (const [base, candidata] of')
fim = s.index('} finally {',inicio)
s = s[:inicio] + '''
  const hist = JSON.parse(readFileSync(process.env.CP31_HIST));
  const {def} = catalogo.find(p=>p.id==="cima1");
  const {dpr,custo,modo:visual,worker,fimDaPista} = hist;
  const op = {dpr,custo,modo:visual,worker,fimDaPista};
  const grupo = process.env.CP31_GRUPO;
  const total = Number(process.env.CP31_N);
  const sha = process.env.CP31_SHA;
  const lote = Number(process.env.CP31_LOTE);
  const estado = q => q.map(({rgba,...e})=>e);
  const ref = hist.a.dados.map(q=>q.rgba);
  const alvo = hist.b.dados[30].rgba;
  const ids = grupo === "controle" ? ["c","d"] : grupo === "carga" ? ["c"] : ["d"];
  log({tipo:"plano",grupo,total,lote,ids,sha,op,ref,alvo});
  for (let n=0; n<total; n+=lote) {
    for (const dir of (n/lote % 2 ? [...ids].reverse() : ids)) {
      const ts = await Promise.all(Array.from({length:Math.min(lote,total-n)},()=>tomar(dir,def,op)));
      for (const [i,t] of ts.entries()) {
        assert.deepEqual(estado(t.dados),estado(hist.a.dados));
        const hashes = t.dados.map(q=>q.rgba);
        const difs = hashes.flatMap((h,j)=>h===ref[j]?[]:[j+1]);
        log({tipo:"tomada",grupo,dir,n:n+i+1,hashes,difs,alvo:hashes[30]===alvo,
          estadosConferidos:t.dados.length,cam:t.dados[30].camera});
      }
    }
  }
''' + s[fim:]
# Troca só a implementação da candidata. A ativação do Worker permanece em dir d.
s = s.replace('    let conteudo = readFileSync(referente);', '''    let conteudo = readFileSync(referente);
    if (dir==="d" && nome==="externo.js" && process.env.CP31_EXTERNO) {
      conteudo = readFileSync(process.env.CP31_EXTERNO);
    }''')
script.with_name('checkpoint31.mjs').write_text(s)
(t/'navegador31.sh').write_text((t/'navegador.sh').read_text().replace('browser-f94.mjs','checkpoint31.mjs'))
