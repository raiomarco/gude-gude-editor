from collections import Counter
from pathlib import Path
from json import loads
import sys

pasta = Path(sys.argv[1])
etapa = sys.argv[2]

def ler(nome):
    return list(map(loads, (pasta / f"{nome}.jsonl").read_text().splitlines()))

if etapa == "checkpoints":
    for perfil in ["rtx", "software"]:
        linhas = ler(f"checkpoints-visual-{perfil}")
        tomadas = [d for d in linhas if d.get("tipo") == "pixels"]
        assert len(tomadas) == 32 and sum(d["quadros"] for d in tomadas) == 928
        assert all(not d["falta"] for d in tomadas)
        assert len({(d["id"], d["dpr"], d["custo"], d["modo"], d["worker"]) for d in tomadas}) == 32
        for d in tomadas:
            for lado in ("a","aa","b"):
                assert all(len(q["camera"]) == 3 and len(q["bolinhas"]) == 30 for q in d[lado]["dados"])
        print(perfil, "32 casos", "928/928 quadros",
              sum(len(r["variantes"]) for r in tomadas), "quadros com variantes")
elif etapa == "arrasto":
    for perfil in ["rtx", "software"]:
        for worker in [0, 1]:
            linhas = ler(f"arrasto-{perfil}-w{worker}")
            conjuntos = [d for d in linhas if d.get("tipo") == "conjunto-base"]
            assert len(conjuntos) == 8 and sum(d["quadros"] for d in conjuntos) == 128
            assert all(not d["falta"] for d in conjuntos)
            assert Counter((d["dpr"],d["custo"]) for d in conjuntos) == {(1,2):2,(1,9):2,(2,2):2,(2,9):2}
            print(perfil, worker, "8 casos", "128/128 quadros",
                  sum(len(r["variantes"]) for r in conjuntos), "quadros com variantes")
else:
    raise SystemExit("Etapa desconhecida")
