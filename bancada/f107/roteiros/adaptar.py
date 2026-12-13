from pathlib import Path
import sys
t=Path(sys.argv[1])
r=t/'roteiros'
p=t/'bancada295/bancada/rodada-v2.9/pixels-r6b3.mjs'
q=t/'f85/prova/f81/3d/medir-r6b3.mjs'
# Aproveita somente a introdução do fluxo F90 na fita F106.
fonte=(t/'refs/bancada/f106/roteiros/adaptar.py').read_text()
exec(fonte[fonte.index("s = 'import { provarCiclo"):fonte.index("s = (f100/'a17.mjs'")])
for arq in (p,q):
    s=arq.read_text()
    def troca(a,b):
        global s
        assert a in s,a
        s=s.replace(a,b)
    if arq==p:
        troca('["desenho-cache", "diagnostico-testar", "worker-testar-a4"]','["desenho-cache", "desenho-worker", "worker-sync", "worker-testar-a4"]')
        troca('nomes: ["desenho-cache"]','nomes: ["desenho-cache","desenho-worker"]')
        troca('nomes: ["worker-testar-a4"]','nomes: ["worker-sync","worker-testar-a4"]')
        troca('comWorker && (id !== "base" || baseComWorker)', 'comWorker && usaWorker(id)')
        troca('worker: comWorker,', 'worker: usaWorker(r.nome ?? r.id),')
    else:
        troca('usarWorker && id !== "base"', 'usarWorker && usaWorker(id)')
        troca('worker: usarWorker, custo:', 'worker: usaWorker(dados.nome), custo:')
        troca('id, caso, worker: usaWorker(dados.nome)', 'id, caso, worker: usaWorker(id)')
        troca('|| nome === "worker-testar-a4"', '|| nome === "worker-testar-a4" || nome === "worker-sync"')
    arq.write_text('function usaWorker(id) { return id === "desenho-worker" || id === "worker-testar-a4"; }\n'+s)
j=p.with_name('janela.mjs')
s=j.read_text()
a='    return provas;'
assert s.count(a)==1
s=s.replace(a, (r/'miniatura.js').read_text()+'\n'+a)
j.write_text(s)
s=p.read_text()
a='cena: "miniaturas", gesto: "prova"'
assert a in s
p.write_text(s.replace(a,a+', custo: Number(process.env.F84_CUSTO)'))
