"""Acrescenta o diagnóstico da F35 a uma cópia do rodar.mjs da F34."""
from pathlib import Path
import sys

arquivo = Path(sys.argv[1])
fonte = arquivo.read_text()


def inserir(antes, depois):
    global fonte
    assert fonte.count(antes) == 1, antes
    fonte = fonte.replace(antes, depois)


inserir("import { readFile, stat }", "import { readFile, stat, writeFile }")
inserir(
    "  if (nome !== 'externo.js') return fonte;",
    """  if (nome !== 'externo.js') return fonte;
  fonte = substituir(fonte, /const dt = teste\\.pausado[^\\n]*/, '$&\\n    const f35Passos = sim.passos, f35Inicio = performance.now();\\n    const f35Desejados = Math.floor(Math.min(teste.acumulado + dt, PASSO * 4) / PASSO);\\n    let f35Teto = false;');
  fonte = substituir(fonte, /if \\(performance\\.now\\(\\) - inicio > 25\\) \\{ teste\\.acumulado = 0; break; \\}/,
    'if (performance.now() - inicio > 25) { f35Teto = true; teste.acumulado = 0; break; }');""",
)
inserir(
    "performance.now() - f34DepoisFisica, sim.passos]);",
    "performance.now() - f34DepoisFisica, sim.passos, f35Desejados, sim.passos - f35Passos, f35Teto, f35Inicio]);",
)
inserir(
    "async function liberarLargada(p, modo) {\n  await p.evaluate(modo => {",
    "async function liberarLargada(p, modo, sincronizar = false) {\n  await p.evaluate(({ modo, sincronizar }) => {",
)
inserir(
    "    if (!(testeDoEditor.sim?.largou || testeDoEditor.motor?.largou)) throw Error('Largar não acionou a simulação');\n  }, modo);",
    "    if (!(testeDoEditor.sim?.largou || testeDoEditor.motor?.largou)) throw Error('Largar não acionou a simulação');\n    if (sincronizar) testeDoEditor.pausado = true;\n  }, { modo, sincronizar });",
)
inserir(
    """          await cdp.send('Emulation.setCPUThrottlingRate', { rate: taxa });
          await liberarLargada(p, modo);
          if (tipo === 'perto')""",
    """          await cdp.send('Emulation.setCPUThrottlingRate', { rate: taxa });
          await liberarLargada(p, modo, !!process.env.F35_SINCRONIZAR);
          if (tipo === 'perto')""",
)
inserir(
    "return { ms, passos: sim.passos - passos, quadros, tempos",
    "return { ms, passoInicial: passos, passos: sim.passos - passos, quadros, tempos",
)
inserir(
    "    maiorIntervalo: Math.max(...intervalos(tempos)),",
    "    maiorIntervalo: Math.max(...intervalos(tempos)), timeline: quadros,",
)
inserir(
    "[id, join(temp, 'versoes', id)]",
    "[id, join(temp, 'versoes', id === 'original' ? process.env.F35_BASE || id : id)]",
)
inserir(
    "        const medida = await medirCorrida(p);",
    """        if (process.env.F35_PROFILER) {
          await cdp.send('Profiler.enable');
          await cdp.send('Profiler.setSamplingInterval', { interval: 1000 });
          await cdp.send('Profiler.start');
        }
        const medida = await medirCorrida(p);
        if (process.env.F35_PROFILER) {
          const { profile } = await cdp.send('Profiler.stop');
          await writeFile(join(temp, `cpu-${perfil}-${par.id}-${rodada}-${alvo}.json`), JSON.stringify(profile));
        }""",
)
arquivo.write_text(fonte)
