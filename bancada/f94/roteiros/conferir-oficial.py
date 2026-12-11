from collections import Counter
from gzip import open as abrir_gzip
from json import loads
from pathlib import Path
import sys

raiz = Path(sys.argv[1])
identidade = lambda r: tuple(r["caso"][k] for k in ("pista", "queda", "dpr", "w", "h"))
for perfil, ref in (("rtx", "rtx"), ("software", "b")):
    caminho = raiz / f"origem/bancada/otimizado-2.9/f73-app-{ref}.jsonl.gz"
    historico = [loads(linha) for linha in abrir_gzip(caminho, "rt")]
    matriz = {identidade(r): r["quadros"] for r in historico if r["tipo"] == "tomada"}
    assert len(matriz) == 40 and sum(matriz.values()) == 3300
    for worker in (0, 1):
        for custo in (2, 9):
            comparam = [loads(linha) for linha in (raiz / f"log/f73-{perfil}-w{worker}-{custo}.jsonl").read_text().splitlines()]
            tomadas = [r for r in comparam if r["tipo"] == "tomada"]
            assert len(tomadas) == 40
            assert {identidade(r): r["quadros"] for r in tomadas} == matriz
            assert all(not r["falta"] and len(r["cameras"]) == r["quadros"] for r in tomadas)
            print(perfil, worker, custo, "40 aberturas", sum(r["quadros"] for r in tomadas), "quadros",
              sum(len(r["variantes"]) for r in tomadas), "quadros com variantes")
