from pathlib import Path
from sys import argv

arquivo, auxiliar = map(Path, argv[1:])
fonte = arquivo.read_text()

def trocar(antes, depois):
    global fonte
    assert fonte.count(antes) == 1, antes
    fonte = fonte.replace(antes, depois, 1)

trocar('import assert from "node:assert/strict";',
       f'import assert from "node:assert/strict";\nimport {{ conferirRenderer }} from {auxiliar.resolve().as_uri()!r};')
trocar('    let resultado;', '''    const rasterDaTomada = await conferirRenderer(browser, rtx);
    anotar({ tipo: "renderer-tomada", id, ...caso, worker, ...rasterDaTomada });
    let resultado;''')
trocar('  versoes.set("worker-anterior", execFileSync("git", ["rev-parse", "b0408a6"], { encoding: "utf8" }).trim());',
       '  assert(process.env.F89_SHA, "Informe a revisão em F89_SHA");')
trocar('if (!teste.sim || Boolean(teste.motor) !== worker) throw Error("O Testar não abriu com o motor esperado");',
       'if (!teste.sim || Boolean(teste.motor) !== worker || teste.modo !== "simples" || teste.sim.bolinhas.length !== 1000) throw Error("O Testar não abriu em Simples com 1.000 bolinhas e o motor esperado");')
trocar('for (let par = 1; par <= 3; par++) {', 'for (let par = 1; par <= Number(process.env.GUDE_PARES ?? 12); par++) {')
trocar('const ordem = [["A", "A2", "B0", "B"], ["B", "B0", "A2", "A"], ["A", "B", "B0", "A2"]][par - 1];',
       'const ordem = [["A", "B", "A2"], ["B", "A2", "A"], ["A2", "A", "B"]][(par - 1) % 3];')
trocar('const id = lado === "B" ? nome : lado === "B0" ? "worker-anterior" : "base";',
       'const id = lado === "B" ? nome : "base";')
trocar('resultados[lado] = await tomar(id, caso, lado.startsWith("B"));',
       '''const carga = loadavg();
            const temperatura = execFileSync("nvidia-smi", ["--query-gpu=temperature.gpu", "--format=csv,noheader"], { encoding: "utf8" }).trim();
            resultados[lado] = { ...await tomar(id, caso, lado === "B"), carga, temperatura };
            anotar({ tipo: "fps-tomada", nome, par, lado, id, resultado: resultados[lado] });''')
trocar('    if (!candidatas.length) continue;', '''    if (!candidatas.length || (process.env.GUDE_CASO && process.env.GUDE_CASO !== campo)) continue;
    const ler = async id => {
      const quadros = await tomar(id, caso);
      return { hashes: quadros.map(imagem), camera: quadros.map(q => q.camera), estado: quadros.map(estado) };
    };
    if (process.env.GUDE_CONTROLE) {
      for (let n = 1; n <= Number(process.env.GUDE_CONTROLE); n++) {
        const { hashes, camera } = await ler("base");
        anotar({ tipo: "controle-extra", caso: campo, n, hashes, camera });
      }
      continue;
    }''')
trocar('      const instaveis = a.flatMap((q, i) => imagem(q) === imagem(aa[i]) ? [] : [i]);\n', '')
trocar('        && instaveis.every(i => i === 0);', ';')
trocar('      const controle = controles.every', '''      const instaveis = a.flatMap((q, i) => controles.every(r => imagem(q) === imagem(r[i])) ? [] : [i]);
      const controle = controles.every''')
trocar('controles: controles.map(r => r.map(imagem)), quadrosB:', 'camerasAA: controles.map(r => r.map(q => q.camera)), controles: controles.map(r => r.map(imagem)), quadrosB:')
arquivo.write_text(fonte)
