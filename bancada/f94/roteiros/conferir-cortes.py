from json import loads
from pathlib import Path
import sys

pasta, frente = Path(sys.argv[1]), sys.argv[2]
for perfil in ["rtx", "software"]:
    for worker in (0, 1):
        for custo in (2, 9):
            rotulo = perfil + "-a4" if worker and frente in {"ciclo", "avisos"} else perfil
            caminho = pasta / f"cortes-{frente}-{rotulo}-w{worker}-{custo}.jsonl"
            dados = [loads(linha) for linha in caminho.read_text().splitlines()]
            tomadas = [r for r in dados if r["tipo"] == "tomada"]
            conjuntos = [r for r in dados if r["tipo"] == "conjunto-base"]
            assert not [r for r in dados if r["tipo"] == "erro"]
            assert len(tomadas) == len(conjuntos) == 4
            assert all(len(r["cortes"]) == 6 and r["camerasPintadas"] == r["camerasOriginais"] for r in tomadas)
            assert all(not r["falta"] and r["quadros"] == 93 for r in conjuntos)
            print(frente, perfil, worker, custo, "372/372 quadros", "24 cortes",
                sum(len(r["variantes"]) for r in conjuntos), "quadros com variantes")
