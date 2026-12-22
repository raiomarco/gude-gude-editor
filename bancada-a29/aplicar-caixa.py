import sys
caminho = sys.argv[1]
s = open(caminho, encoding='utf-8').read()
a = '''  const pontos = pista.blocos.flatMap((b) => b.formas.flat()).concat(pista.paredes.flatMap(([a, b, c, d]) => [[a, b], [c, d]]));
  pista.caixa = pontos.length ? caixaDe(pontos) : { x1: -500, y1: -300, x2: 500, y2: 300 };
'''
b = '''  // (a caixa de tudo sem juntar os pontos numa lista: a de cada bloco já está pronta)
  {
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity, algum = pista.paredes.length > 0;
    for (const r of pista.blocos) {
      if (!algum) algum = r.formas.some((f) => f.length > 0);
      const c = r.caixa;
      x1 = Math.min(x1, c.x1); y1 = Math.min(y1, c.y1); x2 = Math.max(x2, c.x2); y2 = Math.max(y2, c.y2);
    }
    for (const [a, b, c, d] of pista.paredes) { x1 = Math.min(x1, a, c); y1 = Math.min(y1, b, d); x2 = Math.max(x2, a, c); y2 = Math.max(y2, b, d); }
    pista.caixa = algum ? { x1, y1, x2, y2 } : { x1: -500, y1: -300, x2: 500, y2: 300 };
  }
'''
assert s.count(a) == 1
open(caminho, 'w', encoding='utf-8').write(s.replace(a, b))
