import sys
p = sys.argv[1] + "/fisica.js"
s = open(p).read()
# 1) montarGrade de laço único (mesmo Map: mesmas chaves, ordem e listas)
a = s.index("function montarGrade(")
b = s.index("// (o editor: as setas do")
novo_grade = '''function montarGrade(zonas, folga = 0, CELULA = CELULA_PADRAO) {
  const grade = new Map();
  for (let indice = 0; indice < zonas.length; indice++) {
    const poligono = zonas[indice].poligono;
    let x1 = Infinity, x2 = -Infinity, y1 = Infinity, y2 = -Infinity;
    // (sem os vetores xs/ys e sem o spread: o mesmo mínimo e máximo, um laço só)
    for (let n = 0; n < poligono.length; n++) { const q = poligono[n]; x1 = Math.min(x1, q[0]); x2 = Math.max(x2, q[0]); y1 = Math.min(y1, q[1]); y2 = Math.max(y2, q[1]); }
    const i0 = Math.floor((x1 - folga) / CELULA), i1 = Math.floor((x2 + folga) / CELULA);
    const j0 = Math.floor((y1 - folga) / CELULA), j1 = Math.floor((y2 + folga) / CELULA);
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const k = i * 65536 + j, lista = grade.get(k);
        if (lista) lista.push(indice); else grade.set(k, [indice]);
      }
    }
  }
  return grade;
}
'''
s = s[:a] + novo_grade + s[b:]
# 2) intervalo em x por (linha, polígono)
s = s.replace('''  const cortes = [], segmentos = [];
  for (let k = 0, j = p.length - 1; k < p.length; j = k++) {
    const a = p[j], b = p[k], ay = a[1], by = b[1];
    if ((by > y) !== (ay > y)) cortes.push(((a[0] - b[0]) * (y - by)) / (ay - by) + b[0]);''',
'''  const cortes = [], segmentos = [];
  let lo = Infinity, hi = -Infinity;
  for (let k = 0, j = p.length - 1; k < p.length; j = k++) {
    const a = p[j], b = p[k], ay = a[1], by = b[1];
    if ((by > y) !== (ay > y)) { const cx = ((a[0] - b[0]) * (y - by)) / (ay - by) + b[0]; cortes.push(cx); if (cx < lo) lo = cx; if (cx > hi) hi = cx; }''')
s = s.replace('''    const dx = b[0] - a[0];
    segmentos.push(a[0], dx, dy, ry, dx * dx + dy * dy || 1);
  }
  return { cortes, segmentos, x: NaN, classe: 0 };''',
'''    const dx = b[0] - a[0];
    segmentos.push(a[0], dx, dy, ry, dx * dx + dy * dy || 1);
    const e = a[0] + Math.min(0, dx) - LIMITE_DO_CONTORNO - 1e-6, f = a[0] + Math.max(0, dx) + LIMITE_DO_CONTORNO + 1e-6;
    if (e < lo) lo = e; if (f > hi) hi = f;
    if (!(Number.isFinite(e) && Number.isFinite(f))) { lo = -Infinity; hi = Infinity; }
  }
  // (fora de [lo, hi] a classe é 0: sem segmento perto e sem corte à direita — vale o mesmo para qualquer x)
  for (const q of cortes) if (!Number.isFinite(q)) { lo = -Infinity; hi = Infinity; }
  return { cortes, segmentos, x: NaN, classe: 0, lo, hi };''')
s = s.replace('''function classeNoContorno(x, c) {
  if (c.x !== x) {''', '''function classeNoContorno(x, c) {
  if (x < c.lo || x > c.hi) return 0;
  if (c.x !== x) {''')
open(p, "w").write(s)
