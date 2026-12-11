from pathlib import Path

pasta = Path(__file__).resolve().parent / "oficial/bancada/rodada-v2.9"
r5 = pasta / "pixels.mjs"
pagina = pasta / "pagina.mjs"

def trocar(fonte, antes, depois):
    assert fonte.count(antes) == 1, antes
    return fonte.replace(antes, depois)

s = pagina.read_text()
s = trocar(s, "  window.r5Pixels = tela => {",
    "  window.r5Cameras = new WeakMap();\n  window.r5Capturas = [];\n  window.r5Pixels = tela => {\n"
    "    window.r5Capturas.push(window.r5Cameras.get(tela) ?? null);")
pagina.write_text(s)

s = r5.read_text()
s = trocar(s, '  grupos = grupos.map(g => ({ ...g, nomes: ["integrada"] }));',
    '''  const custo = Number(process.env.F94_CUSTO);
  grupos = grupos.filter((g, i) => grupos.findIndex(h => h.cena === g.cena && h.gesto === g.gesto &&
    h.pista === g.pista && h.modo === g.modo) === i)
    .map(g => ({ ...g, custo: custo || g.custo, nomes: ["integrada"] }));''')
s = trocar(s, 'const f52 = await import("data:text/javascript;base64," + obter("57958d7", "bancada/worker-rtx/pagina.mjs").toString("base64"));',
    '''const fonteF52 = obter("57958d7", "bancada/worker-rtx/pagina.mjs").toString();
const f52 = await import("data:text/javascript;base64," + Buffer.from(fonteF52.replace(
  "quadros.push({ fase, i, ...amostra, rgba, estado,",
  "quadros.push({ fase, i, ...amostra, rgba, estado, cameraEfetiva: window.r5Cameras.get(tela),")).toString("base64"));''')
s = trocar(s, '    return codigo.replace("function quadro(agora = performance.now()) {",',
    '''    codigo = codigo.replace("ctx.setTransform(z, 0, 0, z, w / 2 - cam.x * z, h / 2 - cam.y * z);",
      "$&\\n  window.r5Cameras?.set(tela, [cam.x, cam.y, cam.zoom]);");
    return codigo.replace("function quadro(agora = performance.now()) {",''')
s = trocar(s, '  if (nome === "externo.js") {\n    return codigo.replace(',
    '''
  if (nome === "desenho.js") {
    return codigo.replace(/export function desenharQuadro\\([^\\n]+\\) \\{/, "$&\\n  window.r5Cameras?.set(ctx.canvas, [cam.x, cam.y, cam.zoom]);")
      .replace(/export function desenharPistaPequena\\([^\\n]+\\) \\{/, `$&
  const {x1, y1, x2, y2} = p.caixa;
  window.r5Cameras?.set(g.canvas, [(x1 + x2) / 2, (y1 + y2) / 2, Math.min((w - 2 * margem) / (x2 - x1), (h - 2 * margem) / (y2 - y1))]);`);
  }
  if (nome === "externo.js") {
    return codigo.replace("function desenharSimples(sim, fracao, dpr, agora, cam = teste.cam) {",
      "$&\\n  window.r5Cameras?.set(tela, [cam.x, cam.y, cam.zoom]);").replace(''')
s = trocar(s, '''    assert(resultado.length > 0);
    assert.deepEqual(erros, []);
    return resultado;''',
    '''    assert(resultado.length > 0);
    assert.deepEqual(erros, []);
    const cameras = await pagina.evaluate(() => window.r5Capturas);
    if (cena === "f52") {
      assert(resultado.every(q => q.cameraEfetiva?.every(Number.isFinite)));
    } else {
      assert(cameras.length > 0 && cameras.every(cam => cam?.every(Number.isFinite)), "Câmera da R5 ausente");
    }
    return { quadros: resultado, cameras };''')
s = trocar(s, '''        const a = await tomar("base", caso, worker);
        const aa = await tomar("base", caso, worker);
        const b = await tomar(nome, caso, worker);''',
    '''        const [ref, controle, alvo] = await Promise.all([
          tomar("base", caso, worker), tomar("base", caso, worker), tomar(nome, caso, worker),
        ]);
        assert.deepEqual(controle.cameras, ref.cameras, "Câmera efetiva da R5 divergiu no A/A");
        assert.deepEqual(alvo.cameras, ref.cameras, "Câmera efetiva da R5 divergiu na candidata");
        const a = ref.quadros, aa = controle.quadros, b = alvo.quadros;''')
s = trocar(s, '          const tomada = await tomar("base", caso, worker);',
    '''          const extraBase = await tomar("base", caso, worker);
          assert.deepEqual(extraBase.cameras, ref.cameras, "Câmera da tomada extra da R5 divergiu");
          const tomada = extraBase.quadros;''')
s = trocar(s, 'controles:controles.slice(0, 2).map(r=>r.map(imagem)), candidata:b.map(imagem)',
    'controles:controles.slice(0, 2).map(r=>r.map(imagem)), candidata:b.map(imagem), cameras:ref.cameras.length ? ref.cameras : a.map(q=>q.cameraEfetiva)')
r5.write_text(s)
