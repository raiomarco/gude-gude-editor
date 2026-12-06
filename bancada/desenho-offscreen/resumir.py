import json
import statistics
import sys
from collections import defaultdict
from pathlib import Path

for caminho in map(Path, sys.argv[1:]):
    linhas = [json.loads(linha) for linha in caminho.read_text().splitlines()]
    perfil = linhas[0]["perfil"]
    if "tempo-" in caminho.name:
        grupos = defaultdict(dict)
        for linha in linhas[1:]:
            k = linha["modo"], linha["dpr"]
            grupos[k][linha["serie"], linha["par"], linha["lado"]] = linha
        for (modo, dpr), grupo in grupos.items():
            def pares(serie):
                return [
                    (a, grupo[serie, par, 1])
                    for (tipo, par, lado), a in sorted(grupo.items())
                    if tipo == serie and lado == 0 and (serie, par, 1) in grupo
                ]

            aa, ab = pares("AA"), pares("AB")
            print(f"{perfil} {modo} DPR {dpr} | A/A {len(aa)} | A/B {len(ab)}")
            if not aa or not ab:
                continue
            ruido = max(abs(b["fps"] - a["fps"]) for a, b in aa)
            ganho = [b["fps"] - a["fps"] for a, b in ab]
            relativos = [100 * (b["fps"] / a["fps"] - 1) for a, b in ab]
            print(f"  ganho mediano {statistics.median(ganho):+.2f} FPS "
                  f"({statistics.median(relativos):+.1f}%), A/A até {ruido:.2f}, "
                  f"{sum(valor > ruido for valor in ganho)}/{len(ab)} acima do A/A")
            for campo in ("fps", "ritmo", "p95"):
                escala = 100 if campo == "ritmo" else 1
                a, b = [statistics.median(lado[campo] * escala for lado in lados) for lados in zip(*ab)]
                print(f"  {campo:5} {a:.2f} → {b:.2f}")
            com_bitmap = [b for _, b in ab if b.get("bitmaps")]
            if com_bitmap:
                mediana = statistics.median(b["bitmapMedianaMs"] for b in com_bitmap)
                p95 = statistics.median(b["bitmapP95Ms"] for b in com_bitmap)
                total = sum(b["bitmaps"] for b in com_bitmap)
                completos = sum(b["completos"] for b in com_bitmap)
                print(f"  bitmap {mediana:.2f} ms (P95 {p95:.2f} ms), {total} cópias, {completos} quadros completos em HTML")
    else:
        grupos = defaultdict(list)
        for linha in linhas[1:]:
            if "modo" not in linha:
                continue
            grupos[linha["modo"], linha["dpr"]].append(linha)
        for (modo, dpr), grupo in grupos.items():
            campos = ("quadros", "aa", "aaFisica", "rgba", "fisica", "pose")
            soma = {k: sum(linha.get(k, 0) for linha in grupo) for k in campos}
            print(perfil, modo, dpr, {**soma, "casos": len(grupo),
                                      "erros": sum("erro" in linha for linha in grupo),
                                      "cortes": sum(linha.get("caiu") is True for linha in grupo)})
