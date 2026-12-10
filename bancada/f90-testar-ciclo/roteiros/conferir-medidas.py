from collections import Counter
from json import loads
from pathlib import Path
import sys

arquivos = [Path(a) for a in sys.argv[1:]]
dados = [loads(linha) for arq in arquivos for linha in arq.read_text().splitlines()]
coletas = Counter((m["pista"], m["lado"], m["repeticao"]) for m in dados if m["etapa"] == "ciclo")
esperado = {(p, l, r) for p in ("maratona", "longa") for l in (0, 1) for r in (1, 2, 3)}
assert set(coletas) == esperado and all(n == 30 for n in coletas.values())

por_etapa = {"ambiente": 0, "fora": 0, "reentrada-rapida": 0}
for m in dados:
    etapa = m["etapa"]
    if etapa == "ambiente":
        assert "SwiftShader" in m["gpu"]
    elif etapa == "fora" and m["ciclo"] == 30:
        assert m["js"] > 0 and m["pss"] > 0
        assert m["avisos30s"] == 1 - m["lado"]
        assert (m["pixelsSombras"] > 18_000_000 if m["lado"] == 0 else m["pixelsSombras"] == 0)
        assert (m["desenho"] == (m["lado"] == 0)) and not m["sim"]
    elif etapa == "reentrada-rapida":
        assert m["depois"]["maxNoMesmoQuadro"] == 2 - m["lado"]
    else:
        continue
    por_etapa[etapa] += 1
assert set(por_etapa.values()) == {12}, por_etapa
print("360 ciclos, 12 tomadas SwiftShader, 12 amostras de memória final e 12 reentradas rápidas conferidos.")
