from json import loads
from pathlib import Path
import sys

pasta = Path(sys.argv[1])
for perfil in ["rtx", "software"]:
    for dpr in (1, 2):
        arquivo = pasta / f"ciclo-{perfil}-{dpr}.jsonl"
        dados = [loads(linha) for linha in arquivo.read_text().splitlines()]
        erros = [r for r in dados if r["tipo"] == "erro"]
        tomadas = [r for r in dados if r["tipo"] == "prova"]
        assert not erros, erros
        assert len(tomadas) == 8, (perfil, dpr, len(tomadas))
        assert all(not r["falta"] for r in tomadas)
        assert sum(r["quadros"] for r in tomadas) == 158
        assert all(r["sha"].startswith("2723077") for r in tomadas)
        assert all(r["cameras"] == r["camerasAA"] == r["camerasB"] for r in tomadas)
        print(perfil, dpr, "158/158 quadros", sum(len(r["variantes"]) for r in tomadas), "quadros com variantes")
