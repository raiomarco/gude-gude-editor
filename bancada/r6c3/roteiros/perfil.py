"""Instrumentação temporária para as séries de tempo e dimensão do atlas."""
from pathlib import Path
import sys

p = Path(sys.argv[1]) / 'oficial/3d'
m, j = p / 'medir.mjs', p / 'pagina.mjs'
s, pagina = m.read_text(), j.read_text()
for f in (m, j):
    f.with_suffix('.original').write_bytes(f.read_bytes())

def troca(s, a, b):
    assert s.count(a) == 1, a
    return s.replace(a, b)

s = troca(s, '      cache.set(url, corpo);', '''
      if (arquivo === "externo.js") {
        const inicio = "desenharSimples(SIM_VAZIO, 0, dpr, agora);";
        const fim = "desenharBandeirasDoTeste(SIM_VAZIO, dpr);";
        assert(corpo.includes(inicio) && corpo.includes(fim));
        corpo = corpo.replace(inicio, "window.marca.inicio = Performance.prototype.now.call(performance); " + inicio)
          .replace(fim, fim + " window.marca.fim = Performance.prototype.now.call(performance);");
      }
      if (arquivo === "desenho.js") {
        const ponto = "function atlasDasBolinhas(";
        assert(corpo.includes(ponto));
        const i = corpo.indexOf("{", corpo.indexOf(ponto)) + 1;
        corpo = corpo.slice(0,i) + "window.marca.chamadasAtlas++;" + corpo.slice(i);
      }
      cache.set(url, corpo);''')
s = troca(s, '    const config = await pagina.evaluate(abrir, {', '''
    const config = await pagina.evaluate(abrir, {''')
s = troca(s, '    if (config.abertura?.png) {', '''
    assert.equal(workers, 0);
    if (config.abertura?.png) {''')
s = troca(s, '  const busca = indice === 0 ?', '''  const busca = grupo === "atlas" ? {limite:1, alvos:[]} : indice === 0 ?''')
s = troca(s, 'assert.equal(t.quadros.length, atingiu ? hist.estados.length : indice);',
          'assert.equal(t.quadros.length, grupo === "atlas" ? 1 : atingiu ? hist.estados.length : indice);')
s = troca(s, 'carga:loadavg()[0], primeiroDesenho:', 'carga:loadavg()[0], tempos:t.config.abertura.tempos, primeiroDesenho:')
pagina = troca(pagina, '  const erro = f69.aoTestar', '''
  const agoraReal = Performance.prototype.now.bind(performance);
  const tempos = window.marca = {chamadasAtlas:0, testar:agoraReal()};
  const erro = f69.aoTestar''')
pagina = troca(pagina, '    await window.f69Quadro(16.75);', '''
    tempos.preQuadro = agoraReal();
    await window.f69Quadro(16.75);
    tempos.atlasNaAbertura = tempos.chamadasAtlas;
    if (!(tempos.fim >= tempos.inicio && tempos.inicio >= tempos.preQuadro)) throw Error("Sem pintura");
    tempos.cam = {...teste.cam};''')
pagina = troca(pagina, '    abertura = { rgba:', '''
    tempos.leitura = agoraReal();
    tempos.load = performance.getEntriesByType("navigation")[0].loadEventEnd;
    tempos.longas = [];
    if (!PerformanceObserver.supportedEntryTypes.includes("longtask")) throw Error("Sem Long Tasks");
    const registrar = entradas => {
      for (const e of entradas) if (e.startTime < tempos.fim) {
        tempos.longas.push([e.startTime, e.duration, Math.min(e.duration, tempos.fim - e.startTime)]);
      }
    };
    const obs = new PerformanceObserver(l => registrar(l.getEntries()));
    obs.observe({type:"longtask", buffered:true});
    await new Promise(ok => setTimeout(ok, 10));
    registrar(obs.takeRecords());
    obs.disconnect();
    abertura = { tempos, rgba:''')
pagina = troca(pagina, '    if (observarLadrilhos && quadros.length === 0) {', '''
    if (!quadros.length) {
      const a = teste.desenho.atlas;
      primeiroDesenho = {chamadas:window.marca.chamadasAtlas, atlas:a && [a.canvas.width,a.canvas.height], s:a?.s};
    }
    if (observarLadrilhos && quadros.length === 0) {''')
m.write_text(s)
j.write_text(pagina)
