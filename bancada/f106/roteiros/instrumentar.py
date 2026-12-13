"""Sonda F105 do núcleo da thread principal. O tracing termina antes do ciclo 1."""
import subprocess,sys
from pathlib import Path
t=Path(sys.argv[1])
perfil=subprocess.check_output(['git','show','b8b9f03:bancada/f105/roteiros/perfil.mjs'],text=True)
p=t/'bancada/testar-ciclo/medir-f94.mjs'
s=p.read_text()
def trocar(a,b):
    global s
    assert s.count(a)==1, a
    s=s.replace(a,b)
tracing=perfil[perfil.index('const iniciar ='):perfil.index('const ler =')]
captura=perfil[perfil.index('    const encerrar='):perfil.index('    const {processInfo}')]
trocar('async function medir(',tracing+'async function medir(')
trocar('    registrar({ etapa: "ambiente",',captura+'''    assert(processInfo.some(p=>p.id===pid && p.type==="renderer"));
    registrar({ etapa: "ambiente", pid,tid,''')
trocar('    for (let i = 1; i <= n; i++) {','''    for (let i = 1; i <= n; i++) {
      if (existsSync(process.env.DESCARTAR)) throw Error("Rodada descartada por carga");''')
trocar('ateQuadro: sonda.instante - inicio, custoQuadro:', 'inicioMs: performance.timeOrigin + inicio, ateQuadro: sonda.instante - inicio, custoQuadro:')
trocar('const { ateQuadro, custoQuadro, ...partes }', 'const { inicioMs, ateQuadro, custoQuadro, ...partes }')
s=s.replace('lado ? 1 : 2','lado === 1 ? 1 : 2').replace('lado ? 0 : 1','lado === 1 ? 0 : 1')
p.with_name('controle.mjs').write_text('import {existsSync} from "node:fs";\n'+s)
