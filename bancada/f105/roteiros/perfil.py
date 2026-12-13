"""Instrumenta apenas o servidor da prova, partindo da F103 completa."""
from pathlib import Path
import sys
t=Path(sys.argv[1])
p=t/'bancada/testar-ciclo/medir-f94.mjs'
s=p.read_text()
s=s[:s.index('async function medir(lado, pista, repeticao)')]
a=s.index('    if (op["so-ciclos"] && arquivo.endsWith("/externo.js"))')
s=s[:a]+(t/'roteiros/injetar.js').read_text()+s[s.index('    if (op.pixels && arquivo.endsWith("/externo.js"))',a):]
s+=(t/'roteiros/perfil.mjs').read_text()
p.with_name('perfil.mjs').write_text(s)
