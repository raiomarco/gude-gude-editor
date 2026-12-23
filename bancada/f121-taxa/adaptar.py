"""Cria o provador da F121-taxa na árvore preparada pela F121.

Uso: python3 -I adaptar.py ~/.cache/gude-f121t/visual
Sobre o provador da F121: um trio por navegador, na ordem de F121T_ORDEM;
fita encerrada em F121T_ATE quadros; RGBA de todo quadro fora do comum (e do
comum, quando o trio diverge); a ref bancada-2.9, que sumiu, vira o commit.
"""
import pathlib
import sys

v = pathlib.Path(sys.argv[1])


def trocar(texto, de, para, n=1):
    assert texto.count(de) == n, (de, texto.count(de))
    return texto.replace(de, para)


s = (v / "f/provar.mjs").read_text()
s = trocar(s, '"./comparar-imagem.mjs"', '"./f121t-comparar.mjs"')
s = trocar(s, '"./pagina-f85.mjs"', '"./f121t-pagina.mjs"')
s = trocar(s, 'ler("bancada-2.9", "bancada/" + nome)',
           'ler("240b7872692e1763e013175a884533d21310967e", "bancada/" + nome)')
s = trocar(s, "normal, corteOcupado:", "ate: Number(process.env.F121T_ATE || 0), normal, corteOcupado:")
s = trocar(s, "assert.equal(r.quadros.length, porteira ? 3 : normal ? caso.queda ? 90 : 75 : 93);",
           "const ate = Number(process.env.F121T_ATE || 0);\n"
           "      assert.equal(r.quadros.length, ate || (porteira ? 3 : normal ? caso.queda ? 90 : 75 : 93));")
s = trocar(s, "assert.equal(r.cortes.length, porteira ?", "if (!ate) assert.equal(r.cortes.length, porteira ?")
# Os nomes dos lados com Worker: tudo menos "base".
(v / "f/f121t.mjs").write_text(s)

p = (v / "f/pagina-f85.mjs").read_text()
p = trocar(p, "provar({ porteira, normal,", "provar({ ate, porteira, normal,")
p = trocar(p, "  async function quadro(fase, dt) {\n",
           "  const FIM = {};\n  async function quadro(fase, dt) {\n    if (ate && quadros.length === ate) throw FIM;\n")
# Um só invólucro: ao atingir o limite, devolve o que foi pintado.
inicio = "  if (normal) {\n  for (let i = 0; i < 3; i++)"
p = trocar(p, inicio, "  try {\n" + inicio)
fim = "camerasPintadas, contagem: window.f84Contagem };\n}"
p = trocar(p, fim, "camerasPintadas, contagem: window.f84Contagem };\n"
           "  } catch (e) {\n    if (e !== FIM) throw e;\n"
           "    return { quadros, cortes, abertura: f69.rgbaAbertura, cameraAbertura: f69.cameraAbertura, camerasPintadas };\n  }\n}")
(v / "f/f121t-pagina.mjs").write_text(p)

(v / "f/f121t-comparar.mjs").write_text('''// Um trio por navegador, na ordem sorteada pelo condutor.
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { conferir, novaCena, finalizarTrio } from "./captura.mjs";
const digest = x => createHash("sha256").update(JSON.stringify(x)).digest("hex");
const comum = JSON.parse(readFileSync(process.env.F121T_COMUM));
export async function compararImagem({ tomar, emitir }) {
  const ids = process.env.F121T_ORDEM.split(",");
  novaCena(ids.length, comum);
  const fitas = await Promise.all(ids.map(id => tomar(id, false)));
  finalizarTrio();
  const estados = fitas.map(f => digest(f.map(q => q.estado)));
  for (const fita of fitas) for (const [i, { hash }] of fita.entries()) {
    // Trio todo igual a um hash fora do comum: a captura também o enviou.
    conferir(hash, hash !== comum[i] || fitas.some(f => f[i].hash !== hash));
  }
  emitir({ tipo: "trio", ids, estados, paginas: fitas.map(f => f.map(q => q.hash)) });
}
''')

perfil = (v / "r/perfil.sh").read_text()
perfil = trocar(perfil, "gude-f121-chromium-", "gude-f121t-chromium-")
perfil = trocar(perfil, "case $grupo in\n", 'case $grupo in\n'
                '  f121t) if [[ $perfil = software ]]; then perfil=b; fi\n'
                '    if [[ $F121T_BATERIA = f73 ]]; then export BATERIA=f73; fi\n'
                '    export F73_TAMANHOS="$F121T_TAMANHO"\n'
                '    cmd=(node "$t/f/f121t.mjs" prova "$perfil" d0b95ec "$7");;\n')
perfil = trocar(perfil, 'RGBA="$t/e/rgba"', 'RGBA="$t/e/rgba-$perfil"')
perfil = trocar(perfil, "tela=$((1195+F121_NODE))", "tela=$((1295+F121_NODE))")
(v / "r/f121t.sh").write_text(perfil)
lanc = (v / "f/chromium.sh").read_text()
if "app-carga" not in lanc:
    (v / "f/chromium.sh").write_text(trocar(lanc, "systemd-run --user --scope", "systemd-run --user --slice=app-carga.slice --scope"))
print("adaptado")
