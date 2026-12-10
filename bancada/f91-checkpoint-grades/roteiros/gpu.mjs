import assert from "node:assert/strict";

const rotulos = ["Canvas:", "Compositing:", "OpenGL:", "Rasterization:", "WebGL:", "GL implementation parts", "GL_RENDERER"];
async function lerPerfil(pagina) {
  return pagina.evaluate(rotulos => {
    const valores = {};
    const percorrer = raiz => {
      for (const el of raiz.children) {
        const rotulo = el.textContent.trim();
        if (rotulos.includes(rotulo) && !(rotulo in valores)) {
          const vizinho = el.nextElementSibling;
          const valor = (vizinho?.textContent.trim() === ":" ? vizinho.nextElementSibling : vizinho)?.textContent.trim();
          if (valor !== undefined) valores[rotulo] = valor;
        }
        if (el.shadowRoot) percorrer(el.shadowRoot);
        percorrer(el);
      }
    };
    percorrer(document.body);
    return valores;
  }, rotulos);
}
export async function abrirPerfilSoftware(browser, swiftshader = false) {
  const pagina = await browser.newPage();
  await pagina.goto("chrome://gpu");
  for (let i = 0; i < 30; i++) {
    const valores = await lerPerfil(pagina);
    if (rotulos.slice(0, 5).every(rotulo => rotulo in valores) && (!swiftshader || valores.GL_RENDERER)) return pagina;
    await new Promise(ok => setTimeout(ok, 200));
  }
  throw Error("chrome://gpu incompleto: " + JSON.stringify(await lerPerfil(pagina)));
}

export async function conferirPerfilSoftware(pagina, swiftshader = false) {
  const perfil = await lerPerfil(pagina);
  for (const nome of ["Canvas:", "Rasterization:"]) {
    assert.match(perfil[nome], /^Software only/i);
  }
  if (swiftshader) assert.match(perfil.GL_RENDERER, /SwiftShader/i);
  else {
    assert.match(perfil["Compositing:"], /^Software only/i);
    for (const nome of ["OpenGL:", "WebGL:"]) assert.match(perfil[nome], /^Disabled/i);
    if (perfil["GL implementation parts"]) assert.match(perfil["GL implementation parts"], /gl=disabled/i);
    assert(!perfil.GL_RENDERER || /disabled|none|software/i.test(perfil.GL_RENDERER), perfil.GL_RENDERER);
  }
  return {renderer:perfil.GL_RENDERER || "OpenGL desativado", implementacao:perfil["GL implementation parts"] || perfil["OpenGL:"],
    canvas:perfil["Canvas:"], raster:perfil["Rasterization:"], composicao:perfil["Compositing:"]};
}

export async function conferirPerfilHeadless(cdp) {
  const {gpu} = await cdp.send("SystemInfo.getInfo");
  const renderer = gpu.auxAttributes.glRenderer;
  assert.equal(renderer, "Disabled");
  const {"2d_canvas":canvas, rasterization:raster, gpu_compositing:composicao} = gpu.featureStatus;
  assert.equal(canvas, "disabled_software");
  assert.equal(raster, "disabled_software");
  assert.equal(composicao, "disabled_software");
  return {renderer, canvas, raster, composicao};
}
