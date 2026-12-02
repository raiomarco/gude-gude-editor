#!/usr/bin/env python3
"""Gera o SVG da Maratona com a mediana dos p95 de cada segundo."""
from collections import defaultdict
import json
from math import log1p
from pathlib import Path
from statistics import median
import sys


def grafico(pasta):
    dados = defaultdict(list)
    for caminho in sorted(pasta.glob("curvas-cima4-*.json")):
        for r in json.loads(caminho.read_text()):
            if (r["modo"], r["camera"], r["dpr"]) == ("3d", "toda", 1):
                for k in ("fisica_ms", "desenho_ms"):
                    dados[k, r["bolinhas"], r["impl"], r["segundo"]].append(r[k]["p95"])

    svg = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1120 710" role="img">',
           '<title>Maratona, custo por segundo do mapa caindo</title>',
           '<desc>Quatro painéis com física e desenho 3D, para zero e mil bolinhas.</desc>',
           '<rect width="1120" height="710" fill="#f8fafc"/>',
           '<g font-family="system-ui, sans-serif" fill="#0f172a">']

    def texto(x, y, valor, tamanho=14, ancora="start", cor="#0f172a"):
        svg.append(f'<text x="{x}" y="{y}" text-anchor="{ancora}" font-size="{tamanho}" fill="{cor}">{valor}</text>')

    def linha(x1, y1, x2, y2, cor, tracejo=""):
        svg.append(f'<path d="M{x1},{y1} L{x2},{y2}" stroke="{cor}" stroke-dasharray="{tracejo}"/>')

    texto(48, 43, "Quanto custa apagar a Maratona?", 27)
    texto(48, 72, "Mediana do p95 de cada segundo · pista toda · DPR 1 · escala logarítmica", 15, cor="#475569")
    cores = {"ingenua": "#ad342d", "otimizada": "#075ea8"}
    for x, v, rotulo in [(48, "ingenua", "Ingênua"), (150, "otimizada", "Otimizada")]:
        linha(x, 92, x + 18, 92, cores[v])
        texto(x + 24, 97, rotulo, 13)
    linha(266, 92, 284, 92, "#64748b", "4 4")
    texto(290, 97, "16,7 ms", 13)

    for i, (n, k) in enumerate([(0, "fisica_ms"), (0, "desenho_ms"), (1000, "fisica_ms"), (1000, "desenho_ms")]):
        x, y = 87 + (i % 2) * 536, 155 + (i // 2) * 270
        w, h = 449, 197
        titulo = "Física · ms/passo" if k == "fisica_ms" else "Desenho 3D · ms/quadro amostrado"
        texto(x, y - 15, f"{n} bolinhas · {titulo}", 16)
        maior = max((median(a) for (col, bol, _, _), a in dados.items() if (col, bol) == (k, n)), default=0)
        escala = max(20 if k == "fisica_ms" else 100, maior * 1.1)

        def px(s):
            return x + (s + 5) * w / 65

        def py(ms):
            return y + h - log1p(ms / 0.1) / log1p(escala / 0.1) * h

        for ms in [0, 0.1, 1, 5, 16.7, 50, 100, 300]:
            if ms <= escala:
                v = round(py(ms), 2)
                linha(x, v, x + w, v, "#64748b" if ms == 16.7 else "#cbd5e1", "4 4" if ms == 16.7 else "")
                texto(x - 8, v + 4, str(ms).replace(".", ","), 12, "end", "#475569")
        for s in [-5, 0, 15, 30, 45, 60]:
            u = round(px(s), 2)
            linha(u, y, u, y + h, "#475569" if s == 0 else "#e2e8f0")
            texto(u, y + h + 17, "T0" if s == 0 else str(s), 12, "middle", "#475569")
        for v, cor in cores.items():
            pontos = [(s, median(a)) for (col, bol, impl, s), a in dados.items() if (col, bol, impl) == (k, n, v)]
            if pontos:
                coords = " ".join(f"{px(s):.2f},{py(t):.2f}" for s, t in sorted(pontos))
                svg.append(f'<polyline points="{coords}" stroke="{cor}" stroke-width="1.8" fill="none"/>')
        if not maior:
            texto(x + w / 2, y + h / 2, "Amostras ausentes", 13, "middle", "#475569")
    texto(560, 686, "Segundos simulados em relação ao disparo do timer", 14, "middle", "#475569")
    return "\n".join([*svg, "</g>", "</svg>", ""])


if __name__ == "__main__":
    raiz = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent / "mapa-caindo"
    (raiz / "curva-cima4.svg").write_text(grafico(raiz), encoding="utf-8")
