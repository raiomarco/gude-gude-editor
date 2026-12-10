import json
import sys
from collections import defaultdict
from pathlib import Path

grupos = defaultdict(lambda: dict(quadros=0, rgba=0, aa=0, estado=0, estadoAA=0,
                                 aberturas=0, abertura=0, aberturaAA=0, cortes=0))
for nome in sys.argv[1:]:
    _, _, _, versao, custo, worker = Path(nome).stem.split("-")
    for linha in Path(nome).read_text().splitlines():
        r = json.loads(linha)
        if r["tipo"] != "tomada":
            continue
        assert len(r["cortes"]) == 6
        assert len(r["camerasPintadas"]) == len(r["camerasOriginais"]) == r["quadros"]
        grupo = grupos[versao, r["caso"]["dpr"], int(worker), int(custo)]
        grupo["quadros"] += r["quadros"]
        grupo["aberturas"] += 1
        grupo["cortes"] += 6
        for medida, rgba, estado, abertura in (
            (r["aa"][0], "aa", "estadoAA", "aberturaAA"),
            (r["candidata"], "rgba", "estado", "abertura"),
        ):
            grupo[rgba] += r["quadros"] - len(medida["rgba"])
            grupo[estado] += r["quadros"] - len(medida["estados"])
            grupo[abertura] += medida["aberturaIgual"]
for (versao, dpr, worker, custo), g in sorted(grupos.items()):
    print(json.dumps(dict(versao=versao, dpr=dpr, worker=bool(worker), custo=custo, **g)))
