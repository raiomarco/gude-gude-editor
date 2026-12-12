from pathlib import Path
import shutil
import subprocess
import sys

raiz = Path(sys.argv[1])
roteiros = Path(__file__).resolve().parent
anterior = roteiros.parent.parent / "r6b1/roteiros"
r5 = raiz / "bancada295/bancada/rodada-v2.9"
subprocess.run([sys.executable, "-I", str(anterior / "preparar-imagem.py"), str(raiz)], check=True)

def trocar(texto, velho, novo):
    assert texto.count(velho) == 1, velho
    return texto.replace(velho, novo)

pixels = (r5 / "pixels-r6b1.mjs").read_text()
pixels = 'import { abrirEMontar, medirMaratona, provarJogo } from "./janela-r6b2.mjs";\n' + pixels
pixels = trocar(pixels, '''      "fase, i, ...amostra, rgba,", "fase, i, ...amostra, camera: { ...window.f46.camera }, rgba,")).toString("base64"));''',
    '''      "fase, i, ...amostra, rgba,", "fase, i, ...amostra, camera: { ...window.f46.camera }, rgba,")
    .replace("aoTestar(definicao, () => {})", "aoTestar(structuredClone(definicao), () => {})")).toString("base64"));''')
pixels = trocar(pixels, 'const orig = execFileSync("git", ["rev-parse", "b340a53"], { encoding: "utf8" }).trim();', '''
const comWorker = process.env.R6B1_WORKER === "1";
const orig = process.env.R6B1_BASE;
const refs = new Map(JSON.parse(process.env.R6B1_REFS));
''')
inicio = pixels.index("const fisica =")
fim = pixels.index("const ativas =", inicio)
pixels = pixels[:inicio] + '''const fisica = ["leituras-rapier", "montagem-editor", "reuso-editor", "avisos-indice"];
const editor = ["montagem-editor", "reuso-editor", "avisos-indice"];
const grupos = [2, 9].filter(custo => custo === Number(process.env.F84_CUSTO)).flatMap(custo => [
  { cena: "portas", nomes: fisica, modo: "3d", custo },
  { cena: "portas", nomes: fisica, modo: "simples", custo },
  { cena: "abertura", nomes: fisica, pista: "cima4", custo },
  { cena: "f52", nomes: fisica, pista: "cima1", n: 200, modo: "simples", queda: true, custo },
  { cena: "f52", nomes: fisica, pista: "cima4", n: 1000, modo: "3d", queda: true, custo },
  { cena: "editor", nomes: editor, gesto: "gerar", custo },
  { cena: "editor", nomes: editor, gesto: "colar", custo },
  { cena: "editor", nomes: editor, gesto: "peca", custo },
]);
const versoes = new Map([["base", orig], ...refs]);
''' + pixels[fim:]
pixels = trocar(pixels, 'const anotar = r => console.log(JSON.stringify({ perfil, dpr, ...r }));',
    'const anotar = r => console.log(JSON.stringify({ perfil, dpr, worker: comWorker, custo: Number(process.env.F84_CUSTO), ...r }));')
pixels = trocar(pixels, 'async function tomar(id, caso, worker = false)', 'async function tomar(id, caso, worker = comWorker)')
pixels = trocar(pixels, '''        pistasDeEvento.get(nome) ?? obter(versoes.get(id), nome);''',
    '''        pistasDeEvento.get(nome) ?? (comWorker && /^teste-(no-worker|worker)\\.js$/.test(nome)
          ? transporteDeCortes(nome) : obter(versoes.get(id), nome));''')
pixels = trocar(pixels, 'function instrumentar(nome, codigo) {', '''function transporteDeCortes(nome) {
  let fonte = obter("130fb73", nome).toString();
  const a4 = obter("6b9c0c9", nome).toString();
  const entre = (texto, inicio, fim) => texto.slice(texto.indexOf(inicio), texto.indexOf(fim, texto.indexOf(inicio)));
  if (nome === "teste-worker.js") {
    fonte = fonte.replace("sim.caixas.length + sim.bumpers.length;", "sim.caixas.length + sim.bumpers.length + sim.botoes.length + 4 * sim.portas.length;");
    fonte = fonte.replace("  for (const lista of Object.keys(enviados))", entre(a4, "  for (const b of sim.botoes)", "  for (const lista of Object.keys(enviados))")
      + "  for (const lista of Object.keys(enviados))");
    fonte = fonte.replace('["rotores", "caixas", "bumpers"]', '["rotores", "caixas", "bumpers", "botoes", "portas"]');
  } else {
    fonte = fonte.replace("sim.caixas.length - sim.bumpers.length)", "sim.caixas.length - sim.bumpers.length - sim.botoes.length - 4 * sim.portas.length)");
    fonte = fonte.replace("  for (const { id, voo", entre(a4, "  for (const b of sim.botoes)", "  for (const { id, voo") + "  for (const { id, voo");
    fonte = fonte.replace("    bumpers: (pista.bumpers || []).map(() => ({ batida: 0 })),",
      "$&\\n" + entre(a4, "    botoes: (pista.botoes", "  };").trimEnd());
    fonte = fonte.replace('["rotores", "caixas", "bumpers"]', '["rotores", "caixas", "bumpers", "botoes", "portas"]');
  }
  return fonte;
}

function instrumentar(nome, codigo) {''')
pixels = trocar(pixels, '''      + `\\nwindow.f42Ed = { abrirDefinicao,''', '''      + `\\nwindow.f42Ed = { abrirDefinicao, abrirEditor, testar, gerarCodigo, quadro,''')
pixels = trocar(pixels, '''      .replace(/^( +)desenharQuadro\\(teste''', '''      .replace("if (sim.largou || !noCheckpoint()) passo(sim);", etapa !== "tempo" ?
        "if (sim.largou || !noCheckpoint()) passo(sim);" : `if (sim.largou || !noCheckpoint()) {
        const inicio = performance.now();
        passo(sim);
        window.f46.temposDePasso?.push(performance.now() - inicio);
      }`)
      .replace(/^( +)desenharQuadro\\(teste''')
pixels = trocar(pixels, '''      .replace(/(\\s+)(desenharQuadro\\(teste\\.desenho, ctx, teste\\.cam,)/g,
        "$1window.f46.camera = { ...teste.cam };$1$2")
      .replace(/^(function desenharSimples\\([^\\n]+\\) \\{)$/m, "$1\\n  window.f46.camera = { ...teste.cam };")''',
    '''      .replace(/(\\s+)(desenharQuadro\\(teste\\.desenho, ctx, )(cam|teste\\.cam)(,)/g,
        "$1window.f46.camera = { ...$3 };$1$2$3$4")
      .replace(/^(function desenharSimples\\([^\\n]+\\) \\{)$/m, (linha, assinatura) =>
        assinatura + "\\n  window.f46.camera = { ..." + (assinatura.includes(", cam") ? "cam" : "teste.cam") + " };")
      .replaceAll("motor.adiantar();", comWorker ? "" : "motor.adiantar();")
      .replace("  recomecar();\\n  return null;", "  if (!window.f46.somenteMontagem) recomecar();\\n  return null;")''')
pixels = trocar(pixels, '      if (worker && caso.queda) assert(fita.recuos > 0, "Corte não recuou a previsão do Worker");',
    '      if (worker && caso.queda) assert(fita.cortes > 0, "A fita não cortou com o Worker");')
pixels = trocar(pixels, '''    if (cena === "f52") await pagina.addInitScript(f52.instalarRelogio, true);
    await pagina.addInitScript(relogio, { custo, instalarRAF: cena !== "f52" && cena !== "tempo-worker" });''', '''    if (cena === "f52") await pagina.addInitScript(f52.instalarRelogio, true);
    if (cena === "jogo-salvar") await pagina.route("**/marca.js", rota => rota.fulfill({
      contentType: "text/javascript", body: "globalThis.EDITOR_EXTERNO = false;",
    }));
    await pagina.addInitScript(relogio, { custo, instalarRAF: cena !== "f52" && cena !== "tempo-maratona" });''')
pixels = trocar(pixels, '''    await pagina.goto(url + "/" + id + "/index.html"''', '''    if (cena === "jogo-salvar") await pagina.route("**/corrida/pistas", async rota => {
      const pedido = rota.request().method() === "POST" ? rota.request().postDataJSON() : null;
      if (pedido?.acao === "salvar") {
        if (pedido.pista.jogo !== gesto) return rota.fulfill({ json: { ok: false, erro: "Versão alterada" } });
        await rota.fulfill({ json: { ok: true, pista: { ...pedido.pista, id: 73 } } });
      } else await rota.fulfill({ json: { ok: true, pode_editar: true, pistas: [] } });
    });
    await pagina.goto(url + "/" + id + "/index.html"''')
pixels = trocar(pixels, '''    if (cena === "tempo-editor") {''', '''    if (etapa !== "pixel") await pagina.bringToFront();
    if (cena === "jogo" || cena === "jogo-salvar") return await pagina.evaluate(provarJogo, { versao: gesto, salvar: cena === "jogo-salvar" });
    if (cena === "tempo-montagem") return await pagina.evaluate(abrirEMontar, gesto);
    if (cena === "tempo-maratona") {
      const cdp = await pagina.context().newCDPSession(pagina);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      return await pagina.evaluate(medirMaratona, gesto);
    }
    if (cena === "tempo-editor") {''')
pixels = trocar(pixels, '''    liberarCarga();
    await pagina.close();''', '''    await pagina.context().unrouteAll({ behavior: "ignoreErrors" });
    liberarCarga();
    await pagina.context().close();''')
pixels = trocar(pixels, '''  if (etapa === "tempo") {
    const ensaios = [''', '''  if (etapa === "jogo") {
    let falhou = false;
    provaJogo: for (const gesto of ["2.9", "2.95"]) for (const cena of ["jogo", "jogo-salvar"]) {
      try {
        const a = await tomar("base", { cena, gesto }).catch(erro => { throw Error("Falha no controle da base", { cause: erro }); });
        const b = await tomar("reuso-editor", { cena, gesto });
        assert.deepEqual(b, a);
        anotar({ tipo: "jogo", gesto, cena, ...b });
      } catch (erro) {
        if (erro.name === "AssertionError" || /DIFERENTE/.test(erro.message)) {
          anotar({ tipo: "igualdade-jogo", gesto, cena, erro: erro.stack });
          falhou = true;
          break provaJogo;
        }
        throw erro;
      }
    }
    if (falhou) process.exitCode = 1;
  }
  if (etapa === "tempo") {
    const ensaios = [''')
inicio = pixels.index("    const ensaios = [")
fim = pixels.index("    for (const [nome, cena, gesto]", inicio)
pixels = pixels[:inicio] + '''    const ensaios = [
      ["leituras-rapier", "tempo-maratona", rtx ? "A" : "B"],
      ["montagem-editor", "tempo-montagem", "montar"],
      ["montagem-editor", "tempo-montagem", "abrir"],
      ["reuso-editor", "tempo-montagem", "montar"],
      ["reuso-editor", "tempo-montagem", "abrir"],
      ["reuso-editor", "tempo-montagem", "testar"],
    ];
''' + pixels[fim:]
pixels = trocar(pixels, 'if (!new RegExp(filtro).test(nome)) continue;',
    'if (!ativas.has(nome) || (!rtx && cena !== "tempo-maratona") || !new RegExp(filtro).test(nome)) continue;')
pixels = trocar(pixels, 'par <= 3', 'par <= 5')
pixels = trocar(pixels, 'par === 2 ?', 'par % 2 === 0 ?')
pixels = trocar(pixels, 'anotar({ tipo: "tempo", nome, par, resultados', 'anotar({ tipo: "tempo", nome, cena, gesto, par, resultados')
pixels = trocar(pixels, 'anotar({ tipo: "erro-tempo", nome, par, erro: e.stack });',
    'anotar({ tipo: "erro-tempo", nome, cena, gesto, par, erro: e.stack });\n          process.exitCode = 1;')
pixels = trocar(pixels, 'etapa === "tempo" ? [] : grupos', 'etapa !== "pixel" ? [] : grupos')
(r5 / "pixels-r6b2.mjs").write_text(pixels)
shutil.copyfile(roteiros / "janela-r6b2.mjs", r5 / "janela-r6b2.mjs")
pagina = r5 / "pagina.mjs"
s = trocar(pagina.read_text(), "        motor.adiantar();\n", "")
pagina.write_text(s)

f85 = raiz / "f85/prova/f81/3d"
for pasta in (r5, f85):
    p = pasta / "comparar-imagem.mjs"
    s = p.read_text()
    s = trocar(s, """      if (hashes.some(h => h.size > 1) && faltam().length) {
        for (let i = 0; i < 30 && faltam().length; i++) await repetir();
      }""", """      if (faltam().length) {
        const soAbertura = tomarAbertura && faltam().every(i => i === 0);
        for (let i = 0; i < 30; i++) {
          if (soAbertura) await registrarAbertura();
          else registrar(await tomar("base"));
        }
      }""")
    p.write_text(s)
