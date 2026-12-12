from pathlib import Path
import sys

root = Path(sys.argv[1])
medir = root / 'oficial/3d/medir.mjs'
pagina = medir.with_name('pagina.mjs')

def trocar(texto, velho, novo):
    assert texto.count(velho) == 1, velho
    return texto.replace(velho, novo)

s = medir.read_text()
s = trocar(s, 'const servidor = createServer((req, res) => {', '''const tratamentos = ["controle", "rede40", "rede80", "carga", "preload"];
const tratamento = process.env.R6C2_TRATAMENTO ?? "controle";
assert(tratamentos.includes(tratamento));
const atraso = { rede40: 40, rede80: 80 }[tratamento] ?? 0;
const rede = [];
const servidor = createServer(async (req, res) => {''')
s = trocar(s, '        if (["externo.js", "desenho.js"', '''        if (tratamento === "preload" && arquivo === "index.html" && id === "v27") {
          const modulos = ler("3096e50", "index.html").toString().match(/^<link rel="modulepreload" href="[^"]+">$/gm);
          assert.equal(modulos.length, 13);
          const modulosDaBase = modulos.filter(link => !link.includes("./raster.js"));
          assert.equal(modulosDaBase.length, 12);
          corpo = corpo.toString().replace("</head>", modulosDaBase.join("\\n") + "\\n</head>");
        }
        if (["externo.js", "desenho.js"''')
s = trocar(s, '    res.setHeader("Content-Type", tipos[arquivo.split', '''    if (atraso && arquivo !== "index.html") {
      const inicio = performance.now();
      await new Promise(ok => setTimeout(ok, atraso));
      rede.push(performance.now() - inicio);
    }
    res.setHeader("Content-Type", tipos[arquivo.split''')
s = trocar(s, 'async function emPagina(browser, id, caso, medir, somenteAbertura = modo === "abertura") {',
         'async function emPagina(browser, id, caso, medir, somenteAbertura = modo === "abertura", extraInicial) {')
s = trocar(s, '    const config = await pagina.evaluate(abrir, { ...caso, worker, espalhar: process.env.F73_DENSO !== "1", somenteAbertura });', '''    const config = await pagina.evaluate(abrir, {
      ...caso, worker, espalhar: process.env.F73_DENSO !== "1", somenteAbertura,
      alvoAbertura: extraInicial?.alvoAbertura,
    });
    if (config.fitaAteAbertura) {
      assert.deepEqual(erros, []);
      return { config: { abertura: config }, abertura: config.rgba, quadros: [], cortes: [] };
    }''')
s = trocar(s, '      capturar: process.env.F73_CAPTURAR', '''      limitePrefixo: process.env.R6C2_PREFIXO === "1" ? 1 : undefined,
      observarLadrilhos: process.env.R6C2_LADRILHOS === "1", extraInicial,
      hashPrimeiro: process.env.R6C2_ISOLAR === "1" ?
        "0f05a1dbbd2431c8d5e119898668c0bb9bb65a5c5142326831483ed4346adaa9" : undefined,
      capturar: process.env.F73_CAPTURAR''')
s = trocar(s, '    if (r.captura) {', '''    if (r.captura && process.env.R6C2_ISOLAR === "1") {
      const nome = `${tratamento}-${id}-${copias[id].slice(0,7)}-${r.quadros[0].rgba}.png`;
      writeFileSync(join(process.env.TMPDIR, nome), Buffer.from(r.captura, "base64"));
      delete r.captura;
    }
    if (r.captura) {''')
s = trocar(s, '  const conjuntos = ref.map((h, i) => [h, controle[i]]);', '''  const conjuntos = ref.map((h, i) => [h, controle[i]]);
  if (process.env.R6C2_CONJUNTO) {
    const externo = JSON.parse(readFileSync(process.env.R6C2_CONJUNTO, "utf8"));
    const mesmo = chaveDoCaso(externo.caso) === chaveDoCaso(caso) &&
      externo.perfil === perfil && externo.worker === Number(process.env.F93_WORKER) &&
      externo.custo === Number(process.env.F93_CUSTO);
    if (mesmo) {
      assert.equal(externo.base, base);
      assert(externo.tomadasBase >= 30);
      assert.deepEqual(externo.caso, caso);
      assert.deepEqual(externo.estados, estado(a));
      assert.deepEqual(externo.cortes, a.cortes);
      assert.equal(externo.frequencias.length, conjuntos.length);
      for (const [i, frequencias] of externo.frequencias.entries()) {
        for (const [hash, n] of Object.entries(frequencias)) {
          assert.match(hash, /^[a-f0-9]{64}$/);
          assert(Number.isInteger(n) && n > 0 && n <= externo.tomadasBase);
          conjuntos[i].push(...Array(n).fill(hash));
        }
      }
      emitir({tipo:"conjunto-externo", caso, origem:"R6c-2", tomadas:externo.tomadasBase, perturbacoes:externo.perturbacoes});
    }
  }''')
s = trocar(s, '  const comparar = t => {', '''  const vistaDaAbertura = ({cam, w, h}) => ({cam, w, h});
  const conferirAbertura = tomada => assert.deepEqual(
    vistaDaAbertura(tomada.config.abertura), vistaDaAbertura(a.config.abertura), "Câmera ou dimensões da abertura");
  const comparar = t => {
    conferirAbertura(t);''')
s = trocar(s, '  let falta = procurar();', '''  let falta = procurar();
  const soAberturaExtra = process.env.R6C2_MATRIZ_COMPLETA === "1" && falta.length === 1 && falta[0] === 0;
  const limiteExtra = process.env.R6C2_MATRIZ_COMPLETA === "1" && falta.length &&
    falta.every(i => i > 0) ? Math.max(...falta) : undefined;
  if (falta.length) {
    emitir({tipo:"busca-variante", caso, alvos:falta.map(i => [i, candidata[i]]), limiteExtra});
  }''')
s = trocar(s, '    const tomada = await emPagina(browser, "v27", caso, provar);\n    comparar(tomada);', '''    const extraInicial = soAberturaExtra ? { alvoAbertura: falta.length ? candidata[0] : "" } :
      limiteExtra === undefined ? undefined : { limite: limiteExtra, alvos: falta.map(i => [i, candidata[i]]) };
    const tomada = await emPagina(browser, "v27", caso, provar, false, extraInicial);
    if (tomada.quadros.length === a.quadros.length) comparar(tomada);
    else {
      const limite = soAberturaExtra ? 0 : extraInicial?.limite;
      assert.equal(tomada.quadros.length, limite);
      conferirAbertura(tomada);
      assert.deepEqual(tomada.cortes, a.cortes.slice(0, tomada.cortes.length));
      assert.deepEqual(estado(tomada), estado(a).slice(0, limite));
    }''')
s = trocar(s, '        falhou = true;', '        falhou = process.env.R6C2_MATRIZ_COMPLETA !== "1";')
s = trocar(s, '  const candidata = hashes(b);', '''  const candidata = hashes(b);
  if (process.env.R6C2_REGISTRAR_CANDIDATA === "1") emitir({tipo:"candidata-antes-dos-extras", caso, candidata});''')
s = trocar(s, 'async function revalidar(browser, caso) {', '''async function isolar(browser, caso) {
  const hist = JSON.parse(readFileSync(process.env.R6C2_HISTORICO, "utf8"));
  assert.deepEqual(caso, hist.caso);
  const total = Number(process.env.R6C2_TOMADAS ?? 30);
  const lote = Number(process.env.R6C2_LOTE ?? 1);
  assert(Number.isInteger(total) && total > 0 && total <= 300);
  assert(Number.isInteger(lote) && lote >= 1 && lote <= 4);
  const ids = (process.env.R6C2_LADOS ?? "v27,candidata").split(",");
  assert(ids.every(id => copias[id]));
  let encontrouAlvo = false;
  for (let i = 1; i <= total; i += lote) {
    const agenda = Array.from({length: Math.min(lote, total - i + 1)}, (_, k) => i + k);
    const ordem = Math.floor((i - 1) / lote) % 2 ? [...ids].reverse() : ids;
    for (const id of ordem) {
      const resultados = await Promise.allSettled(agenda.map(() => emPagina(browser, id, caso, provar)));
      for (const [k, resultado] of resultados.entries()) {
        if (resultado.status === "rejected") throw resultado.reason;
        const t = resultado.value;
        assert(t.quadros.length === hist.estados.length ||
          (process.env.R6C2_PREFIXO === "1" && t.quadros.length === 1));
        assert.deepEqual(t.cortes, hist.cortes, "Agenda de cortes");
        assert.deepEqual(t.quadros.map(({rgba, ...estado}) => estado), hist.estados.slice(0, t.quadros.length),
          "Estado, pose ou câmera efetiva divergiu da R6c");
        const hashes = [t.abertura, ...t.quadros.map(q => q.rgba)];
        const fora = hashes.flatMap((h, j) => j === 0 ? [] : h === hist.ref[j] || h === hist.controle[j] ? [] : [j]);
        emitir({tipo:"isolada", caso, id, ordem:agenda[k], tratamento, hashes, fora,
          estadoConferido:true, cortes:t.cortes, camera:t.quadros[0].cam, carga:t.carga,
          primeiroDesenho:t.primeiroDesenho});
        encontrouAlvo ||= hashes[1] === "6d60dedfd18bf813bf07f3e52b3128b1698569ec0e718caa89acdceb88cbfd28";
      }
    }
    if (process.env.R6C2_ATE_ALVO === "1" && encontrouAlvo && agenda.at(-1) >= 30) return;
  }
}

async function revalidar(browser, caso) {''')
s = trocar(s, '    const inicio = Number(process.env.F73_INICIO_CASO', '''    if (process.env.R6C2_ISOLAR === "1") {
      assert.equal(casos.length, 1);
      assert.match(renderer, /^ANGLE \\(NVIDIA, Vulkan /);
      await isolar(browser, casos[0]);
      const tempos = rede.sort((a,b) => a-b);
      emitir({tipo:"rede", tratamento, pedidos:tempos.length, minimo:tempos[0],
        mediana:tempos[tempos.length >> 1], maximo:tempos.at(-1)});
    } else {
    const inicio = Number(process.env.F73_INICIO_CASO''')
s = trocar(s, '    const restantes = casos.slice(inicio - 1);', '''    const limite = process.env.R6C2_CASOS_CONTEXTUAIS ? inicio - 1 + Number(process.env.R6C2_CASOS_CONTEXTUAIS) : undefined;
    const restantes = casos.slice(inicio - 1, limite);''')
pos=s.index('\n  } else throw Error', s.index('if (process.env.R6C2_ISOLAR'))
s=s[:pos]+'\n    }'+s[pos:]
medir.write_text(s)
s=pagina.read_text()
s=trocar(s, 'espalhar, queda, somenteAbertura })', 'espalhar, queda, somenteAbertura, alvoAbertura })')
s=trocar(s, '  if (window.f69Quadro) {', '  let abertura;\n  if (window.f69Quadro) {')
s=trocar(s, '''    if (somenteAbertura) {
      return { rgba: f69.rgbaAbertura, cam: { ...teste.cam }, w: tela.width, h: tela.height,
        assinaturaRaster: f69.assinaturaRaster };
    }''', '''    abertura = { rgba: f69.rgbaAbertura, cam: { ...teste.cam }, w: tela.width, h: tela.height,
      assinaturaRaster: f69.assinaturaRaster };
    if (somenteAbertura) return abertura;
    if (alvoAbertura !== undefined && abertura.rgba !== alvoAbertura) {
      return { ...abertura, fitaAteAbertura: true };
    }''')
s=trocar(s, '    n: teste.sim.bolinhas.length };', '    n: teste.sim.bolinhas.length, abertura };')
s=trocar(s, 'corteOcupado, dt, capturar })', 'corteOcupado, dt, capturar, limitePrefixo, hashPrimeiro, observarLadrilhos, extraInicial })')
s=trocar(s, '  let retrato, quedasAntesDoCorteOcupado, captura, canhao;',
         '  let retrato, quedasAntesDoCorteOcupado, captura, canhao, primeiroDesenho;')
s=trocar(s, '    if (quadros.length === capturar) {', '''    if (observarLadrilhos && quadros.length === 0) {
      const d = teste.desenho;
      const fontes = [...d.ladrilhos].map(([chave, t]) => [chave, t.canvas, t.cobertura]);
      const ladrilhos = [];
      for (const [chave, canvas, cobertura] of fontes) {
        const c = new OffscreenCanvas(canvas.width, canvas.height).getContext("2d", { willReadFrequently: true });
        c.drawImage(canvas, 0, 0);
        const rgba = await hash(c.getImageData(0, 0, canvas.width, canvas.height).data);
        ladrilhos.push({chave, largura:canvas.width, altura:canvas.height, cobertura, rgba});
      }
      primeiroDesenho = {nivel:d.nivelDosLadrilhos, cobertura:d.rasterDeCobertura,
        atlasParcial:!!d.atlas?.parcial, ladrilhos};
    }
    if (quadros.length === capturar) {''')
s=trocar(s, '  return { quadros, cortes, abertura: f69.rgbaAbertura, captura, canhao };',
         '  return resultado();')
s=trocar(s, '  for (let i = 0; i < 3; i++) await quadro("porteira", 70);', '''  const resultado = () => ({ quadros, cortes, abertura: f69.rgbaAbertura, captura, canhao, primeiroDesenho });
  function atingiuLimite() {
    if (quadros.length === limitePrefixo && quadros[0].rgba === hashPrimeiro) return true;
    return quadros.length === extraInicial?.limite &&
      !extraInicial.alvos.some(([j, sha]) => quadros[j - 1].rgba === sha);
  }
  for (let i = 0; i < 3; i++) {
    await quadro("porteira", 70);
    if (atingiuLimite()) return resultado();
  }''')
for fase in ("segue a frente da corrida", "câmera parada com a corrida em curso", "turbo de perto"):
    marcador = s.index(f'await quadro("{fase}"')
    fim = s.index(";", marcador) + 1
    quadro = s[marcador:fim]
    s=trocar(s, quadro, quadro + "\n" + ("      " if fase == "turbo de perto" else "    ") +
             "if (atingiuLimite()) return resultado();")
s=trocar(s, '    for (let i = 0; i < 15; i++) await quadro("após corte em piso ocupado", 33.3333);',
         '''    for (let i = 0; i < 15; i++) {
      await quadro("após corte em piso ocupado", 33.3333);
      if (atingiuLimite()) return resultado();
    }''')
pagina.write_text(s)

# Na matriz completa, uma reprovação fica registrada e a bateria segue
# pelos outros cenários do mesmo perfil.
ajustes = (
    ('oficial/bancada/rodada-v2.9/pixels.mjs',
     '      throw e;\n    }\n  }\n} finally',
     '      if (process.env.R6C2_MATRIZ_COMPLETA !== "1") throw e;\n    }\n  }\n} finally'),
    ('cortes/f85-exec/prova/f81/3d/medir-f85.mjs',
     '          if (process.env.F73_PARAR_PROVA === "1") return;',
     '          if (process.env.F73_PARAR_PROVA === "1" && process.env.R6C2_MATRIZ_COMPLETA !== "1") return;'),
    ('checkpoints/scripts/browser-f94.mjs',
     '            assert.deepEqual(falta, [], "RGBA fora do conjunto da base");',
     '            if (falta.length && process.env.R6C2_MATRIZ_COMPLETA === "1") process.exitCode = 1;\n'
     '            else assert.deepEqual(falta, [], "RGBA fora do conjunto da base");'),
    ('editor/editor.mjs',
     '          assert.deepEqual(falta, [], "Há quadro fora do conjunto da base em 300 tomadas extras");',
     '          if (falta.length && process.env.R6C2_MATRIZ_COMPLETA === "1") process.exitCode = 1;\n'
     '          else assert.deepEqual(falta, [], "Há quadro fora do conjunto da base em 300 tomadas extras");'),
)
for arquivo, velho, novo in ajustes:
    alvo = root / arquivo
    alvo.write_text(trocar(alvo.read_text(), velho, novo))
