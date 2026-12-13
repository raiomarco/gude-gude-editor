"""A18. Estende o ensaio A17 da F100 somente no código servido ao Chromium."""
from pathlib import Path
import sys

t = Path(sys.argv[1])
s = (t/'a17.mjs').read_text()
s = s[:s.index('  for (const [pista,pontos]')]
def trocar(a,b):
    global s
    assert s.count(a) == 1, a
    s = s.replace(a,b)

trocar('window.mundos++; const sim = criarSimulacao(RAPIER,',
       'window.falhar(`montagem`); window.mundos++; const sim = criarSimulacao(RAPIER,')
trocar('    .replace("function desenharSimples', r'''    .replace(/(m\.default|rapier)\.init\(\)/, '(window.falhar("carga"), $&)')
    .replace("function desenharSimples''')
trocar('  window.mundos = 0;', '''  window.mundos = 0;
  window.falhas = 0;
  window.falhar = onde => {
    if (caso === onde && !window.falhas) {
      window.falhas++;
      throw Error("A18 " + onde);
    }
  };''')
trocar('      await esperar(() => !!testeDoEditor.sim);', '''      await esperar(() => testeDoEditor.erro);
      const falha = await p.evaluate(() => {
        const aviso = el("teste-situacao");
        const botao = [...aviso.querySelectorAll("button")].find(b => b.innerText.trim() === "Recomeçar");
        if (!botao?.checkVisibility() || testeDoEditor.sim) throw Error("Aviso inesperado");
        const info = {...situacao(), camera:{...testeDoEditor.cam}, falhas, texto:aviso.innerText};
        botao.click();
        return info;
      });
      assert.equal(falha.falhas, 1);
      assert.equal(falha.mundos, 0);
      assert(falha.texto.includes("A18 " + caso));
      await esperar(() => !!testeDoEditor.sim);''')
trocar('cenas.push({carga, ...primeira});','cenas.push({carga, falha, ...primeira});')
trocar('const browser = await chromium.launch', '''const software = process.argv[3] === "software";
const browser = await chromium.launch''')
trocar('args:["--ozone-platform=x11"', '''args:software ? ["--ozone-platform=x11","--enable-gpu","--use-gl=angle","--use-angle=swiftshader",
    "--enable-unsafe-swiftshader","--disable-accelerated-2d-canvas","--disable-gpu-rasterization"] : ["--ozone-platform=x11"''')
trocar('assert.match(gpu.auxAttributes.glRenderer,', '''assert.equal(gpu.featureStatus["2d_canvas"],software?"disabled_software":"enabled");
  assert.match(gpu.auxAttributes.glRenderer,software?/SwiftShader/:''')
s += '''  for (const dpr of [1,2]) for (const caso of ["carga","montagem"]) {
    const rodar = ref => cena(browser,ref,caso,"reta",[[2900,0]],dpr);
    const a = await rodar("b340a53"), aa = await rodar("b340a53");
    const anterior = await rodar("c12d046"), b = await rodar("7e6eb1d");
    assert.deepEqual(imagens(a),imagens(aa));
    assert.deepEqual(imagens(a),imagens(b));
    for (const x of [a,aa,b]) {
      assert.deepEqual(x[0].camera,x[0].falha.camera);
      assert.equal(x[0].mundos,1);
      for (const q of x) assert.deepEqual([q.bolinhas,q.erro,q.callbacks],[30,false,1]);
    }
    assert.notDeepEqual(anterior[0].camera,a[0].camera);
    assert.notEqual(anterior[0].rgba,a[0].rgba);
  }
} finally { await browser.close(); }
'''
(t/'a18.mjs').write_text(s)
