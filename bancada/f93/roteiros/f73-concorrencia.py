from pathlib import Path
p = Path("/tmp/gude-f93-provas/oficial/3d/medir.mjs")
s = p.read_text()
antes = '''    for (const caso of casos.slice(inicio - 1)) {
      if (await (referenciaGravada ? revalidar : prova)(browser, caso)) continue;
      process.exitCode = 1;
      if (process.env.F73_PARAR_PROVA === "1") break;
    }'''
depois = '''    const restantes = casos.slice(inicio - 1);
    let falhou = false;
    const tomar = async () => {
      while (!falhou && restantes.length) {
        const caso = restantes.shift();
        try {
          if (await (referenciaGravada ? revalidar : prova)(browser, caso)) continue;
        } catch (erro) {
          emitir({ tipo: "erro", caso, erro: erro.stack });
        }
        falhou = true;
        process.exitCode = 1;
      }
    };
    // Cada caso preserva a ordem base, A/A e candidata, em contextos próprios.
    await Promise.all([tomar(), tomar()]);'''
assert s.count(antes) == 1
p.write_text(s.replace(antes,depois))
