from pathlib import Path
import sys, shutil
t = Path(sys.argv[1])
r = t / 'roteiros'
p = t / 'bancada295/bancada/rodada-v2.9/pixels-r6b3.mjs'
q = t / 'f85/prova/f81/3d/medir-r6b3.mjs'
f100 = t / 'refs/bancada/f100/roteiros'
f94 = t / 'refs/bancada/f94/roteiros'

# Serve a adaptação F94 apenas no navegador que pede o Worker.
# Não aplica merge e não constrói uma revisão combinada.
for arquivo,ler in [(p, 'obter'), (q,'ler')]:
    s = arquivo.read_text().replace('const '+ler+' = (ref,', 'const gitLer = (ref,')
    inicio = s.index('const gitLer = ')
    s = s[:inicio] + '''function LER(ref, nome) {
  if (ref.startsWith("6ff4580")) {
    if (nome === "externo.js") return readFileSync(process.env.F103_DIR + "/externo-fixture-6ff4580.js");
    if (nome === "editor.js") return gitLer("71a4b5f", nome);
    if (nome === "desenho.js") {
      const a4 = gitLer(ref, nome).toString();
      const candidata = gitLer("71a4b5f", nome).toString();
      const liberar = s => s.slice(s.indexOf("export function liberarDesenho("), s.indexOf("export function desenharQuadro("));
      assert(liberar(candidata).includes("camadaDasPontas") && liberar(a4));
      return Buffer.from(a4.replace(liberar(a4), liberar(candidata)));
    }
  }
  return gitLer(ref, nome);
}
'''.replace("LER",ler) + s[inicio:]
    arquivo.write_text(s)
    c = arquivo.with_name('comparar-imagem.mjs')
    if c.exists():
        cmp = c.read_text().replace('if (estados.length || rgba.length) bloqueadas.add(nome);',
          'assert(!estados.length && !rgba.length, "Divergência fora do conjunto da base em " + nome);')
        c.write_text(cmp)
s = 'import { provarCiclo } from "./ciclo-f90.mjs";\n' + p.read_text()
def trocar(a,b):
    global s
    assert s.count(a)==1, a
    s=s.replace(a,b)
trocar('  { cena: "abertura", nomes:', '''  ...["maratona","longa"].map(pista=>({cena:"ciclo", pista, nomes:fisica, custo})),
  { cena: "abertura", nomes:''')
trocar('  if (nome === "editor.js") {', r'''  if (nome === "editor.js") {
    codigo = 'const TAMANHO_DO_CAMPO = location.search.includes("maratona") ? 64000 : TAMANHO_DO_CAMPO_REAL;\n' +
      codigo.replace("TAMANHO_DO_CAMPO,", "TAMANHO_DO_CAMPO as TAMANHO_DO_CAMPO_REAL,");''')
trocar('const dado = nome === "pagina.mjs"', 'const dado = nome === "f90-longa.json" ? readFileSync(new URL("../pistas-estresse/longa.json", import.meta.url)) : nome === "pagina.mjs"')
trocar('viewport: cena === "f52"', 'viewport: ["f52","ciclo"].includes(cena)')
trocar('if (cena === "abertura" && endereco.includes', 'if (["abertura","ciclo"].includes(cena) && endereco.includes')
trocar('    const endereco = url + "/" + id + "/index.html" + (worker ? "?worker=1" : "");','''    if (cena === "ciclo") {
      await pagina.exposeFunction("f90LiberarCarga", liberarCarga);
      await pagina.addInitScript(() => {
        const timer = setTimeout.bind(window), limpar = clearTimeout.bind(window);
        const avisos = new Map();
        let id = -1;
        window.setTimeout = (fn, ms, ...args) => {
          if (fn.name !== "esconderAviso3d") return timer(fn, ms, ...args);
          avisos.set(--id, { fn, prazo: performance.now() + ms });
          return id;
        };
        window.clearTimeout = n => { if (n < 0) avisos.delete(n); else limpar(n); };
        window.f90Timers = () => {
          for (const [n, { fn, prazo }] of avisos) if (prazo <= performance.now()) { avisos.delete(n); fn(); }
        };
      });
    }
    const endereco = url + "/" + id + "/index.html" + (worker ? "?worker=1" : "") +
      (caso.pista === "maratona" ? (worker ? "&" : "?") + "maratona" : "");''')
trocar('    } else if (cena === "abertura") {','''    } else if (cena === "ciclo") {
      resultado = await pagina.evaluate(provarCiclo, {pista:caso.pista,worker});
      anotar({tipo:"fluxo",id,pista:caso.pista,quadros:resultado});
    } else if (cena === "abertura") {''')
trocar('minimo: rtx && caso.cena === "abertura"', 'minimo: rtx && ["abertura","ciclo"].includes(caso.cena)')
p.write_text(s)
s = (r/'ciclo-f90.mjs').read_text().replace('provarCiclo(pista)', 'provarCiclo({pista,worker})')
trocar('window.f90Cameras.at(-1)', 'window.f46.camera')
trocar('    await window.f42Passo(dt);','''    window.f46.camera = null;
    await window.f42Passo(dt);''')
trocar('    for (let i = 0; i < 8; i++) {','''    await esperar(() => teste.sim);
    if (worker !== !!teste.motor) throw Error("Motor inesperado");
    for (let i = 0; i < 8; i++) {''')
p.with_name('ciclo-f90.mjs').write_text(s)
s = (f100/'a17.mjs').read_text()
s=s[:s.index('  for (const caso of ["reinicio"')] + '''  for (const [pista,pontos] of Object.entries({reta:[[2900,0]],...bandeiras})) for (const ponto of pontos) {
    const dpr = pista === "reta" ? 1 : 2;
    const a = await cena(browser,"b340a53","reinicio",pista,[ponto],dpr);
    const aa = await cena(browser,"b340a53","reinicio",pista,[ponto],dpr);
    const b = await cena(browser,"71a4b5f","reinicio",pista,[ponto],dpr);
    assert.deepEqual(imagens(a),imagens(aa));
    assert.deepEqual(imagens(a),imagens(b));
    assert.deepEqual([a[0].mundos,aa[0].mundos,b[0].mundos,b[0].bolinhas],[2,2,1,30]);
  }
} finally { await browser.close(); }
'''
(t/'a17.mjs').write_text(s)
s=(f94/'superficies.mjs').read_text()
s=s.replace('new URL("./src/",','new URL("./",').replace('b: "2723077", a: "a174470", aa: "a174470", anterior: "7097c4f"','b:"ciclo",a:"base",aa:"base"').replace('"aa", "anterior",','"aa",').replace('"/tmp/gude-f94-provas/chromium-scope.sh"','process.env.R5_LAUNCHER').replace('from "./','from "./refs/bancada/f94/roteiros/')
(t/'superficies.mjs').write_text(s)
shutil.copyfile(r/'bandeiras.mjs',t/'bandeiras.mjs')
p = t/'bancada/testar-ciclo/medir-f94.mjs'
s=p.read_text()
trocar('    if (op.pixels && arquivo.endsWith("/externo.js")) {','''    if (arquivo.endsWith("/externo.js")) {
      dados = dados.toString().replace(/(m\\.default|rapier)\\.init\\(\\)/, "(++window.sonda.initRapier, $&)");
    }
    if (op.pixels && arquivo.endsWith("/externo.js")) {''')
trocar('const dados = { preparos: 0,','const dados = { initRapier: 0, preparos: 0,')
trocar('inicializacoes: dados.inicializacoes,','initRapier: dados.initRapier, inicializacoes: dados.inicializacoes,')
trocar('page.setDefaultTimeout(30000);','page.setDefaultTimeout(90000);')
trocar('  return chromium.launch({','  const browser = await chromium.launch({')
trocar('    args,\n  });','''    args,
  });
  const cdp = await browser.newBrowserCDPSession();
  const {gpu} = await cdp.send("SystemInfo.getInfo");
  assert.match(gpu.auxAttributes.glRenderer,/ANGLE \\(NVIDIA, Vulkan/);
  assert.equal(gpu.featureStatus["2d_canvas"],"enabled");
  await cdp.detach();
  return browser;''')
trocar('    registrar({ etapa: "reentrada-rapida", ...rapido, depois: await estado(page) });','''    const depois = await estado(page);
    registrar({ etapa: "reentrada-rapida", ...rapido, depois });
    assert.equal(depois.maxNoMesmoQuadro, lado ? 1 : 2);
    assert.equal(rapido.fora.testeRAF, lado ? 0 : 1);''')
p.write_text(s)
s=p.read_text()
trocar('map(j => (j + i - 1) % raizes.length)', 'map(j => (j + Number(process.env.F103_RODADA ?? i) - 1) % raizes.length)')
p.write_text(s)
# Medir a reentrada sem mudar os módulos em disco. O ciclo frio fica fora
# do resumo porque o primeiro desenho pode preceder o download do Rapier.
trocar('    if (op.pixels && arquivo.endsWith("/externo.js")) {', r'''    if (op["so-ciclos"] && arquivo.endsWith("/externo.js")) {
      dados = dados.replace(/const analise = montarPista\(def, .*?;/,
        "sonda.inicioPista = performance.now(); $& sonda.fimPista = performance.now();")
        .replace(/const sim = criarSimulacao\(RAPIER, .*?;/,
        "sonda.inicioSim = performance.now(); $& sonda.fimSim = performance.now();");
    }
    if (op.pixels && arquivo.endsWith("/externo.js")) {''')
trocar('        dados.tempo = performance.now() - inicio;', '''        dados.inicioQuadro = inicio;
        dados.tempo = performance.now() - inicio;''')
trocar('        sonda.instante = 0;', '''        sonda.instante = 0;
        sonda.inicioPista = sonda.fimPista = sonda.inicioSim = sonda.fimSim = NaN;''')
trocar('      const tempos = await page.evaluate(inicio => ({ ateQuadro: sonda.instante - inicio, custoQuadro: sonda.tempo }), tempo);', '''      const tempos = await page.evaluate(inicio => ({
        ateQuadro: sonda.instante - inicio, custoQuadro: sonda.tempo,
        atePista: sonda.inicioPista - inicio,
        montarPista: sonda.fimPista - sonda.inicioPista,
        entre: sonda.inicioSim - sonda.fimPista,
        criarSimulacao: sonda.fimSim - sonda.inicioSim,
        ateRAF: sonda.inicioQuadro - sonda.fimSim,
        primeiroQuadro: sonda.instante - sonda.inicioQuadro,
      }), tempo);
      if (i > 1) {
        const { ateQuadro, custoQuadro, ...partes } = tempos;
        assert(Object.values(partes).every(v => Number.isFinite(v) && v >= 0));
        assert(Math.abs(Object.values(partes).reduce((s,x) => s+x,0) - ateQuadro) < 0.001);
        assert(tempos.montarPista > 0 && tempos.criarSimulacao > 0);
      }''')
p.write_text(s)
