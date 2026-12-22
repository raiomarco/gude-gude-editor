"""Cria, na árvore temporária já preparada pela F131, o provador da F131c.

Uso: python3 -I adaptar.py /tmp/gude-f131c-t/visual
Mudanças sobre o provador original (o resto é byte a byte o mesmo):
  1. um único trio por caso (sem controles adicionais);
  2. F131C_COND=ii troca a candidata por uma terceira página da v2.97;
  3. F131C_ATE=12 encerra a fita da queda depois do quadro de índice 12;
  4. grava o RGBA de todo quadro que difere do comum (F131C_COMUM);
  5. a ref local bancada-2.9, que não existe mais, vira o commit do fork.
"""
import pathlib
import sys

v = pathlib.Path(sys.argv[1])


def trocar(texto, de, para, n=1):
    assert texto.count(de) == n, (de, texto.count(de))
    return texto.replace(de, para)


s = (v / "f/provar.mjs").read_text()
s = trocar(s, '"./comparar-imagem.mjs"', '"./f131c-comparar.mjs"')
s = trocar(s, '"./pagina-f85.mjs"', '"./f131c-pagina.mjs"')
s = trocar(s, 'ler("bancada-2.9", "bancada/" + nome)',
           'ler("240b7872692e1763e013175a884533d21310967e", "bancada/" + nome)')
s = trocar(s, "normal, corteOcupado: normal && caso.queda,",
           "ate: caso.queda ? Number(process.env.F131C_ATE || 0) : 0, normal, corteOcupado: normal && caso.queda,")
s = trocar(s, "assert.equal(r.quadros.length, porteira ? 3 : normal ? caso.queda ? 90 : 75 : 93);",
           "const ate = caso.queda ? Number(process.env.F131C_ATE || 0) : 0;\n"
           "      assert.equal(r.quadros.length, ate || (porteira ? 3 : normal ? caso.queda ? 90 : 75 : 93));")
s = trocar(s, "assert.equal(r.cortes.length, porteira ? 0 : normal ? caso.queda ? 4 : 0 : 6);",
           "assert.equal(r.cortes.length, ate ? 1 : porteira ? 0 : normal ? caso.queda ? 4 : 0 : 6);")
(v / "f/f131c.mjs").write_text(s)

p = (v / "f/pagina-f85.mjs").read_text()
p = trocar(p, "export async function provar({ porteira,", "export async function provar({ ate, porteira,")
p = trocar(p, '    await quadro("segue a frente da corrida", dt ?? [6.25, 16.6667, 29.125, 8.5, 21.125, 67, 11.75, 12.5][i % 8]);\n',
           '    await quadro("segue a frente da corrida", dt ?? [6.25, 16.6667, 29.125, 8.5, 21.125, 67, 11.75, 12.5][i % 8]);\n'
           '    if (ate && quadros.length === ate) return { quadros, cortes, abertura: f69.rgbaAbertura, cameraAbertura: f69.cameraAbertura, camerasPintadas };\n')
(v / "f/f131c-pagina.mjs").write_text(p)

(v / "f/f131c-comparar.mjs").write_text('''// Um trio por caso, como o primeiro trio da F131.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { conferir, novaCena, finalizarTrio } from "./captura.mjs";
const digest = x => createHash("sha256").update(JSON.stringify(x)).digest("hex");
const comum = JSON.parse(readFileSync(process.env.F131C_COMUM));
export async function compararImagem({ tomar, nomes, emitir }) {
  assert.equal(nomes.length, 1);
  const ids = ["base", "base", process.env.F131C_COND === "ii" ? "base" : nomes[0]];
  return async queda => {
    // F131C_TUDO força o envio de todos os quadros (só nos ensaios de fidelidade).
    const referencia = process.env.F131C_TUDO ? [] : comum[queda ? "queda" : "normal"];
    novaCena(3, referencia);
    const fitas = await Promise.all(ids.map(id => tomar(id, false)));
    finalizarTrio();
    for (const fita of fitas) {
      assert.deepEqual(fita.map(q => q.estado), fitas[0].map(q => q.estado), "Estado ou câmera");
      for (const [i, { hash }] of fita.entries()) {
        conferir(hash, process.env.F131C_TUDO ? true : hash !== referencia[i]);
      }
    }
    emitir({ tipo: "trio", ids, estadoSHA256: digest(fitas[0].map(q => q.estado)),
      prefixoSHA256: digest(fitas[0].slice(0, 4).map(q => q.estado)),
      paginas: fitas.map(f => f.map(q => q.hash)) });
  };
}
''')
s = (v / "f/f131c.mjs").read_text()
s = trocar(s, "  await compararImagem({\n", "  await (await compararImagem({\n")
s = trocar(s, "  });\n  return !bloqueadas.size;\n}", "  }))(caso.queda);\n  return !bloqueadas.size;\n}")
(v / "f/f131c.mjs").write_text(s)

perfil = (v / "r/perfil.sh").read_text().split("\n")
# O prelúdio chama as repinturas da F131 num navegador à parte; aqui não.
perfil = "\n".join(l for l in perfil if "repinturas.mjs" not in l)
perfil = trocar(perfil, "gude-f131-chromium-", "gude-f131c-chromium-")
perfil = trocar(perfil, "case $grupo in\n", 'case $grupo in\n  f131c) export BATERIA=f73 CANHOES_SO=1 F73_TAMANHOS=1280x720\n'
                '    cmd=(node "$t/f/f131c.mjs" prova "$perfil" d0b95ec .);;\n')
(v / "r/f131c.sh").write_text(perfil)
print("adaptado")
