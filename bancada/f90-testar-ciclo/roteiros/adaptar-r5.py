from pathlib import Path
raiz = Path(__file__).parent
pasta = raiz / "r5/bancada/rodada-v2.9"
s = (pasta / "pixels.mjs").read_text()

def trocar(antes, depois):
    global s
    assert antes in s, antes
    s = s.replace(antes, depois, 1)

trocar('from "./pagina.mjs";', 'from "./pagina-f90.mjs";\nimport { provarCiclo } from "./ciclo-f90.mjs";')
inicio = s.index("const grupos = [")
fim = s.index("const porta =", inicio)
s = s[:inicio] + '''const grupos = [
  ...[2, 9].flatMap(custo => [
    ...["3d", "simples"].map(modo => ({ cena: "portas", nomes: ["testar-ciclo"], modo, custo })),
    ...["maratona", "longa"].map(pista => ({ cena: "ciclo", nomes: ["testar-ciclo"], pista, custo })),
    ...[{ pista: "cima1", n: 200, modo: "simples" }, { pista: "cima4", n: 1000, modo: "3d" }]
      .map(caso => ({ cena: "f52", nomes: ["testar-ciclo"], ...caso, custo, queda: true })),
  ]),
];
const versoes = new Map([["base", orig], ["testar-ciclo", execFileSync("git", ["rev-parse", "v29/testar-ciclo"], { encoding: "utf8" }).trim()]]);
''' + s[fim:]
trocar('    return codigo.replace("function quadro(agora = performance.now()) {",',
       '''    codigo = codigo.replace("TAMANHO_DO_CAMPO,", "TAMANHO_DO_CAMPO as TAMANHO_DO_CAMPO_REAL,");
    codigo = 'const TAMANHO_DO_CAMPO = location.search.includes("maratona") ? 64000 : TAMANHO_DO_CAMPO_REAL;\\n' + codigo;
    return codigo.replace("function quadro(agora = performance.now()) {",''')
trocar('        "$1teste.desenho.queda = window.f46.queda?.(sim) || null;\\n$&")',
       '''        "$1teste.desenho.queda = window.f46.queda?.(sim) || null;\\n$&")
      .replace(/desenharQuadro\\(teste\\.desenho, ctx, (teste\\.cam),/, "desenharQuadro(teste.desenho, ctx, window.f90Camera($1),")
      .replace("const p = teste.pista, paleta = paletaDoTema(p.tema), cam = teste.cam,",
        "const p = teste.pista, paleta = paletaDoTema(p.tema), cam = window.f90Camera(teste.cam),")''')
trocar('pistasDeEvento.get(nome) ?? obter(versoes.get(id), nome);',
       'nome === "f90-longa.json" ? readFileSync(new URL("../pistas-estresse/longa.json", import.meta.url)) :\n        pistasDeEvento.get(nome) ?? obter(versoes.get(id), nome);')
trocar('  const { cena, gesto, custo } = caso;', '''  const { cena, gesto, custo } = caso;
  const cdpNavegador = await browser.newBrowserCDPSession();
  const { gpu } = await cdpNavegador.send("SystemInfo.getInfo");
  await cdpNavegador.detach();
  assert.match(gpu.auxAttributes.glRenderer, /SwiftShader/i);
  anotar({ tipo: "renderer-tomada", id, cena, custo, pista: caso.pista, modo: caso.modo,
    renderer: gpu.auxAttributes.glRenderer });''')
trocar('cena === "f52" ? { width:', '["f52", "ciclo"].includes(cena) ? { width:')
trocar('      if (cena === "abertura" && endereco.includes("/rapier2d-compat-")) {',
       '      if (["abertura", "ciclo"].includes(cena) && endereco.includes("/rapier2d-compat-")) {')
trocar('    await pagina.goto(url + "/" + id + "/index.html" + (worker ? "?worker=1" : ""));',
       '''    await pagina.addInitScript(() => {
      window.f90Cameras = [];
      window.f90Camera = cam => { window.f90Cameras.push([cam.x, cam.y, cam.zoom]); return cam; };
    });
    if (cena === "ciclo") {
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
          for (const [n, { fn, prazo }] of avisos) {
            if (prazo <= performance.now()) { avisos.delete(n); fn(); }
          }
        };
      });
    }
    await pagina.goto(url + "/" + id + "/index.html" + (caso.pista === "maratona" ? "?maratona" : ""));''')
trocar('    } else if (cena === "abertura") {', '''    } else if (cena === "ciclo") {
      resultado = await pagina.evaluate(provarCiclo, caso.pista);
    } else if (cena === "abertura") {''')
trocar('    return resultado;\n  } finally {',
       '''    return { quadros: resultado, cameras: await pagina.evaluate(() => window.f90Cameras) };
  } finally {''')
trocar('      const a = await tomar("base", caso), aa = await tomar("base", caso);',
       '''      const a1 = await tomar("base", caso), a2 = await tomar("base", caso);
      assert(a1.cameras.length && a1.cameras.every(cam => cam.length === 3 && cam.every(Number.isFinite)));
      assert.deepEqual(a1.cameras, a2.cameras, "A/A divergiu na câmera efetiva");
      const a = a1.quadros, aa = a2.quadros;''')
trocar('            const b = await tomar(nome, caso, worker);',
       '''            const amostra = await tomar(nome, caso, worker);
            assert.deepEqual(amostra.cameras, a1.cameras, "A/B divergiu na câmera efetiva");
            const b = amostra.quadros;''')
trocar('instaveis, rgba, estados, controles:', 'instaveis, rgba, estados, cameras: a1.cameras, controles:')
(pasta / "pixels-f90.mjs").write_text(s)
