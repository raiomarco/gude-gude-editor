from pathlib import Path

raiz = Path(__file__).parent
pasta = raiz / "spike/bancada/testar-ciclo"
origem = pasta / "medir.mjs"
s = origem.read_text()

def trocar(antes, depois):
    global s
    assert antes in s, antes
    s = s.replace(antes, depois, 1)

trocar('fileURLToPath(new URL("./chromium.sh", import.meta.url))',
       'fileURLToPath(new URL("../../../chromium.sh", import.meta.url))')
trocar('const args = ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE",\n    "--disable-vulkan-surface", "--ozone-platform=x11", "--disable-background-timer-throttling"];',
       'const args = ["--disable-gpu", "--disable-gpu-rasterization", "--disable-accelerated-2d-canvas",\n    "--ozone-platform=x11", "--disable-background-timer-throttling"];')
trocar('return chromium.launch({', 'const browser = await chromium.launch({')
trocar('    headless: !!op.pixels,\n    args,\n  });',
       '''    headless: false,
    args,
  });
  const cdp = await browser.newBrowserCDPSession();
  try {
    const { gpu } = await cdp.send("SystemInfo.getInfo");
    assert.match(gpu.auxAttributes.glRenderer, /SwiftShader/i);
    assert.equal(gpu.featureStatus["2d_canvas"], "disabled_software");
    emitir({ etapa: "renderer", chromium: browser.version(), gpu: gpu.auxAttributes.glRenderer, carga: loadavg() });
    return browser;
  } catch (e) {
    await browser.close();
    throw e;
  } finally { await cdp.detach().catch(() => {}); }''')
trocar('    assert.equal(gpu.featureStatus["2d_canvas"], "enabled");\n    assert.match(gpu.auxAttributes.glRenderer, /Vulkan/);\n    assert.doesNotMatch(gpu.auxAttributes.glRenderer, /SwiftShader/);',
       '    assert.equal(gpu.featureStatus["2d_canvas"], "disabled_software");\n    assert.match(gpu.auxAttributes.glRenderer, /SwiftShader/i);')
trocar('28-31$/m', '20-27$/m')
trocar('  const totais = Object.fromEntries', '  assert(processos.filter(p => ["browser", "renderer"].includes(p.type.toLowerCase())).every(p => p.pss > 0), JSON.stringify(processos));\n  const totais = Object.fromEntries')
(pasta / "medir-f90.mjs").write_text(s)
