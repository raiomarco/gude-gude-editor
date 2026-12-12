from pathlib import Path
import subprocess
import sys

raiz = Path(sys.argv[1]) / "f92"
raiz.mkdir(exist_ok=True)
ref = "origin/aud/f92-avisos-indice"
origem = "bancada/f92-avisos-indice/roteiros/"
def obter(nome):
    return subprocess.check_output(["git", "show", f"{ref}:{origem}{nome}"], text=True)

def trocar(texto, velho, novo):
    assert texto.count(velho) == 1, velho
    return texto.replace(velho, novo)

s = obter("avisos.mjs")
s = trocar(s, 'const ref = join(pasta, "bancada");', 'const ref = join(pasta, "bancada295/bancada");')
s = trocar(s, '[["a", "b"], ["c", "d"]]', '[["base", "avisos-indice"]]')
s = trocar(s, '  const [minC, minP]', '''  const { definicaoV295 } = await import(pathToFileURL(join(ref, "casos-v295.mjs")));
  const lerOriginal = nome => JSON.parse(readFileSync(join(ref, "pistas-teste", nome + ".json")));
  for (const nome of ["portal-s", "portal-legado", "bumper-espelho", "bumper-lado"]) {
    const def = definicaoV295(nome, lerOriginal), pista = montar(def);
    assert.equal(pista.jogo, def.jogo);
    if (nome.startsWith("portal")) {
      const [p] = pista.portais;
      const { entrada } = pista.blocos.find(b => b.id === p.bloco);
      const comprimento = Math.hypot(p.centro[0] - entrada.p[0], p.centro[1] - entrada.p[1]);
      assert(p.W === 160 && (def.jogo === "2.95" ? comprimento > 600 : comprimento < 200));
    } else assert.equal(pista.bumpers.length, 1);
    comparar(nome, pista);
    for (const n of [4, 16, 24]) {
      const sintetico = sintetica(n, 50);
      const misturada = { ...pista, canhoes: sintetico.canhoes, pisos: [...pista.pisos, ...sintetico.pisos] };
      comparar(nome + "/indice/" + n, misturada, true);
    }
  }
  const [minC, minP]''')
(raiz / "avisos.mjs").write_text(s)

s = obter("editor.mjs")
s = trocar(s, 'import { conferirPerfilHeadless } from "./gpu.mjs";', '')
s = trocar(s, 'const nomes = ["canhoes-cruzados", "canhoes-16"];', 'const nomes = ["canhoes-16", "canhoes-198"];')
s = trocar(s, 'join(pasta, "bancada", i ? "pistas-estresse" : "pistas-teste", nome + ".json")',
           'join(pasta, "bancada295/bancada/pistas-estresse", nome + ".json")')
s = trocar(s, r'([abcd])\/([\w./-]+)', r'(base|avisos-indice)\/([\w./-]+)')
s = trocar(s, '''  browser = await chromium.launch({ executablePath: fileURLToPath(new URL("chromium.sh", import.meta.url)), headless:true,
    args: ["--ozone-platform=headless", "--use-gl=disabled", "--disable-gpu", "--disable-gpu-compositing",
      "--disable-webgl", "--disable-software-rasterizer", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"] });''',
    '''  browser = await chromium.launch({ executablePath: fileURLToPath(new URL("../bancada295/bancada/rodada-v2.9/navegador.sh", import.meta.url)),
    headless: false, args: ["--ozone-platform=x11", "--enable-gpu", "--use-gl=angle", "--use-angle=vulkan",
      "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"] });''')
s = trocar(s, 'process.env.F92_SCOPE', 'process.env.R5_SCOPE')
s = trocar(s, '  log({chromium:browser.version(), cpu:pixels ? 1 : 4, memory});', '''  const { gpu } = await cdp.send("SystemInfo.getInfo");
  const renderer = gpu.auxAttributes.glRenderer;
  assert.match(renderer, /ANGLE \\(NVIDIA, Vulkan/);
  assert.equal(gpu.featureStatus["2d_canvas"], "enabled");
  assert.equal(gpu.featureStatus.rasterization, "enabled");
  log({chromium:browser.version(), cpu:1, memory, renderer});''')
s = trocar(s, '''  for (const lados of ["ab", "cd"]) for (const nome of nomes) {
    const [base, candidata] = lados;''', '''  for (const nome of nomes) {
    const base = "base", candidata = "avisos-indice", lados = [base, candidata];''')
s = trocar(s, '(pixels ? 1 : 7)', '(pixels ? 1 : 6)')
s = trocar(s, '          const renderer = await conferirPerfilHeadless(cdp);', '')
s = trocar(s, '    await (await contexto.newCDPSession(pagina)).send("Emulation.setCPUThrottlingRate", {rate:pixels ? 1 : 4});', '')
s = trocar(s, '    await pagina.goto(`${origem}/${lado}/index.html`, {waitUntil:"load"});',
           '    await pagina.goto(`${origem}/${lado}/index.html`, {waitUntil:"load"});\n    await pagina.bringToFront();\n    assert.equal(await pagina.evaluate(() => document.visibilityState), "visible");')
s = trocar(s, 'const passos = pixels ? 12 : 10;', 'const passos = pixels ? 12 : 6;')
s = trocar(s, '''      if (!pixels) return {...estado, quadroMs, sincronizadoMs, choquesMs:f92.recalculos[0]};
      const ana''', '''      const ana''')
s = trocar(s, '''      return {...estado, avisos:await sha(new TextEncoder().encode(avisos)), rgba:await sha(rgba.data)};''',
    '''      const hash = await sha(new TextEncoder().encode(avisos));
      if (!pixels) return {...estado, avisos:hash, quadroMs, sincronizadoMs, choquesMs:f92.recalculos[0]};
      return {...estado, avisos:hash, rgba:await sha(rgba.data)};''')
s = trocar(s, '''          if (pixels && tomada !== "a") assert.deepStrictEqual(dados[tomada], dados.a, `${tomada} ${lados} ${nome} DPR ${dpr} ${custo}`);''',
    '''        }
        const estado = ({alvo, quadros}) => ({alvo, quadros: quadros.map(
          ({quadroMs, sincronizadoMs, choquesMs, ...q}) => q)});
        for (const lado of ["aa", "b"]) assert.deepStrictEqual(estado(dados[lado]), estado(dados.a), `${lado} ${nome} DPR ${dpr} ${custo}`);
        if (dados.a.alvo.canhoes !== Number(nome.split("-").at(-1))) throw Error("Quantidade de canhões incorreta");
        {''')
s = s.replace('const pistas = Object.fromEntries(nomes.map((nome, i) =>', 'const pistas = Object.fromEntries(nomes.map(nome =>')
s = s.replace('        {\n        }\n', '')
(raiz / "editor.mjs").write_text(s)
