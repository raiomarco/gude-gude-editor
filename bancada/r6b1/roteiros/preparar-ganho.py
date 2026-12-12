from pathlib import Path
import shutil
import sys

raiz = Path(sys.argv[1])
r5 = raiz / "bancada295/bancada/rodada-v2.9"
for nome in ("bandeiras.mjs", "medir-janela.mjs"):
    shutil.copyfile(Path(__file__).with_name(nome), r5 / nome)

p = r5 / "pixels-r6b1.mjs"
s = p.read_text()
s = '''import { bandeiras } from "./bandeiras.mjs";
import { medirCodigo, medirCheckpoint } from "./medir-janela.mjs";
''' + s
alvo = '    if (cena === "tempo-editor") {'
assert alvo in s
s = s.replace(alvo, '''    if (etapa === "tempo") await pagina.bringToFront();
    if (cena === "tempo-codigo") return await pagina.evaluate(medirCodigo);
    if (cena === "tempo-checkpoint") {
      const defExterna = gesto === "tudo-caro" ?
        JSON.parse(readFileSync(new URL("../pistas-estresse/tudo-caro.json", import.meta.url))) : null;
      return await pagina.evaluate(medirCheckpoint, { nome: gesto, defExterna, checkpoints: bandeiras[gesto] });
    }
''' + alvo)
alvo = 'cena !== "f52" && cena !== "tempo-worker"'
assert alvo in s
s = s.replace(alvo, 'cena !== "f52" && (etapa !== "tempo" || cena === "tempo-editor")')
inicio = s.index("    const ensaios = [")
fim = s.index("    for (const [nome, cena, gesto] of ensaios)", inicio)
s = s[:inicio] + '''    const ensaios = [
      ["grade-fina", "tempo-checkpoint", "cima4"],
      ["grade-fina", "tempo-checkpoint", "tudo-caro"],
      ["preparar-pista", "tempo-checkpoint", "cima4"],
      ["preparar-pista", "tempo-checkpoint", "tudo-caro"],
      ["codificar", "tempo-codigo", "gerar"],
      ["ima-editor", "tempo-editor", "peca"],
    ];
''' + s[fim:]
s = s.replace('if (!new RegExp(filtro).test(nome)) continue;', 'if (!ativas.has(nome) || !new RegExp(filtro).test(nome + "/" + gesto)) continue;')
s = s.replace('anotar({ tipo: "tempo", nome, par, resultados', 'anotar({ tipo: "tempo", nome, cena, gesto, par, resultados')
s = s.replace('anotar({ tipo: "erro-tempo", nome, par, erro: e.stack });',
              'anotar({ tipo: "erro-tempo", nome, cena, gesto, par, erro: e.stack });\n          process.exitCode = 1;')
s = s.replace('await executar({ n: 200, gesto, fita:', 'if (document.visibilityState !== "visible") throw Error("Editor encoberto");\n        await executar({ n: 200, gesto, fita:')
s = s.replace('const r = window.f42Fita.passo(i);', 'const r = await window.f42Fita.passo(i);')
s = s.replace('.replace("perfil ? 59 : 67",', ''' .replace("    passo(i) {", "    async passo(i) {")
  .replace("        window.f42Passo();", "        await window.f42Passo();")
  .replace("perfil ? 59 : 67",'''.strip())
p.write_text(s)
