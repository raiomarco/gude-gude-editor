"""Prepara o executor F29 a partir do roteiro imutável da A7."""
from pathlib import Path
import sys

pasta = Path(sys.argv[1]) / "bancada/janela/a7"


def editar(nome, trocas):
    arq = pasta / nome
    fonte = arq.read_text()
    for antes, depois in trocas:
        if fonte.count(antes) != 1:
            raise ValueError(f"Trecho inesperado em {nome}: {antes!r}")
        fonte = fonte.replace(antes, depois)
    arq.write_text(fonte)


editar("chromium.sh", [
    ("gude-a7-chromium", "gude-f29-chromium"),
    ("12-13,16-19", "4-11"),
])
editar("partes.mjs", [
    ('["desenharRotor", "efeitos"],',
     '["desenharRotor", "rotores"], ["desenharPouso", "pousos"], ["desenharCanhao", "corposCanhoes"],'),
])
editar("pagina.mjs", [
    ("if (prova && [1, 5, 13, 21, quantos].includes(quadro + 1))", "if (prova)"),
    ('id === "portal-e-encontro"', '["portal-e-encontro", "canhoes-cruzados", "funil-com-pinos", "apocalipse"].includes(id)'),
    ('  if (caso.camera === "arrasto") {\n    teste.cam.x += i * 21;',
     '''  if (caso.camera === "borda") {
    const [x, y, r] = pista.postes[Math.floor(pista.postes.length / 2)];
    const { poste, lateral, camera } = D.VISUAL_PADRAO;
    const lado = (i % 8 - 3) * 1.5 / (pose.zoom * caso.dpr), sentido = i < 16 ? 1 : -1;
    teste.cam.x = x - lateral * poste;
    teste.cam.y = y - camera * poste;
    if (i % 16 < 8) teste.cam.x += sentido * (innerWidth / 2 / pose.zoom + r + 1 + lado);
    else teste.cam.y += sentido * (innerHeight / 2 / pose.zoom + r + 1 + lado);
  } else if (caso.camera === "arrasto") {
    teste.cam.x += i * 21;'''),
    ('  const viva = sim.bolinhas.find(b => b.viva);',
     '''  let disparada;
  if (!c.queda && c.pista === "canhoes-cruzados") {
    while (!(disparada = sim.bolinhas.find(b => b.voo?.canhao)) && sim.passos < 2400) F.passo(sim);
    if (!disparada) throw Error("A prova não chegou ao disparo dos canhões cruzados");
  }
  const viva = disparada ?? sim.bolinhas.find(b => b.viva);'''),
    ('  let anterior = await raf();', '  let anterior = await raf(), quadrosComTiro = 0, quadrosComTremor = 0;'),
    ('    if (prova) hashes.push(await pixels());',
     '''    if (prova) {
      hashes.push(await pixels());
      quadrosComTiro += Number(sim.bolinhas.some(b => b.voo?.canhao));
      quadrosComTremor += Number(Boolean(queda?.tremendo.length));
    }'''),
    ('...(prova && { hashes })', '...(prova && { hashes, quadrosComTiro, quadrosComTremor })'),
])
editar("medir.mjs", [
    ("import { gzipSync }", "import { resolve } from \"node:path\";\nimport { gzipSync }"),
    ('alvo: { type: "string", default: "5a789e8" }', 'postes: { type: "string" }, canhoes: { type: "string" },'
     ' juntos: { type: "string" }, suplementar: { type: "boolean" }'),
    ('const revisoes = { base: "0741412", alvo: op.alvo };',
     'const revisoes = { base: "0741412", ...op.postes && { postes: op.postes },'
     ' ...op.canhoes && { canhoes: op.canhoes }, ...op.juntos && { juntos: op.juntos } };\nconst repo = resolve(process.env.F29_REPO);'),
    ('["base", "alvo", "ambos"].includes(op.lados)', '["ambos", ...Object.keys(revisoes)].includes(op.lados)'),
    ('"Use --lados base|alvo|ambos"', '"Use --lados base|postes|canhoes|juntos|ambos"'),
    ('(base|alvo)', '(base|postes|canhoes|juntos)'),
    ('cwd: raiz', 'cwd: repo'),
    ('const pistas = op.portal ? ["portal-e-encontro"] : ["cima4", "cima1", "tudo-caro"];',
     'const pistas = op.suplementar ? ["canhoes-cruzados", "funil-com-pinos", "apocalipse"] : ["cima4", "tudo-caro"];'),
    (' && !(op.portal && queda)', ''),
    ('["toda", "perto", "arrasto", "zoom"]', '["toda", "perto", "arrasto", "zoom", ...(op.prova ? ["borda"] : [])]'),
    ('headless: false', 'headless: Boolean(op.prova)'),
    (
        '  assert(gpu.featureStatus.gpu_compositing', '  if (!op.prova) assert(gpu.featureStatus.gpu_compositing'),
    ('      const ordem = (r + i) % 2 ? lados.toReversed() : lados;',
     '      const ordem = (r + i) % 2 ? lados.toReversed() : lados;\n'
     '      const provas = new Map();\n      let controleDaTomada;'),
    ('''          const controle = await abrir(lado, caso.dpr);
          try {
            await preparar(controle, true);
            const vivo = await chamar(controle, "medir", Number(op.quadros), false, true);
            await p.bringToFront();
            await preparar(p, false);
            const replay = await chamar(p, "medir", Number(op.quadros), false, true);
            assert.deepEqual(replay.hashes, vivo.hashes, caso.id + "/" + lado);
            assert.equal(replay.assinatura, vivo.assinatura);
            emitir({ ...caso, lado, r, prova: replay.hashes, assinatura: replay.assinatura });
            await chamar(p, "liberar");
          } finally { await controle.close(); }''', '''          const estado = await preparar(p, false);
          const replay = await chamar(p, "medir", Number(op.quadros), false, true);
          provas.set(lado, replay.hashes);
          emitir({ ...caso, lado, r, prova: replay.hashes, assinatura: replay.assinatura, estado,
            quadrosComTiro: replay.quadrosComTiro, quadrosComTremor: replay.quadrosComTremor });
          await chamar(p, "liberar");'''),
    ('        emitir({ ...caso, lado, r, carga1min', '''        const controle = { estado, assinatura: dados.assinatura, cortes: dados.cortes, vivas: dados.vivas };
        if (controleDaTomada) assert.deepEqual(controle, controleDaTomada, caso.id);
        controleDaTomada = controle;
        emitir({ ...caso, lado, r, carga1min'''),
    ('        await chamar(p, "liberar");\n      }\n    }',
     '''        await chamar(p, "liberar");
      }
      for (const [lado, hashes] of provas) {
        const base = provas.get("base");
        assert(base, "A prova precisa da base");
        const diferentes = hashes.flatMap((hash, i) => hash === base[i] ? [] : [i + 1]);
        emitir({ id: caso.id, comparado: lado, quadros: hashes.length, diferentes });
      }
    }'''),
])
