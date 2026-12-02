# F18 (02/12): põe marcas de tempo numa cópia de desenho.js da F10 (0b22fd2).
from pathlib import Path
import sys
p = Path(sys.argv[1])
s = p.read_text()
s += '''
function medidaF18(nome, inicio) {
  const quadro = globalThis.f18Quadro;
  if (!quadro) return;
  const acum = quadro[nome] ||= [0, 0];
  acum[0]++;
  acum[1] += performance.now() - inicio;
}
'''
for nome, abre, fecha in [
    ('recorte', '  const rec = recorteDaTela(d, vis);', '  const rec = recorteDaTela(d, vis);'),
    ('turbo', '  if (pista.turbos && pista.turbos.length) desenharTurbos(ctx, pista.turbos, agora, vis, d);', '  if (pista.turbos && pista.turbos.length) desenharTurbos(ctx, pista.turbos, agora, vis, d);'),
    ('pouso', '  for (const c of pista.canhoes || []) { const L = c.velocidade * 30 * c.duracao; desenharPouso', '  if (antesDasBolinhas)'),
    ('atualizar', '  if (mapa?.apagados) atualizarDesenhoDoMapa(d, sim, porBloco);', '  if (mapa?.apagados) atualizarDesenhoDoMapa(d, sim, porBloco);'),
    ('bloco', '  const local = {};', '  return { sombra, plataforma'),
    ('ladrilho', '  const S = 2 ** k, W = LADRILHO / S;', '  m.set(chave, t);'),
    ('selecao', '  const pisos = janela ? d.pisos.filter', '  // A lateral da plataforma (a espessura, em degradê'),
    ('padrao', '  if (!pula.has("textura")) {', '  // As sombras no piso'),
    ('filtroPlataforma', '  g.filter = `blur(${((8 ', '  g.restore();\n}\nfunction pintarSombrasDoPiso'),
    ('filtroPiso', 'function pintarSombrasDoPiso(g, s, d, pisos, paredes, obstaculos, postes) {\n  const', '  g.restore();\n}\nfunction prepararSombras'),
    ('rampa', '  if (!pula.has("rampa")) desenharRampa', '  // FUNIL 3D: a bacia afundando'),
]:
    i = s.index(abre)
    if nome == 'filtroPiso': i = s.index('\n', i) + 1
    j = s.index(fecha, i + (0 if abre == fecha else 1))
    if abre == fecha: j += len(fecha) + 1
    s = s[:j] + f'  medidaF18("{nome}", f18_{nome});\n' + s[j:]
    s = s[:i] + f'  const f18_{nome} = performance.now();\n' + s[i:]
s = s.replace('for (const t of blocosNaTela) ctx.drawImage(t.sombra, t.x, t.y, t.w, t.h);', '''for (const t of blocosNaTela) {
      const inicio = performance.now();
      ctx.drawImage(t.sombra, t.x, t.y, t.w, t.h);
      medidaF18("drawImageTela", inicio);
    }''')
s = s.replace('for (const t of blocosNaTela) ctx.drawImage(t.plataforma, t.x, t.y, t.w, t.h);', '''for (const t of blocosNaTela) {
      const inicio = performance.now();
      ctx.drawImage(t.plataforma, t.x, t.y, t.w, t.h);
      medidaF18("drawImageTela", inicio);
    }''')
s = s.replace('  ctx.drawImage(t.canvas, BORDA - e,', '  const inicio = performance.now();\n  ctx.drawImage(t.canvas, BORDA - e,').replace('t.W + 2 * u);\n}', 't.W + 2 * u);\n  medidaF18("drawImageTela", inicio);\n}')
p.write_text(s)
