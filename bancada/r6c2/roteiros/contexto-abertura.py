"""Reproduz o contexto adjacente da Maratona em 1920 × 1080 durante a abertura."""
from pathlib import Path
import sys
t=Path(sys.argv[1])
assert t.parent==Path('/tmp') and t.name.startswith('gude-r6c2-')
p=t/'oficial/3d/medir.mjs'
s=p.read_text()
a=s.index('  for (let n=0; n<total; n+=lote)')
b=s.index('\n}',a)
s=s[:a]+'''  assert.equal(indice,0);
  const vizinho = {...caso,queda:false,nome:"cima4-normal-2"};
  const consumir = async () => {
    let i=0;
    do {
      const controle = await emPagina(browser,"v27",vizinho,provar);
      assert.equal(controle.quadros.length,75);
      emitir({tipo:"vizinho", ordem:++i, caso:vizinho, abertura:controle.abertura,
        hashes:controle.quadros.map(q=>q.rgba)});
    } while (!fim);
  };
  let fim=false;
  const abrirLotes = async () => {
    try {
''' + s[a:b] + '''
    } finally { fim=true; }
  };
  await Promise.all([consumir(),abrirLotes()]);''' + s[b:]
p.with_name('contexto.mjs').write_text(s)
(t/'contexto.sh').write_text((t/'navegador.sh').read_text().replace('3d/medir.mjs','3d/contexto.mjs'))
