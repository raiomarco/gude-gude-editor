import json
import sys
from collections import defaultdict
from pathlib import Path

variantes = {
    "4293f1c01e07ac5651fa86d92f1c8cc452a9a455af6dc3d131ff68f157fa2e09",
    "8c93400aa507d894ec7e8484c31cc94e16cc478fee91def475f3e1f9cfa46401",
}
grupos = defaultdict(lambda: dict(quadros=0, rgba=0, aa=0, camera=0, cameraAA=0, excecoes=0, tomadas=0))
for arquivo in sys.argv[1:]:
    for linha in Path(arquivo).read_text().splitlines():
        if not linha.startswith("{"):
            continue
        r = json.loads(linha)
        if r["tipo"] != "pixels":
            continue
        a, aa, b = (r[k]["dados"] for k in ("a", "aa", "b"))
        assert len(a) == len(aa) == len(b)
        grupo = grupos[r["base"] + r["candidata"], r["dpr"], r["worker"]]
        grupo["tomadas"] += 1
        for i, (ref, controle, candidata) in enumerate(zip(a, aa, b)):
            permitido = (
                r["base"] == "c" and r["id"] == "cima1" and r["dpr"] == 2
                and r["custo"] == 2 and r["modo"] == "3d" and r["worker"]
                and i == 30 and ref["fase"] == "recomeçar/0"
            )
            grupo["quadros"] += 1
            for outro, igualdade, camera in ((controle, "aa", "cameraAA"), (candidata, "rgba", "camera")):
                estado_igual = ref | {"rgba": outro["rgba"]} == outro
                excecao = permitido and {ref["rgba"], outro["rgba"]} <= variantes
                grupo[camera] += ref["camera"] == outro["camera"]
                grupo[igualdade] += estado_igual and (ref["rgba"] == outro["rgba"] or excecao)
                if igualdade == "rgba":
                    grupo["excecoes"] += estado_igual and excecao and ref["rgba"] != outro["rgba"]
for (versao, dpr, worker), g in sorted(grupos.items()):
    print(json.dumps(dict(versao=versao, dpr=dpr, worker=worker, **g)))
