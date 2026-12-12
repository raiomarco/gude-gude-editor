from pathlib import Path
import sys

p = Path(sys.argv[1]) / "oficial/3d/medir.mjs"
s = p.read_text()
i = s.index("    for (const caso of casos.slice(inicio - 1)) {")
j = s.index("\n  } else throw", i)
s = s[:i] + '''    const restantes = casos.slice(inicio - 1);
    const concorrencia = Number(process.env.R6C_CONCORRENCIA_F73 ?? 1);
    assert(Number.isInteger(concorrencia) && concorrencia >= 1);
    let falhou = false;
    const tomar = async () => {
      while (!falhou && restantes.length) {
        const caso = restantes.shift();
        try {
          if (await (referenciaGravada ? revalidar : prova)(browser, caso)) continue;
        } catch (erro) {
          emitir({ tipo: "erro", caso, erro: erro.stack });
          console.error(erro);
        }
        falhou = true;
        process.exitCode = 1;
      }
    };
    await Promise.all(Array.from({ length: concorrencia }, tomar));''' + s[j:]
p.write_text(s)
