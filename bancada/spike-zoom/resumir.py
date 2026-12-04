import gzip
import hashlib
import json
import math
import sys
from collections import defaultdict
from pathlib import Path

FASES_PARADAS = {"zoom-perto", "zoom-aberto", "pinca-parada"}
LADOS = {"base": "Base", "anterior": "Spike 2", "terceiro": "Spike 3", "spike": "Spike"}


def ler(arquivo):
    path = Path(arquivo)
    abrir = gzip.open if path.suffix == ".gz" else open
    with abrir(path, "rt", encoding="utf-8") as linhas:
        return [json.loads(linha) for linha in linhas]


def tempo(valores):
    valores = sorted(valores)
    return f"{valores[-1]:.1f} / {valores[math.ceil(0.95 * len(valores)) - 1]:.1f}"


def resumir(registros):
    casos = defaultdict(dict)
    for r in registros:
        if "quadros" not in r:
            continue
        chave = (r["pista"], r["dpr"], r["roteiro"])
        casos[chave][(r["versao"], r["repeticao"])] = r

    versoes = [v for v in LADOS if any(v == lado for lados in casos.values() for lado, _ in lados)]
    colunas = ["Pista", "DPR", "Gesto"] + [f"{LADOS[v]} pico / p95" for v in versoes] + ["Picos nas pausas"]
    print("| " + " | ".join(colunas) + " |")
    print("|" + " --- |" * len(colunas))
    for (pista, dpr, gesto), lados in casos.items():
        dados = defaultdict(list)
        paradas = defaultdict(list)
        for (versao, repeticao), r in lados.items():
            def poses(registro):
                return [(q["passo"], q["pose"]) for q in registro["quadros"] + registro["parada"]]

            referencia = lados[versoes[0], repeticao]
            if poses(r) != poses(referencia):
                raise ValueError(f"Poses diferentes em {pista} DPR {dpr} {gesto}")
            dados[versao].extend(q["ms"] for p, q in zip(r["quadros"], r["quadros"][1:])
                                 if p["fase"] == q["fase"] and q.get("entradaMs") is not None
                                 and q["fase"] not in FASES_PARADAS)
            paradas[versao].extend(q["ms"] for q in r["parada"])
            paradas[versao].extend(q["ms"] for q in r["quadros"] if q["fase"] in FASES_PARADAS)
        tempos = " | ".join(tempo(dados[v]) for v in versoes)
        pausas = " → ".join(f"{max(paradas[v]):.1f}" for v in versoes)
        print(f"| {pista} | {dpr} | {gesto} | {tempos} | {pausas} |")


def comparar(registros, pasta, destino, razao=None):
    import numpy as np
    from PIL import Image, ImageDraw

    refs = next((r for r in registros if "base" in r), {})
    capturas = {}
    for r in registros:
        if "capturas" not in r:
            continue
        fases = r["capturas"]
        if isinstance(fases, list):
            fases = dict(zip(("durante-meio", "durante-perto", "parado-aberto", "parado-perto"), fases))
        capturas.setdefault((r["pista"], r["dpr"], r["versao"]), {}).update(fases)
    if destino:
        destino.mkdir(parents=True, exist_ok=True)
    print("| Pista | DPR | Pose | Referência | Pixels diferentes | Máx. R/G/B/A |")
    print("|" + " --- |" * 6)
    for pista, dpr, versao in capturas:
        if versao == "spike":
            continue
        for fase, a in capturas[pista, dpr, versao].items():
            b = capturas[pista, dpr, "spike"][fase]
            assert (a["pose"], a["passo"]) == (b["pose"], b["passo"]), (pista, dpr, fase)
            imagens = [Image.open(pasta / f"{pista}-{dpr}-{v}-{fase}.png").convert("RGBA")
                       for v in (versao, "spike")]
            x, y = (np.asarray(img, dtype=np.int16) for img in imagens)
            diferenca = np.abs(x - y)
            proporcao = 100 * np.any(diferenca, axis=2).mean()
            maximos = "/".join(map(str, diferenca.max(axis=(0, 1))))
            print(f"| {pista} | {dpr} | {fase} | {LADOS[versao]} | {proporcao:.3f}% | {maximos} |")
            if razao:
                print(json.dumps({"pista": pista, "dpr": dpr, "fase": fase, "referencia": versao,
                                  "pose": a["pose"], "passo": a["passo"], "percentual": proporcao,
                                  "nativa": b.get("nativa"),
                                  "maximos": diferenca.max(axis=(0, 1)).tolist(),
                                  "sha256RGBA": [hashlib.sha256(img.tobytes()).hexdigest() for img in imagens]}),
                      file=razao)
            if not destino or fase == "durante-meio" or versao != "base":
                continue
            w, h = imagens[0].size
            painel = Image.new("RGB", (2 * w, h + 35), "#17202a")
            base = refs.get("base", "base")[:7]
            for lado, (img, rotulo) in enumerate(zip(imagens, (f"Base {base}", "Spike pirâmide"))):
                painel.paste(img, (lado * w, 35))
                ImageDraw.Draw(painel).text((lado * w + 12, 10), rotulo, fill="white")
            painel.save(destino / f"{pista}-{dpr}-{fase}.png", optimize=True)


if __name__ == "__main__":
    registros = ler(sys.argv[1])
    if len(sys.argv) >= 3:
        if len(sys.argv) == 5 and sys.argv[3] == "--jsonl":
            with open(sys.argv[4], "w", encoding="utf-8") as razao:
                comparar(registros, Path(sys.argv[2]), None, razao)
        else:
            comparar(registros, Path(sys.argv[2]), Path(sys.argv[3]) if len(sys.argv) == 4 else None)
    else:
        resumir(registros)
