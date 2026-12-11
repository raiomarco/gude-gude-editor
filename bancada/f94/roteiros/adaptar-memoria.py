from pathlib import Path

raiz = Path(__file__).resolve().parent
origem = raiz / "bancada/testar-ciclo/medir.mjs"
fonte = origem.read_text()
def trocar(antes, depois):
    global fonte
    assert fonte.count(antes) == 1, antes
    fonte = fonte.replace(antes, depois)

trocar('fileURLToPath(new URL("./chromium.sh", import.meta.url))',
       'fileURLToPath(new URL("../../chromium-memoria.sh", import.meta.url))')
trocar('const args = ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE",\n    "--disable-vulkan-surface", "--ozone-platform=x11", "--disable-background-timer-throttling"];',
       '''const args = process.env.F94_PERFIL_MEMORIA === "software"
    ? ["--enable-gpu", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
       "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"]
    : ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE",
       "--disable-vulkan-surface"];
  args.push("--ozone-platform=x11", "--disable-background-timer-throttling");''')
trocar('    assert.equal(gpu.featureStatus["2d_canvas"], "enabled");\n    assert.match(gpu.auxAttributes.glRenderer, /Vulkan/);\n    assert.doesNotMatch(gpu.auxAttributes.glRenderer, /SwiftShader/);',
       '''    const software = process.env.F94_PERFIL_MEMORIA === "software";
    const esperado = software ? "disabled_software" : "enabled";
    assert.equal(gpu.featureStatus["2d_canvas"], esperado);
    assert.equal(gpu.featureStatus.rasterization, esperado);
    assert.match(gpu.auxAttributes.glRenderer, software ? /SwiftShader/i : /^ANGLE \\(NVIDIA, Vulkan /);''')
trocar("28-31$/m", "4-11$/m")
trocar('  const totais = Object.fromEntries', '  assert(processos.filter(p => ["browser", "renderer"].includes(p.type.toLowerCase())).every(p => p.pss > 0), JSON.stringify(processos));\n  const totais = Object.fromEntries')
trocar('        const inicio = performance.now();\n        document.querySelector("#ed-testar").click();',
       '        sonda.instante = 0;\n        const inicio = performance.now();\n        document.querySelector("#ed-testar").click();')
trocar('      const lados = [...raizes.keys()];\n        if (i % 2 === 0) lados.reverse();',
       '      const lados = [...raizes.keys()].map(j => (j + i - 1) % raizes.length);')
(origem.with_name("medir-f94.mjs")).write_text(fonte)
