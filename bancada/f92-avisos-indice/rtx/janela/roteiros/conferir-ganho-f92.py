from pathlib import Path
from collections import defaultdict
import json
import sys

grupos = defaultdict(dict)
campos = ("rotulo", "camera", "posicao", "w", "h", "recalculos", "pintados")
for nome in sys.argv[1:]:
    for linha in Path(nome).read_text().splitlines():
        r = json.loads(linha)
        if "tomada" not in r:
            continue
        quadros = [tuple(q[k] for k in campos) for q in r["quadros"]
                   if q["rotulo"].startswith("movimento-") and q["recalculos"] == 1]
        chave = r["perfil"], r["lados"], r["nome"], r["rodada"]
        grupos[chave][r["tomada"]] = (r["alvo"], quadros)
for chave, medidas in grupos.items():
    assert set(medidas) == {"a", "aa", "b"}, chave
    assert medidas["a"] == medidas["aa"] == medidas["b"], chave
print(json.dumps(dict(pares=len(grupos), quadros=sum(len(m["a"][1]) for m in grupos.values()))))
