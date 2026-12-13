from pathlib import Path
import shutil
import sys

raiz = Path(sys.argv[1])
r5 = raiz / "bancada295/bancada/rodada-v2.9"
f85 = raiz / "f85/prova/f81/3d"

def trocar(s, a, b):
    assert s.count(a) == 1, a
    return s.replace(a, b)

for pasta in (r5, f85):
    for arquivo in ("cortes.mjs", "janela.mjs"):
        shutil.copyfile(Path(__file__).with_name(arquivo), pasta / arquivo)

p = r5 / "pixels-r6b2.mjs"
s = p.read_text()
s = 'import { habilitarCortes } from "./cortes.mjs";\nimport { miniaturas, maratona, provarV295 } from "./janela.mjs";\n' + s
inicio, fim = s.index("function transporteDeCortes("), s.index("function instrumentar(")
s = s[:inicio] + s[fim:]
s = trocar(s, 'pistasDeEvento.get(nome) ?? (comWorker && /^teste-(no-worker|worker)\\.js$/.test(nome)\n          ? transporteDeCortes(nome) : obter(versoes.get(id), nome));',
    'pistasDeEvento.get(nome) ?? obter(versoes.get(id), nome);')
s = trocar(s, 'if (nome === "editor.js") {', '''if (etapa === "pixel" && comWorker && /^teste-(no-worker|worker)\\.js$/.test(nome)) {
    codigo = habilitarCortes(nome, codigo).replaceAll("motor.adiantar();", "");
  }
  if (nome === "editor.js") {''')
s = trocar(s, 'window.f42Ed = { abrirDefinicao,', 'window.f42Ed = { cartaoDaPista, abrirDefinicao,')
s = trocar(s, 'const fisica = ["leituras-rapier", "montagem-editor", "reuso-editor", "avisos-indice"];\nconst editor = ["montagem-editor", "reuso-editor", "avisos-indice"];',
    'const fisica = ["desenho-cache", "diagnostico-testar", "worker-testar-a4"];\nconst editor = fisica;')
s = trocar(s, '  { cena: "f52", nomes: fisica, pista: "cima4", n: 1000, modo: "3d", queda: true, custo },',
    '  { cena: "f52", nomes: fisica, pista: "cima1", n: 200, modo: "3d", queda: true, custo },\n$&'
    .replace("$&", '  { cena: "f52", nomes: fisica, pista: "cima4", n: 1000, modo: "3d", queda: true, custo },'))
s = trocar(s, '  { cena: "editor", nomes: editor, gesto: "gerar", custo },', '''  ...["bumper-espelho", "portal-s", "parede-em-pedacos"].map(gesto => ({ cena: "sonda-v295", nomes: ["worker-testar-a4"], gesto, custo })),
  { cena: "desenho", nomes: ["desenho-cache"], custo },
  { cena: "evento", nomes: fisica, pista: "portal-e-encontro", custo },
  { cena: "evento", nomes: fisica, pista: "funil-com-pinos", custo },
  { cena: "editor", nomes: editor, gesto: "gerar", custo },''')
s = trocar(s, '  { cena: "editor", nomes: editor, gesto: "peca", custo },', '''  { cena: "editor", nomes: editor, gesto: "peca", custo },
  { cena: "editor", nomes: editor, gesto: "camera", custo },
  { cena: "editor", nomes: editor, gesto: "zoom", custo },
  { cena: "editor", nomes: editor, gesto: "selecionar", custo },
  { cena: "par-no-editor", nomes: editor, custo },''')
s = trocar(s, 'async function tomar(id, caso, worker = comWorker) {', '''async function tomar(id, caso) {
  const worker = etapa === "tempo" ? id === "worker-testar-a4" : comWorker && id !== "base";''')
s = trocar(s, 'instalarRAF: cena !== "f52" && cena !== "tempo-maratona"', 'instalarRAF: cena !== "f52" && cena !== "tempo-maratona"')
s = trocar(s, '      return await pagina.evaluate(medirMaratona, gesto);', '      return await pagina.evaluate(maratona, { perfil: gesto, worker });')
s = trocar(s, '    if (cena === "tempo-montagem")', '    if (cena === "miniaturas") return await pagina.evaluate(miniaturas, gesto);\n    if (cena === "tempo-montagem")')
s = trocar(s, '      .replaceAll("motor.adiantar();", comWorker ? "" : "motor.adiantar();")', '      .replaceAll("motor.adiantar();", comWorker && etapa === "pixel" ? "" : "motor.adiantar();")')
inicio, fim = s.index('  if (etapa === "jogo")'), s.index('  if (etapa === "tempo")')
s = s[:inicio] + '''  if (etapa === "miniaturas") {
    const provas = [];
    for (const id of ["base", "base", "desenho-cache"]) provas.push(await tomar(id, { cena: "miniaturas", gesto: "prova" }));
    assert.deepEqual(provas[2], provas[0]);
    assert.deepEqual(provas[1], provas[0]);
    anotar({ tipo: "miniaturas", provas });
  }
''' + s[fim:]
inicio, fim = s.index("    const ensaios = ["), s.index("    for (const [nome, cena, gesto]", s.index("    const ensaios = ["))
s = s[:inicio] + '''    const ensaios = [
      ["desenho-cache", "miniaturas", "miniatura"],
      ["desenho-cache", "miniaturas", "abertura"],
      ["desenho-cache", "miniaturas", "cartao"],
      ["worker-testar-a4", "tempo-maratona", rtx ? "A" : "B"],
    ];
''' + s[fim:]
s = trocar(s, '(!rtx && cena !== "tempo-maratona") || ', '')
s = trocar(s, 'intervaloReal: rtx ? 200 : 0', 'intervaloReal: 0')
(r5 / "pixels-r6b3.mjs").write_text(s)

p = r5 / "pagina.mjs"
s = p.read_text()
s = trocar(s, 'rgba: await window.r5Hash(tela), assinatura: F.assinatura(sim)', 'camera: { ...cam }, rgba: await window.r5Hash(tela), assinatura: F.assinatura(sim)')
s = trocar(s, '/3d/" + i, rgba:', '/3d/" + i, camera: { ...cam }, rgba:')
p.write_text(s)

p = f85 / "medir-r6b1.mjs"
s = 'import { habilitarCortes } from "./cortes.mjs";\n' + p.read_text()
s = trocar(s, '''        if (usarWorker && ["teste-no-worker.js", "teste-worker.js"].includes(arquivo)) {
          // Usa o transporte com cortes da bancada em ambos os braços.
          corpo = ler("130fb73", arquivo);
        }''', '''        if (usarWorker && ["teste-no-worker.js", "teste-worker.js"].includes(arquivo)) {
          corpo = habilitarCortes(arquivo, corpo.toString());
        }''')
s = trocar(s, 'const worker = usarWorker;', 'const worker = usarWorker && id !== "base";')
s = trocar(s, '&& !usarWorker) await esperaDeCarga;', '&& !worker) await esperaDeCarga;')
s = s.replace('assert(corpo.includes("motor.adiantar();"));', 'if (arquivo === "teste-no-worker.js") assert(corpo.includes("motor.adiantar();"));')
(f85 / "medir-r6b3.mjs").write_text(s)

p = f85 / "pagina-f85.mjs"
s = p.read_text()
s = trocar(s, 'f69.aoTestar(definicao, () => {})', 'f69.aoTestar(structuredClone(definicao), () => {})')
s = trocar(s, '  if (worker && (teste.pista.botoes?.length || teste.pista.portas?.length)) {\n    throw Error("O transporte de cortes da F85 só é usado em pistas sem botão e porta");\n  }\n', '')
p.write_text(s)

p = r5 / "pixels-r6b3.mjs"
s = p.read_text()
s = trocar(s, 'new Map(["portal-e-encontro", "funil-com-pinos"]', 'new Map(["portal-e-encontro", "funil-com-pinos", "bumper-e-caixa"]')
s = trocar(s, '      portasNaFisica: sim.portas.map', '''      velocidadeNaSonda: pedido.opcoes.r6Velocidade ? sim.bolinhas[0].corpo?.linvel().x : undefined,
      partesNaSonda: sim.pecas[pedido.opcoes.r6Parede]?.partes?.map(q => q.colisor.isEnabled()),
      portasNaFisica: sim.portas.map''')
s = trocar(s, 'sim.prova = m.prova;\\n  sim.portasNaFisica', 'sim.prova = m.prova;\\n  sim.velocidadeNaSonda = m.velocidadeNaSonda;\\n  sim.partesNaSonda = m.partesNaSonda;\\n  sim.portasNaFisica')
s = trocar(s, '    } else if (cena === "evento") {', '''    } else if (cena === "sonda-v295") {
      resultado = await pagina.evaluate(provarV295, { caso: gesto, worker, dpr });
    } else if (cena === "evento") {''')
p.write_text(s)

p = r5 / "janela.mjs"
s = p.read_text().replace('const velocidadeX = worker ? sim.velocidadeNaSonda : b.corpo?.linvel().x;',
                          'const velocidadeX = velocidade ? (worker ? sim.velocidadeNaSonda : b.corpo?.linvel().x) : undefined;')
p.write_text(s)

p = r5 / "pixels-r6b3.mjs"
s = p.read_text()
s = trocar(s, 'provarEvento, { ...caso, dpr, intervalo:', 'provarEvento, { ...caso, worker, dpr, intervalo:')
s = trocar(s, 'provarDesenho, { dpr, intervalo:', 'provarDesenho, { worker, dpr, intervalo:')
p.write_text(s)

p = r5 / "pagina.mjs"
s = p.read_text()
inicio = s.index("export async function provarEvento")
base, eventos = s[:inicio], s[inicio:]
ajuda = '''export async function motorDaFita(worker, pista, quantas, F) {
  const opcoes = { quantas, semente: 123456789 };
  if (worker) {
    const { abrirMotorDoTeste } = await import("./teste-no-worker.js");
    const motor = abrirMotorDoTeste(pista, opcoes, () => {});
    await motor.pronto;
    for (const b of motor.sim.bolinhas) b.skin = 1 + (b.id % 5);
    return {
      sim: motor.sim,
      largar: () => motor.largar(),
      passo: async () => {
        const espera = motor.avancar();
        if (espera && !await espera) throw Error("O Worker da fita de desenho interrompeu um passo");
      },
      assinatura: () => motor.sim.prova,
      liberar: () => motor.fechar(),
    };
  }
  const { default: R } = await import("./rapier2d-compat-0.14.0.es.js");
  await R.init();
  const sim = F.criarSimulacao(R, pista, opcoes);
  for (const b of sim.bolinhas) b.skin = 1 + (b.id % 5);
  return { sim, largar: () => F.largar(sim), passo: () => F.passo(sim),
    assinatura: () => F.assinatura(sim), liberar: () => F.liberar(sim) };
}

'''
eventos = trocar(eventos, 'provarEvento({ pista: id, dpr, intervalo })', 'provarEvento({ pista: id, worker, dpr, intervalo })')
eventos = trocar(eventos, 'provarDesenho({ dpr, intervalo })', 'provarDesenho({ worker, dpr, intervalo })')
rapier = '  const { default: R } = await import("./rapier2d-compat-0.14.0.es.js");\n  await R.init();\n'
assert eventos.count(rapier) == 2
eventos = eventos.replace(rapier, "")
eventos = trocar(eventos, '  const sim = F.criarSimulacao(R, pista, { quantas: 200, semente: 123456789 });',
    '  const motor = await motorDaFita(worker, pista, 200, F), { sim } = motor;')
eventos = trocar(eventos, '    const sim = F.criarSimulacao(R, pista, { quantas: 30, semente: 123456789 });',
    '    const motor = await motorDaFita(worker, pista, 30, F), { sim } = motor;')
for antes, depois, qtd in (
    ("F.largar(sim);", "await motor.largar();", 2),
    ("F.passo(sim);", "await motor.passo();", 3),
    ("F.assinatura(sim)", "motor.assinatura()", 1),
    ("F.liberar(sim);", "motor.liberar();", 2),
):
    assert eventos.count(antes) == qtd, antes
    eventos = eventos.replace(antes, depois)
eventos = trocar(eventos, 'export async function provarEvento({ pista: id, worker, dpr, intervalo }) {',
    'export async function provarEvento({ pista: id, worker, dpr, intervalo }) {\n  const { motorDaFita } = await import("./pagina.mjs");')
eventos = trocar(eventos, 'export async function provarDesenho({ worker, dpr, intervalo }) {',
    'export async function provarDesenho({ worker, dpr, intervalo }) {\n  const { motorDaFita } = await import("./pagina.mjs");')
p.write_text(base + ajuda + eventos)

p = r5 / "pixels-r6b3.mjs"
s = p.read_text()
localizar = '''    await pagina.goto(url + "/" + id + "/index.html" + (worker ? "?worker=1" : ""));
    await pagina.evaluate(async () => {'''
s = trocar(s, localizar, '''    const endereco = url + "/" + id + "/index.html" + (worker ? "?worker=1" : "");
    for (let tentativa = 1; ; tentativa++) {
      try {
        await pagina.goto(endereco);
        await pagina.waitForFunction(() => window.f46 && window.testeDoEditor, undefined, { polling: 20, timeout: 15000 });
        break;
      } catch (erro) {
        if (tentativa === 2) throw Error("O Testar não carregou em " + id + "/" + cena + ": " + erros.join(" "), { cause: erro });
        anotar({ tipo: "repeticao", id, cena, erros: [...erros] });
        erros.length = 0;
      }
    }
    await pagina.evaluate(async () => {''')
p.write_text(s)

p = f85 / "medir-r6b3.mjs"
s = p.read_text()
s = trocar(s, 'arquivo === "camera.mjs" ? readFileSync', '''arquivo === "portal-bumper-v295.json" ? readFileSync(process.env.R6B3_PISTA_V295) :
          arquivo === "camera.mjs" ? readFileSync''')
s = trocar(s, 'for (const [w, h] of tamanhos) for (const pista of ["cima4", "tudo-caro"]) {',
    '''const pistasDaProva = ["cima4", "tudo-caro"];
if (alvos["worker-testar-a4"] && process.env.R6B3_PISTA_V295) pistasDaProva.push("portal-bumper-v295");
for (const [w, h] of tamanhos) for (const pista of pistasDaProva) {''')
s = trocar(s, 'const nomes = Object.keys(alvos).filter(nome => !bloqueadas.has(nome));',
    '''const nomes = Object.keys(alvos).filter(nome => !bloqueadas.has(nome) &&
    (caso.pista !== "portal-bumper-v295" || nome === "worker-testar-a4"));''')
p.write_text(s)

p = f85 / "pagina-f85.mjs"
s = p.read_text()
s = trocar(s, 'await fetch("/apoio/pistas-estresse/tudo-caro.json")', '''await fetch(pista === "portal-bumper-v295" ?
      "/apoio/portal-bumper-v295.json" : "/apoio/pistas-estresse/tudo-caro.json")''')
s = trocar(s, '  f69.verPistaToda();', '''  if (pista === "portal-bumper-v295") {
    const p = teste.pista, [portal] = p.portais;
    const { entrada } = p.blocos.find(b => b.id === portal.bloco);
    const comprimento = Math.hypot(portal.centro[0] - entrada.p[0], portal.centro[1] - entrada.p[1]);
    const parede = p.paredes.some(([x1, y1, x2, y2]) => Math.hypot(x2 - x1, y2 - y1) >= 900);
    if (p.jogo !== "2.95" || comprimento !== 710 || p.bumpers.length !== 1 || !parede) {
      throw Error("A pista dos seis cortes não montou o portal em S, o bumper e a parede longa");
    }
  }
  f69.verPistaToda();''')
p.write_text(s)

p = r5 / "pixels-r6b3.mjs"
s = p.read_text()
s = trocar(s, 'const dado = nome === "r5-editor.mjs" ? f60 :', '''const dado = nome === "pagina.mjs" ? readFileSync(new URL("./pagina.mjs", import.meta.url)) :
        nome === "r5-editor.mjs" ? f60 :''')
s = trocar(s, '  for (const { nomes, ...caso } of etapa !== "pixel" ? [] : grupos) {', '''  const anteriores = process.env.R6B3_CONTINUAR ?
    readFileSync(process.env.R6B3_CONTINUAR, "utf8").trim().split("\\n").filter(Boolean).map(linha => JSON.parse(linha)) : [];
  for (const { nomes, ...caso } of etapa !== "pixel" ? [] : grupos) {''')
s = trocar(s, '    if (!candidatas.some(n => !bloqueadas.has(n))) continue;', '''    const coresDaFita = cenaComCores(caso);
    const feitas = anteriores.filter(r => r.caso === campo && r.tipo === "prova" &&
      (!coresDaFita || r.coresDaFita) && !r.estados.length && !r.rgba.length && candidatas.includes(r.nome));
    if (feitas.length) {
      for (const r of anteriores.filter(r => r.caso === campo && r.tipo.startsWith("controle"))) anotar(r);
      for (const r of feitas) anotar(r);
    }
    const restantes = candidatas.filter(nome => !feitas.some(r => r.nome === nome));
    if (!restantes.some(n => !bloqueadas.has(n))) continue;''')
s = trocar(s, '        nomes: candidatas,', '        nomes: restantes,')
p.write_text(s)

p = r5 / "pixels-r6b3.mjs"
s = p.read_text()
s = trocar(s, '      resultado = await pagina.evaluate(provarV295, { caso: gesto, worker, dpr });',
    '''      resultado = await pagina.evaluate(provarV295, { caso: gesto, worker, dpr });
      anotar({ tipo: "sonda-v295", id, motorWorker: worker, sonda: gesto,
        partes: resultado.filter(q => q.passo === 3 || q.passo === 4).flatMap(q => q.partes ? [q.partes] : []),
        velocidadesX: resultado.flatMap(q => q.velocidadeX === undefined ? [] : [[q.passo, q.velocidadeX]]),
        portal: resultado.filter(q => q.portal).map(q => [q.passo, q.azul, q.portal]) });''')
p.write_text(s)

p = f85 / "pagina-f85.mjs"
s = p.read_text()
s = trocar(s, '  if (espalhar) f69.lugares = p => Q.lugaresEspalhados(F, p, 1000);',
    '''  const quantas = pista === "portal-bumper-v295" ? 200 : 1000;
  if (espalhar) f69.lugares = p => Q.lugaresEspalhados(F, p, quantas);''')
s = trocar(s, '$("teste-quantas").value = 1000;', '$("teste-quantas").value = quantas;')
s = trocar(s, 'teste.sim.bolinhas.length !== 1000', 'teste.sim.bolinhas.length !== quantas')
s = trocar(s, 'B.montarPista(definicao, { quantas: 1000 })', 'B.montarPista(definicao, { quantas })')
p.write_text(s)

p = r5 / "pixels-r6b3.mjs"
s = p.read_text()
s = trocar(s, 'const imagem = quadro =>', 'const cenaComCores = ({ cena }) => cena === "desenho" || cena === "evento";\nconst imagem = quadro =>')
s = trocar(s, 'anotar({ tipo: "perfil", base: orig,', 'anotar({ tipo: "perfil", coresDaFita: true, base: orig,')
s = trocar(s, 'emitir: dados => anotar({ caso: campo, ...dados }),', 'emitir: dados => anotar({ caso: campo, coresDaFita, ...dados }),')
p.write_text(s)

for pasta in (r5, f85):
    p = pasta / "comparar-imagem.mjs"
    s = p.read_text()
    s = trocar(s, "    if (!estados.length && rtx) {", '''    if (ausentes().length || estados.length) {
      emitir({ tipo: "investigacao", nome, estados, controles, aberturas,
        ausentes: ausentes().map(i => [i, alvo[i]?.hash, [...(hashes[i] ?? [])]]) });
    }
    if (!estados.length && rtx && process.env.R6B3_SONDA_VARIANTES !== "1") {''')
    p.write_text(s)

p = r5 / "pixels-r6b3.mjs"
s = p.read_text()
s = trocar(s, 'worker, intervaloReal: 0', 'worker, intervaloReal: rtx ? Number(process.env.R6B3_INTERVALO_RTX ?? 0) : 0')
p.write_text(s)

p = r5 / "pixels-r6b3.mjs"
s = p.read_text()
s = trocar(s, 'const orig = process.env.R6B1_BASE;', '''const orig = process.env.R6B1_BASE;
const baseComWorker = process.env.R6B3_CONTROLE_WORKER === "1";
const limiteF52 = process.env.R6B3_QUADRO_FINAL === undefined ? null : Number(process.env.R6B3_QUADRO_FINAL);''')
s = trocar(s, 'comWorker && id !== "base";', 'comWorker && (id !== "base" || baseComWorker);')
s = trocar(s, '.replace("aoTestar(definicao, () => {})", "aoTestar(structuredClone(definicao), () => {})"))',
    '''.replace("aoTestar(definicao, () => {})", "aoTestar(structuredClone(definicao), () => {})")
    .replace("debug, intervaloReal })", "debug, intervaloReal, limiteF52 })")
    .replace("  const quadros = [], passos", "  const fimDaSonda = Symbol();\\n  const quadros = [], passos")
    .replace("    if (intervaloReal) await", "    if (limiteF52 != null && quadros.length === limiteF52 + 1) throw fimDaSonda;\\n    if (intervaloReal) await")
    .replace("  await abrir();\\n  const aberta", "  try {\\n  await abrir();\\n  const aberta")
    .replace("  return { quadros, cortes, esperas:", "  } catch (e) { if (e !== fimDaSonda) throw e; }\\n  return { quadros, cortes, esperas:"))''')
s = trocar(s, 'worker, intervaloReal: rtx ?', 'worker, limiteF52, intervaloReal: rtx ?')
s = trocar(s, 'if (worker && caso.queda) assert(fita.cortes', 'if (worker && caso.queda && limiteF52 === null) assert(fita.cortes')
s = trocar(s, 'anotar({ tipo: "perfil", coresDaFita: true, base: orig,', 'anotar({ tipo: "perfil", coresDaFita: true, base: orig, baseComWorker,')
s = trocar(s, '  if (etapa === "miniaturas") {', '''  if (process.env.R6B3_AMOSTRAS_BASE) {
    assert(limiteF52 !== null);
    const c = grupos.find(caso => caso.cena === "f52" && caso.pista === "cima4");
    const total = Number(process.env.R6B3_AMOSTRAS_BASE);
    const alvo = process.env.R6B3_HASH_ALVO;
    let repetiu = 0;
    for (let i = 1; i <= total; i++) {
      const quadros = await tomar("base", c);
      assert.equal(quadros.length, limiteF52 + 1);
      const quadro = quadros[limiteF52];
      if (quadro.rgba === alvo) repetiu++;
      anotar({ tipo: "controle-quadro", tomada: i, indice: limiteF52,
        quadro: { ...quadro }, prefixo: quadros.map(q => q.rgba), repetiu });
    }
    anotar({ tipo: "variantes-quadro", indice: limiteF52, alvo, tomadas: total, repetiu });
  }
  if (etapa === "miniaturas") {''')
s = trocar(s, '  for (const { nomes, ...caso } of etapa !== "pixel" ? [] : grupos)', '  for (const { nomes, ...caso } of etapa !== "pixel" || process.env.R6B3_AMOSTRAS_BASE ? [] : grupos)')
p.write_text(s)

p = r5 / "pixels-r6b3.mjs"
s = p.read_text()
s = trocar(s, 'const limiteF52 =', 'const intervaloRTX = rtx ? Number(process.env.R6B3_INTERVALO_RTX ?? 200) : 0;\nconst limiteF52 =')
s = trocar(s, 'intervaloReal: rtx ? Number(process.env.R6B3_INTERVALO_RTX ?? 0) : 0', 'intervaloReal: intervaloRTX')
s = trocar(s, 'coresDaFita: true, base: orig, baseComWorker,', 'coresDaFita: true, base: orig, baseComWorker, intervaloRTX,')
s = trocar(s, '    const coresDaFita = cenaComCores(caso);',
    '    const coresDaFita = cenaComCores(caso);\n    const intervaloReal = caso.cena === "f52" ? intervaloRTX : undefined;')
s = trocar(s, '(!coresDaFita || r.coresDaFita) && !r.estados.length', '''(!coresDaFita || r.coresDaFita) &&
      (caso.cena !== "f52" || (r.intervaloReal ?? 0) === intervaloReal) && !r.estados.length''')
s = trocar(s, 'anotar({ caso: campo, coresDaFita, ...dados })', 'anotar({ caso: campo, coresDaFita, intervaloReal, ...dados })')
p.write_text(s)
