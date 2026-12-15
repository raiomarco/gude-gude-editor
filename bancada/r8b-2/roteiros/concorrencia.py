from pathlib import Path
import sys
t=Path(sys.argv[1])
p=t/'f/provar.mjs'
s=p.read_text().replace('    nomes, bloqueadas, rtx: gpu, minimo:', '''    antecipar: normal && (caso.pista === "tudo-caro" || caso.w===1920) && Number(process.env.F84_CUSTO)===9,
    nomes, bloqueadas, rtx: gpu, minimo:''')
p.write_text(s)
