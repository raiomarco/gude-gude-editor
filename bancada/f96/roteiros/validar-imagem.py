from collections import Counter
from json import loads
from pathlib import Path
from sys import argv

log = Path(argv[1])
etapa = argv[2]
rotulo = argv[3] if len(argv) > 3 else ""
for raster in ("rtx", "software"):
    for worker in (0, 1):
        for custo in (2, 9):
            if etapa == "cortes":
                nome = f"cortes-f93-{raster}-w{worker}-{custo}{rotulo}"
                registros = [loads(l) for l in (log / f"{nome}.jsonl").read_text().splitlines()]
                tomadas = [r for r in registros if r["tipo"] == "tomada"]
                conjuntos = [r for r in registros if r["tipo"] == "conjunto-base"]
                assert all(r["tipo"] != "erro" for r in registros)
                assert len(tomadas) == 4
                assert all(len(r["cortes"]) == 6 and r["camerasPintadas"] == r["camerasOriginais"] for r in tomadas)
                assert all(r.get("camerasPintadasExtra", r["camerasOriginais"]) == r["camerasOriginais"] for r in tomadas)
                por_ref = Counter(r["ref"] for r in conjuntos)
                assert len(por_ref) == (2 if "-preload" in rotulo else 1)
                assert set(por_ref.values()) == {4}
                assert all(not r["falta"] and r["quadros"] == 93 for r in conjuntos)
                for ref in por_ref:
                    variantes = sum(len(r["variantes"]) for r in conjuntos if r["ref"] == ref)
                    print(ref, raster, worker, custo, "4 aberturas", "24 cortes", "372/372 quadros",
                          variantes, "quadros com variantes")
            if etapa == "r5":
                for dpr in (1, 2):
                    nome = f"r5-{raster}-w{worker}-{custo}-{dpr}{rotulo}"
                    registros = [loads(l) for l in (log / f"{nome}.jsonl").read_text().splitlines()]
                    tomadas = [r for r in registros if r["tipo"] == "prova"]
                    assert all(r["tipo"] != "erro" for r in registros)
                    assert len(tomadas) == 15 and all(not r["falta"] and r["cameras"] for r in tomadas)
                    quadros = sum(r["quadros"] for r in tomadas)
                    assert quadros == 370
                    print(raster, worker, custo, dpr, "15 casos", f"{quadros}/{quadros} quadros",
                          sum(len(r["variantes"]) for r in tomadas), "quadros com variantes")
