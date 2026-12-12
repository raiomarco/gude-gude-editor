"""Insere as cargas somente na resposta HTTP de externo.js da base."""
from pathlib import Path
import sys

p = Path(sys.argv[1]) / 'oficial/3d'

def troca(s, a, b):
    assert s.count(a) == 1, a
    return s.replace(a, b)

m, j = p/'medir.mjs', p/'pagina.mjs'
s, pagina = (f.with_suffix('.original').read_text() for f in (m,j))
s = troca(s, '      cache.set(url, corpo);', '''
      if (id === "v27" && arquivo === "externo.js") {
        const grupo = process.env.DIAG_GRUPO;
        const { delta, atlas } = JSON.parse(readFileSync(process.env.R6C3_PARAMETROS, "utf8"));
        const duracao = delta * ({meia:0.5, dobro:2}[grupo] ?? 1);
        assert(Number.isFinite(duracao) && duracao > 0);
        assert(atlas.length === 2 && atlas.every(x => Number.isInteger(x) && x > 0));
        // Executar antes de aoTestar evita que Rapier termine durante o timeout.
        function trabalho(grupo, ms, [w,h]) {
          const real = Performance.prototype.now.bind(performance);
          const inicio = real();
          const medir = () => window.cargaMedida = {grupo, ms, decorrido:real()-inicio};
          if (grupo === "timeout") {
            return new Promise(ok => setTimeout(() => { medir(); ok(); }, ms));
          }
          if (grupo === "canvas") {
            const c = document.createElement("canvas");
            c.width = w;
            c.height = h;
            const ctx = c.getContext("2d");
            ctx.fillStyle = "red";
            ctx.fillRect(0,0,w,h);
            if (ctx.getImageData(0,0,1,1).data[0] !== 255) throw Error("Canvas sem pintura");
            c.width = c.height = 0;
          } else {
            while (real()-inicio < ms) {}
          }
          medir();
        }
        const parametros = JSON.stringify([grupo,duracao,atlas]);
        corpo += "\\nwindow.cargaAntesDoTeste = () => (" + trabalho.toString() + ")(..." + parametros + ");";
      }
      cache.set(url, corpo);''')
s = troca(s, '    if (config.abertura?.png) {', '''
    assert.equal(workers, 0);
    if (config.abertura?.png) {''')
s = troca(s, '        emitir({tipo:"busca",', '''
        assert.equal(t.config.abertura.trabalho.grupo, grupo);
        emitir({tipo:"busca", trabalho:t.config.abertura.trabalho,''')
pagina = troca(pagina, '  const erro = f69.aoTestar', '''
  if (!somenteAbertura) {
    const espera = window.cargaAntesDoTeste();
    if (espera) await espera;
  }
  const erro = f69.aoTestar''')
pagina = troca(pagina, '    abertura = { rgba:', '    abertura = { trabalho:window.cargaMedida, rgba:')
m.write_text(s)
j.write_text(pagina)
