from pathlib import Path
import subprocess,sys
t,a=map(Path,sys.argv[1:])
s=subprocess.check_output(['git','show','89ab3c63:bancada/a23/entrada.mjs'],text=True)
s=s[:s.index('const saida = [];')].replace('"/usr/bin/chromium"','process.env.F73_LAUNCHER').replace('const f = path.join(repo, u);','''if (u==="/limite.js") return res.setHeader("Content-Type","text/javascript").end(readFileSync("/tmp/gude-f120-cand/desenho.js"));
  const f = path.join(repo, u);''')
(t/'camada.mjs').write_text(s+(a/'camada.js').read_text())
