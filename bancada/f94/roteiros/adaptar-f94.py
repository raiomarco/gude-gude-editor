from pathlib import Path

pasta = Path(__file__).resolve().parent
ciclo = pasta / "bancada/rodada-v2.9/pixels-f90.mjs"
r5 = pasta / "oficial/bancada/rodada-v2.9/pixels.mjs"
medir = pasta / "oficial/3d/medir.mjs"
pagina = pasta / "oficial/3d/pagina.mjs"
instrumentar = pasta / "oficial/3d/instrumentar.mjs"

def trocar(fonte, antes, depois):
    assert fonte.count(antes) == 1, antes
    return fonte.replace(antes, depois)

# F90 usa a fita do ciclo com o mesmo renderer e as mesmas câmeras do A/A.
fonte = ciclo.read_text()
inicio = fonte.index("      const elegivel")
fim = fonte.index("      for (const nome", inicio)
fonte = fonte[:inicio] + fonte[fim:]
inicio = fonte.index("            const rgba =")
fim = fonte.index("          } catch", inicio)
fonte = fonte[:inicio] + """            assert.deepEqual(b.map(estado), a.map(estado), "A/B divergiu no estado");
            const procurar = () => b.flatMap((q, i) => controles.some(r => imagem(r[i]) === imagem(q)) ? [] : [i]);
            let falta = procurar();
            for (let extra = 1; (falta.length || (extra > 1 && extra <= 30)) && extra <= 300; extra++) {
              const tomada = await tomar("base", caso);
              assert.deepEqual(tomada.cameras, a1.cameras, "Câmera divergiu na tomada extra");
              assert.deepEqual(tomada.quadros.map(estado), a.map(estado), "Estado divergiu na tomada extra");
              controles.push(tomada.quadros);
              anotar({tipo:"controle-extra", caso:campo, extra, hashes:tomada.quadros.map(imagem), camera:tomada.cameras});
              falta = procurar();
            }
            const variantes = b.flatMap((q, i) => {
              const frequencias = {};
              for (const r of controles) { const h = imagem(r[i]); frequencias[h] = (frequencias[h] ?? 0) + 1; }
              return Object.keys(frequencias).length > 1 || falta.includes(i) ? [{quadro:i, candidata:imagem(q), frequencias}] : [];
            });
            anotar({ tipo: "prova", caso: campo, nome, sha: versoes.get(nome), worker, quadros: b.length,
              instaveis, falta, variantes, cameras: a1.cameras, camerasAA: a2.cameras, camerasB: amostra.cameras,
              controles: controles.slice(0, 2).map(r => r.map(imagem)), quadrosB: b.map(imagem) });
            assert.deepEqual(falta, [], "RGBA fora do conjunto da base");
""" + fonte[fim:]
fonte = trocar(fonte, '            anotar({ tipo: "erro", caso: campo, nome, worker, erro: e.stack });',
                                   '            throw e;')
fonte = trocar(fonte, '      anotar({ tipo: "erro", caso: campo, nomes: candidatas, erro: e.stack });',
                      '      anotar({ tipo: "erro", caso: campo, nomes: candidatas, erro: e.stack });\n      throw e;')
ciclo.write_text(fonte)

# F73 mantém os quarenta casos registrados em c31d9cb e captura a câmera
# passada na chamada para cada quadro da comparação atual.
fonte = instrumentar.read_text()
fonte = trocar(fonte, '    texto = texto.replace(/(\\s+)(desenharQuadro\\(teste\\.desenho, ctx, )/g,\n'
    '      "$1teste.desenho.queda = window.f69.queda?.(sim) ?? null;$1$2");',
    '    texto = texto.replace(/(\\s+)(desenharQuadro\\(teste\\.desenho, ctx, (cam|teste\\.cam),)/g,\n'
    '      "$1teste.desenho.queda = window.f69.queda?.(sim) ?? null;$1window.f69.cameraPintada = { ...$3 };$1$2");')
fonte = trocar(fonte,
    r'texto = texto.replace(/const lugares = (noCheckpoint\(\).*?);/g, "const lugares = window.f69.lugares?.(teste.pista) ?? ($1);");',
    r'texto = texto.replace(/\b((?:const )?lugares = )(noCheckpoint\(\)[^;]*);/g, "$1window.f69.lugares?.(teste.pista) ?? ($2);");')
instrumentar.write_text(fonte)
fonte = pagina.read_text()
fonte = trocar(fonte, "    f69.gastoDosLadrilhos = quadros.length % 16 < 8 ? 2 : 9;",
                      "    f69.gastoDosLadrilhos = custo ?? (quadros.length % 16 < 8 ? 2 : 9);")
fonte = trocar(fonte, "export async function provar({", "export async function provar({ custo,")
fonte = trocar(fonte, "    const { x, y, zoom } = f69.camaraFinal ?? teste.cam;",
                      '    if (!f69.cameraPintada) throw Error("Câmera efetiva ausente");\n    const { x, y, zoom } = f69.cameraPintada;')
pagina.write_text(fonte)
fonte = medir.read_text()
fonte = trocar(fonte, 'const base = "a174470", v27 = base;', 'const base = "fbe8957", v27 = base;')
fonte = trocar(fonte, 'ler("bancada-2.9", "bancada/" + nome)', 'ler("240b787", "bancada/" + nome)')
fonte = trocar(fonte, 'const worker = ["candidata", "otimizado"].includes(id) && !process.env.F73_SEM_WORKER?.split(",").includes(id);',
                     'const worker = process.env.F94_WORKER === "1";')
fonte = trocar(fonte, '      corteOcupado: process.env.F73_PROVA_PISO_OCUPADO',
                     '      custo: Number(process.env.F94_CUSTO) || undefined, corteOcupado: process.env.F73_PROVA_PISO_OCUPADO')
inicio = fonte.index("async function prova(browser, caso)")
fim = fonte.index("async function revalidar", inicio)
fonte = fonte[:inicio] + """async function prova(browser, caso) {
  const a = await emPagina(browser, "v27", caso, provar);
  const aa = await emPagina(browser, "v27", caso, provar);
  const b = await emPagina(browser, "candidata", caso, provar);
  const estado = t => t.quadros.map(({rgba, ...quadro}) => quadro);
  const comparar = t => {
    assert.deepEqual(t.cortes, a.cortes, "Agenda de corte divergente");
    assert.deepEqual(estado(t), estado(a), "Estado, pose ou câmera efetiva divergente");
  };
  comparar(aa);
  comparar(b);
  const hashes = t => [t.abertura, ...t.quadros.map(q => q.rgba)];
  const [ref, controle, candidata] = [a, aa, b].map(hashes);
  const conjuntos = ref.map((h, i) => [h, controle[i]]);
  const minimo = gpu && caso.pista === "cima4" || ref[0] !== controle[0] ? 5 : 2;
  while (conjuntos[0].length < minimo) {
    conjuntos[0].push((await emPagina(browser, "v27", caso, null, true)).rgba);
  }
  const procurar = () => candidata.flatMap((h, i) => conjuntos[i].includes(h) ? [] : [i]);
  let falta = procurar();
  for (let extra = 1; (falta.length || (extra > 1 && extra <= 30)) && extra <= 300; extra++) {
    const tomada = await emPagina(browser, "v27", caso, provar);
    comparar(tomada);
    const valores = hashes(tomada);
    valores.forEach((h, i) => conjuntos[i].push(h));
    emitir({tipo:"base-extra", caso, extra, hashes:valores});
    falta = procurar();
  }
  const variantes = conjuntos.flatMap((hs, i) => {
    const frequencias = {};
    for (const h of hs) frequencias[h] = (frequencias[h] ?? 0) + 1;
    return Object.keys(frequencias).length > 1 || falta.includes(i) ? [{quadro:i, candidata:candidata[i], frequencias}] : [];
  });
  emitir({tipo:"tomada", caso, quadros:b.quadros.length, cortes:b.cortes, cameras:b.quadros.map(q=>q.cam),
    aberturas:conjuntos[0].length, variantes, falta, ref, controle, candidata});
  return falta.length === 0;
}

""" + fonte[fim:]
medir.write_text(fonte)

# R5 compara o mesmo motor dos dois lados. Os cenários de abertura e de
# corrida têm controles independentes para principal e Worker.
fonte = r5.read_text()
fonte = trocar(fonte, '["rev-parse", "a174470"]', '["rev-parse", "fbe8957"]')
inicio = fonte.index("      const a = await tomar", fonte.index('for (const { nomes, ...caso }'))
fim = fonte.index("    } catch (e) {\n      process.exitCode", inicio)
fonte = fonte[:inicio] + """      for (const nome of candidatas) {
        const worker = process.env.F94_WORKER === "1" && ["portas", "f52", "abertura"].includes(caso.cena);
        const a = await tomar("base", caso, worker);
        const aa = await tomar("base", caso, worker);
        const b = await tomar(nome, caso, worker);
        assert.deepEqual(aa.map(estado), a.map(estado), "Estado da R5 divergiu no A/A");
        assert.deepEqual(b.map(estado), a.map(estado), "Estado da R5 divergiu na candidata");
        const controles = [a, aa];
        const procurar = () => b.flatMap((q, i) => controles.some(r => imagem(q) === imagem(r[i])) ? [] : [i]);
        let falta = procurar();
        for (let extra = 1; (falta.length || (extra > 1 && extra <= 30)) && extra <= 300; extra++) {
          const tomada = await tomar("base", caso, worker);
          assert.deepEqual(tomada.map(estado), a.map(estado), "Estado da R5 divergiu na tomada extra");
          controles.push(tomada);
          anotar({tipo:"base-extra", caso:campo, worker, extra, hashes:tomada.map(imagem)});
          falta = procurar();
        }
        const variantes = b.flatMap((q, i) => {
          const frequencias = {};
          for (const r of controles) { const h = imagem(r[i]); frequencias[h] = (frequencias[h] ?? 0) + 1; }
          return Object.keys(frequencias).length > 1 || falta.includes(i) ? [{quadro:i, candidata:imagem(q), frequencias}] : [];
        });
        anotar({tipo:"prova", caso:campo, nome, sha:versoes.get(nome), worker, quadros:b.length, variantes, falta,
          controles:controles.slice(0, 2).map(r=>r.map(imagem)), candidata:b.map(imagem)});
        assert.deepEqual(falta, [], "RGBA da R5 fora do conjunto da base");
      }
""" + fonte[fim:]
fonte = trocar(fonte, '      anotar({ tipo: "erro", caso: campo, nomes: candidatas, erro: e.stack });',
                      '      anotar({ tipo: "erro", caso: campo, nomes: candidatas, erro: e.stack });\n      throw e;')
r5.write_text(fonte)
