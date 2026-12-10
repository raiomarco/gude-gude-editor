from pathlib import Path
import sys

alvo = Path(sys.argv[1])
fonte = alvo.read_text()
inicio = fonte.index('  // A abertura é no Simples')
fim = fonte.index('\n}', inicio)
fonte = fonte[:inicio] + '''  assert.deepEqual(aa.flatMap(r => r.estados), [], "Física ou câmera divergiu no A/A");
  assert.deepEqual(cand.estados, [], "Física ou câmera divergiu na candidata");
  const conjuntos = [aberturas, ...esperado.quadros.map((q, i) => [q.rgba, aaDaBase.quadros[i].rgba])];
  const candidataRGBA = [alvo.abertura, ...alvo.quadros.map(q => q.rgba)];
  let falta = candidataRGBA.flatMap((hash, i) => conjuntos[i].includes(hash) ? [] : [i]);
  for (let extra = 0; (falta.length || (extra > 0 && extra < 30)) && extra < 300; ) {
    const lote = await Promise.all(Array.from({length: 3}, () => emPagina(browser, "v27", caso, provar)));
    for (const tomada of lote) {
      assert.deepEqual(comparar(tomada).estados, [], "Física ou câmera divergiu na tomada extra da base");
      const hashes = [tomada.abertura, ...tomada.quadros.map(q => q.rgba)];
      hashes.forEach((hash, i) => conjuntos[i].push(hash));
      emitir({ tipo: "base-extra", caso, extra: ++extra, hashes });
    }
    falta = candidataRGBA.flatMap((hash, i) => conjuntos[i].includes(hash) ? [] : [i]);
  }
  const variantes = conjuntos.flatMap((hashes, i) => {
    const frequencias = Object.fromEntries([...new Set(hashes)].map(hash => [hash, hashes.filter(h => h === hash).length]));
    return Object.keys(frequencias).length > 1 || falta.includes(i)
      ? [{ quadro: i, candidata: candidataRGBA[i], frequencias }]
      : [];
  });
  emitir({ tipo: "conjunto-base", caso, quadros: esperado.quadros.length, variantes, falta });
  return falta.length === 0;
''' + fonte[fim:]
alvo.write_text(fonte)
