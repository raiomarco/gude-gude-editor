"""F114b: gera controles.py e controles.mjs de um lote com N páginas por grupo.

Uso: python3 -I f114b-preparar.py <t> <saida> <n>
<t> é o diretório de ensaio da F114 (com r/ e visual/). As cópias dos
roteiros ficam em <t>/<saida>/. A saída fica em <t>/visual/e/<saida>/, com
RGBA próprio em <t>/visual/e/<saida>/rgba/.
N=3 repete os trios da F114, N=2 forma pares e N=1 deixa a página isolada.
A barreira por quadro continua, agora com N participantes.
"""
from pathlib import Path
import sys

t = Path(sys.argv[1])
saida = sys.argv[2]
n = int(sys.argv[3])
assert n in (1, 2, 3) and saida.replace('-', '').isalnum()
destino = t/saida
destino.mkdir(exist_ok=False)


def trocar(texto, antigo, novo, vezes=1):
    assert texto.count(antigo) == vezes, (antigo, texto.count(antigo))
    return texto.replace(antigo, novo)


mjs = (t/'r/controles.mjs').read_text()
mjs = ('import {loadavg} from "node:os";\n'
       'import {readFileSync as lerCpu} from "node:fs";\n'
       '// MHz médio das CPUs 8-15, as do Chromium e do Node nos roteiros da F73.\n'
       'const mhz=()=>{const v=lerCpu("/proc/cpuinfo","utf8").split("\\n\\n")'
       '.filter(b=>/^processor\\s*:\\s*(8|9|1[0-5])$/m.test(b))'
       '.map(b=>Number(b.match(/cpu MHz\\s*:\\s*([\\d.]+)/)[1]));'
       'return Math.round(v.reduce((a,b)=>a+b,0)/v.length)};\n') + mjs
mjs = trocar(mjs, 'tomar("base")', 'tomar(process.env.LADO)')
mjs = trocar(mjs, 'tipo:"controle",',
             'tipo:"controle",nome:process.env.LADO,formato:process.env.FORMATO,'
             'load1:loadavg()[0],mhz:mhz(),')
mjs = trocar(mjs, 'assert(total >= 3 && total%3===0);', f'assert(total >= {n} && total%{n}===0);')
mjs = trocar(mjs, 'i+=3)', f'i+={n})')
mjs = trocar(mjs, '{length:3}', f'{{length:{n}}}')
(destino/'controles.mjs').write_text(mjs)

py = (t/'r/controles.py').read_text()
py = trocar(py, "dest=t/'e/controles'", f"dest=t/'e/{saida}'")
# Barreira com N páginas na cópia da captura.
py = trocar(py, ".replace('q.resolve(!iguais)',",
            f".replace('fila.length===3','fila.length==={n}').replace('q.resolve(!iguais)',")
# RGBA do lote em pasta própria: os alvos já gravados pela otimizada ficam fora.
py = trocar(py, ".replace('R6B3_INTERVALO_RTX=0',",
            f".replace('RGBA=\"$t/e/rgba\"','RGBA=\"$t/e/{saida}/rgba\"').replace('R6B3_INTERVALO_RTX=0',")
py = trocar(py, "(t/'r/trios.sh').write_text(perfil_sh)",
            f"assert 'RGBA=\"$t/e/{saida}/rgba\"' in perfil_sh\n(t/'r/trios.sh').write_text(perfil_sh)")
(destino/'controles.py').write_text(py)
print(destino)
