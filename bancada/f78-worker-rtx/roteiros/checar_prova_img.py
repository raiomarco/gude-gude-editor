import json
from pathlib import Path
import sys

pasta = Path(sys.argv[1])
for nome in ["f73-prova-rtx.jsonl", "f73-prova-b.jsonl"]:
    p = pasta / nome
    if not p.exists():
        continue
    linhas = [json.loads(l) for l in p.read_text(encoding="utf-8").splitlines() if l.startswith("{")]
    revals = [d for d in linhas if d.get("tipo") == "revalidacao"]
    erros = [d for d in linhas if d.get("tipo") == "erro"]
    quadros = sum(d["quadros"] for d in revals)
    rgba_diff = sum(len(d["rgba"]) for d in revals)
    fis_diff = sum(len(d["fisica"]) for d in revals)
    ab_diff = sum(0 if d["aberturaIgual"] else 1 for d in revals)
    print(f"{nome}: casos={len(revals)} quadros={quadros} abertura_diff={ab_diff} rgba_diff={rgba_diff} fisica_diff={fis_diff} erros={len(erros)}")

for nome in ["r5-prova-rtx-1.jsonl", "r5-prova-rtx-2.jsonl", "r5-prova-b-1.jsonl", "r5-prova-b-2.jsonl"]:
    p = pasta / nome
    if not p.exists():
        continue
    linhas = [json.loads(l) for l in p.read_text(encoding="utf-8").splitlines() if l.startswith("{")]
    provas = [d for d in linhas if d.get("tipo") == "prova"]
    erros = [d for d in linhas if d.get("tipo") == "erro"]
    quadros = sum(d["quadros"] for d in provas)
    rgba_diff = sum(len(d["rgba"]) for d in provas)
    est_diff = sum(len(d["estados"]) for d in provas)
    print(f"{nome}: casos={len(provas)} quadros={quadros} rgba_diff={rgba_diff} estados_diff={est_diff} erros={len(erros)}")
