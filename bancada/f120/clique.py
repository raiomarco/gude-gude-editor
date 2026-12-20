from pathlib import Path
import subprocess,sys
t,a=map(Path,sys.argv[1:])
s=subprocess.check_output(['git','show','89ab3c63:bancada/a23/entrada.mjs'],text=True)
s=s[:s.index('const saida = [];')].replace('"/usr/bin/chromium"','process.env.F73_LAUNCHER')
s=s.replace('  res.setHeader("Content-Type", MIME', '''  if(u==="/editor.js")return res.setHeader("Content-Type","text/javascript").end(readFileSync(f,"utf8")+"\\nwindow.abrir120=abrirDefinicao;");
  if(u==="/externo.js")return res.setHeader("Content-Type","text/javascript").end(readFileSync(f,"utf8")
    .replace("function aoTestar(def, aoVoltar) {","$& window.marca120('entrada');")
    .replace("teste.def = def;","window.marca120('montada'); $&")
    .replace("const sim = criarSimulacao","window.marca120('iniciaSim'); $&")
    .replace("teste.sim = sim;","window.marca120('fimSim'); $&")
    .replace("if (!teste.desenho) teste.desenho = criarDesenho","window.marca120('inicia3d'); $&")
    .replace("desenharQuadro(teste.desenho,","window.marca120('preparado'); $&")
    .replace('desenharBandeirasDoTeste(sim, dpr);',"$& window.fim120(teste,ctx);"));
  res.setHeader("Content-Type", MIME''')
(t/'clique.mjs').write_text(s+(a/'clique.js').read_text())
