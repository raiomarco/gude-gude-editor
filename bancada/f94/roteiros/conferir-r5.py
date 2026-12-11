from json import loads
from pathlib import Path
import itertools
import sys

pasta=Path(sys.argv[1])
for perfil, worker, custo, dpr in itertools.product(
    ("rtx","software"), (0,1), (2,9), (1,2)
):
    arq=pasta/f"r5-{perfil}-w{worker}-{custo}-{dpr}.jsonl"
    dados=[loads(linha) for linha in arq.read_text().splitlines()]
    provas=[r for r in dados if r["tipo"]=="prova"]
    assert not [r for r in dados if r["tipo"]=="erro"], arq
    assert len(provas)==len({r["caso"] for r in provas})==15, arq
    assert all(r["sha"].startswith("5962194") and not r["falta"] for r in provas), arq
    assert sum(r["quadros"] for r in provas)==370, arq
    print(perfil, worker, custo, dpr, "370/370 quadros",
          sum(len(r["variantes"]) for r in provas), "quadros com variantes")
