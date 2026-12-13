"""Mesmos controles b340a53 por raster, DPR e custo para os dois motores."""
import sys
from pathlib import Path
t = Path(sys.argv[1])
r5 = t / 'bancada295/bancada/rodada-v2.9/pixels-r6b3.mjs'
cortes = t / 'f85/prova/f81/3d/medir-r6b3.mjs'
def adaptar(p, pares):
    s = p.read_text()
    for a, b in pares:
        assert a in s, a
        s = s.replace(a, b)
    p.write_text(s)
adaptar(r5, [
    ('["desenho-cache", "diagnostico-testar", "worker-testar-a4"]', '["sincrono", "worker"]'),
    ('comWorker && (id !== "base" || baseComWorker)', 'id === "worker"'),
    ('worker: comWorker,', 'worker: (r.nome ?? r.id) === "worker",'),
])
adaptar(cortes, [
    ('const worker = usarWorker && id !== "base";', 'const worker = id === "worker";'),
    ('worker: usarWorker, custo:', 'worker: dados.nome === "worker", custo:'),
    ('id, caso, worker: dados.nome === "worker"', 'id, caso, worker: id === "worker"'),
])
