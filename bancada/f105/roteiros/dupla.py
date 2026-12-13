"""Compartilha só a série de controles da matriz. As quatro candidatas
são tomadas separadamente em contextos novos, no mesmo navegador da base.
Aplique às duas pastas preparadas antes de iniciar a matriz de imagem.
"""
import sys
from pathlib import Path
t,u=map(Path,sys.argv[1:])
if sys.argv[1] != '--verificar':
    for arq in ['bancada295/bancada/rodada-v2.9/pixels-r6b3.mjs','f85/prova/f81/3d/medir-r6b3.mjs']:
        p=t/arq
        s=p.read_text()
        assert s.count('if (ref.startsWith("6ff4580"))')==1
        s=s.replace('if (ref.startsWith("6ff4580")) {','''if (ref.endsWith("-memoria")) {
    assert(ref.startsWith("6ff4580"));
    if (nome === "externo.js") return readFileSync(process.env.F105_DIR + "/externo-fixture-memoria.js");
    if (nome === "editor.js") return gitLer("a630813", nome);
    return gitLer(ref.slice(0,-8), nome);
  }
  if (ref.startsWith("6ff4580")) {''')
        s=s.replace('const fisica = ["sincrono", "worker"];','const fisica = ["sincrono", "worker", "memoria-sincrono", "memoria-worker"];')
        s=s.replace('id === "worker"', 'id.endsWith("worker")').replace('dados.nome === "worker"','dados.nome?.endsWith("worker") === true')
        s=s.replace('(r.nome ?? r.id) === "worker"', '(r.nome ?? r.id ?? "").endsWith("worker")')
        p.write_text(s)
    (t/'externo-fixture-memoria.js').write_bytes((u/'externo-fixture-6ff4580.js').read_bytes())
    p=t/'roteiros/navegador.sh'
    s=p.read_text().replace('R6B1_ALVOS=sincrono,worker','R6B1_ALVOS=sincrono,worker,memoria-sincrono,memoria-worker')
    s=s.replace("""'[["sincrono",$a],["worker",$b]]'""","""--arg m "$(git rev-parse a630813)" '[["sincrono",$a],["worker",$b],["memoria-sincrono",$m],["memoria-worker",($b+"-memoria")]]'""")
    assert 'memoria-worker",($b+' in s
    p.write_text(s)
# A verificação da memória usa os mesmos logs brutos da matriz. Seleciona
# os próprios nomes e o próprio SHA, preservando os controles em comum.
p=u/'roteiros/verificar.mjs'
s=p.read_text().replace('const [pasta, parcial]', 'const [pasta, parcial, matriz]')
s=s.replace('const ler = nome => readFileSync(join(pasta, nome)', '''const daMatriz = n=>/^(fluxo|r5|seis-cortes)-/.test(n);
const ler = nome => readFileSync(join(matriz && daMatriz(nome) ? matriz : pasta, nome)''')
s=s.replace('const pendentes = [];','''if (matriz) {
  for(const l of readFileSync(join(matriz,"etapas.tsv"),"utf8").trim().split("\\n")) {
    const [,nome,rc]=l.split("\\t");
    if (daMatriz(nome)) etapas.set(nome,rc);
  }
}
const pendentes = [];''')
s=s.replace('".err")[1])[0][1]', '".err")[1])[2][1]').replace('["sincrono","worker"]','["memoria-sincrono","memoria-worker"]').replace('nome==="worker"', 'nome==="memoria-worker"')
p.write_text(s)
