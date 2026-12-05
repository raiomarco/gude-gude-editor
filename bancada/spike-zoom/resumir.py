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
    if not valores:
        return "—"
    return f"{valores[-1]:.1f} / {valores[math.ceil(0.95 * len(valores)) - 1]:.1f}"


def resumir(registros):
    casos = defaultdict(dict)
    for r in registros:
        if "quadros" not in r:
            continue
        chave = (r["pista"], r["dpr"], r.get("queda", False), r["roteiro"])
        casos[chave][(r["versao"], r["repeticao"])] = r

    versoes = [v for v in LADOS if any(v == lado for lados in casos.values() for lado, _ in lados)]
    colunas = ["Pista", "DPR", "Queda", "Gesto"] + [f"{LADOS[v]} pico / p95" for v in versoes] + ["Picos nas pausas", "Picos de RAF nas pausas"]
    print("| " + " | ".join(colunas) + " |")
    print("|" + " --- |" * len(colunas))
    for (pista, dpr, queda, gesto), lados in casos.items():
        dados = defaultdict(list)
        paradas = defaultdict(list)
        intervalos = defaultdict(list)
        for (versao, repeticao), r in lados.items():
            def poses(registro):
                return [(q["passo"], q["pose"]) for q in registro["quadros"] + registro["parada"]]

            referencia = lados[versoes[0], repeticao]
            if poses(r) != poses(referencia):
                raise ValueError(f"Poses diferentes em {pista} DPR {dpr} {gesto}")
            if r.get("assinatura") != referencia.get("assinatura"):
                raise ValueError(f"Assinaturas da física diferentes em {pista} DPR {dpr} {gesto}")
            dados[versao].extend(q["ms"] for p, q in zip(r["quadros"], r["quadros"][1:])
                                 if p["fase"] == q["fase"] and q.get("entradaMs") is not None
                                 and q["fase"] not in FASES_PARADAS)
            todas_as_pausas = r["parada"] + [q for q in r["quadros"] if q["fase"] in FASES_PARADAS]
            paradas[versao].extend(q["ms"] for q in todas_as_pausas)
            intervalos[versao].extend(q["raf"] for q in todas_as_pausas if q.get("raf") is not None)
        tempos = " | ".join(tempo(dados[v]) for v in versoes)
        pausas = " → ".join(f"{max(paradas[v]):.1f}" for v in versoes)
        raf = " → ".join(f"{max(intervalos[v]):.1f}" for v in versoes)
        print(f"| {pista} | {dpr} | {'sim' if queda else 'não'} | {gesto} | {tempos} | {pausas} | {raf} |")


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
        capturas.setdefault((r["pista"], r["dpr"], r.get("queda", False), r["versao"]), {}).update(fases)
    if destino:
        destino.mkdir(parents=True, exist_ok=True)
    print("| Pista | DPR | Queda | Pose | Referência | Pixels diferentes | Máx. R/G/B/A |")
    print("|" + " --- |" * 7)
    for pista, dpr, queda, versao in capturas:
        if versao == "spike":
            continue
        sufixo = "-queda" if queda else ""
        for fase, a in capturas[pista, dpr, queda, versao].items():
            b = capturas[pista, dpr, queda, "spike"][fase]
            assert (a["pose"], a["passo"]) == (b["pose"], b["passo"]), (pista, dpr, fase)
            imagens = [Image.open(pasta / f"{pista}-{dpr}{sufixo}-{v}-{fase}.png").convert("RGBA")
                       for v in (versao, "spike")]
            x, y = (np.asarray(img, dtype=np.int16) for img in imagens)
            diferenca = np.abs(x - y)
            proporcao = 100 * np.any(diferenca, axis=2).mean()
            maximos = "/".join(map(str, diferenca.max(axis=(0, 1))))
            print(f"| {pista} | {dpr} | {'sim' if queda else 'não'} | {fase} | {LADOS[versao]} | {proporcao:.3f}% | {maximos} |")
            if razao:
                print(json.dumps({"pista": pista, "dpr": dpr, "queda": queda, "fase": fase, "referencia": versao,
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
            painel.save(destino / f"{pista}-{dpr}{sufixo}-{fase}.png", optimize=True)


def resumir_memoria(registros):
    duplas = defaultdict(dict)
    for r in registros:
        if "memoria" in r:
            duplas[r["pista"], r["dpr"], r["queda"], r["repeticao"]][r["versao"]] = r["memoria"]

    def mib(bytes):
        return f"{bytes / 1024 ** 2:.1f}"

    print("| Pista | DPR | Queda | Pose | RSS | PSS | Heap JS usado | RGBA conhecido | Pico do escopo | VRAM do processo GPU |")
    print("|" + " --- |" * 10)
    for (pista, dpr, queda, repeticao), lados in duplas.items():
        for pose in ("perto", "longe"):
            def valores(m):
                return [mib(m["rss"]), mib(m["pss"]), mib(m["heap"]["usedSize"]),
                        mib(sum(m["rgba"].values())), mib(m["peak"]),
                        str(m["vramMiB"]) if m["vramMiB"] is not None else "—"]

            a, b = (lados[v][pose] for v in ("base", "spike"))
            assert (a["passo"], a["pose"]) == (b["passo"], b["pose"]), (pista, dpr, queda, repeticao, pose)
            base, candidato = valores(a), valores(b)
            pares = " | ".join(f"{a} → {b}" for a, b in zip(base, candidato))
            nome = "Maratona" if pista == "cima4" else "Longa"
            print(f"| {nome} | {dpr} | {'sim' if queda else 'não'} | {pose} | {pares} |")


def resumir_hashes(registros):
    casos = defaultdict(dict)
    for r in registros:
        if "quadros" in r:
            casos[r["pista"], r["dpr"], r["queda"], r["roteiro"], r["repeticao"]][r["versao"]] = r

    lados = [v for v in ("anterior", "terceiro", "spike") if any(v in vs for vs in casos.values())]
    titulos = {"anterior": "Esticada", "terceiro": "Outra candidata", "spike": "Candidata"}
    colunas = ["Pista", "DPR", "Queda", "Gesto", "Tomada", "Quadros"] + [titulos[v] for v in lados]
    print("| " + " | ".join(colunas) + " |")
    print("|" + " --- |" * len(colunas))
    totais = defaultdict(lambda: [0, 0])
    parados = defaultdict(lambda: [0, 0])
    for (pista, dpr, queda, gesto, repeticao), versoes in casos.items():
        def quadros(versao):
            return [q for q in versoes[versao]["quadros"] if "pixelsDoGesto" in q]

        a = quadros("base")
        if not a:
            raise ValueError(f"Faltam hashes na referência de {pista}/{dpr}/{gesto}")
        mesma_pose = lambda q: (q["fase"], q["passo"], q["pose"], q["blocosCaidos"])
        resultados = []
        for v in lados:
            b = quadros(v)
            if [mesma_pose(q) for q in a] != [mesma_pose(q) for q in b]:
                raise ValueError(f"Quadros diferentes em {pista}/{dpr}/{gesto}, repetição {repeticao}, lado {v}")
            if versoes["base"].get("assinatura") != versoes[v].get("assinatura"):
                raise ValueError(f"Física diferente em {pista}/{dpr}/{gesto}, lado {v}")
            iguais = sum(q["pixelsDoGesto"] == r["pixelsDoGesto"] for q, r in zip(a, b))
            totais[v][0] += iguais
            totais[v][1] += len(a)
            resultados.append(f"{iguais}/{len(a)}")
            def quadros_parados(lado):
                r = versoes[lado]
                return [q for q in r["quadros"] + r["parada"] if "pixelsParado" in q]
            paradas = [quadros_parados(lado) for lado in ("base", v)]
            if list(map(mesma_pose, paradas[0])) != list(map(mesma_pose, paradas[1])):
                raise ValueError(f"Poses paradas diferentes em {pista}/{dpr}/{gesto}, lado {v}")
            for a_parada, b_parada in zip(*paradas):
                parados[v][0] += a_parada["pixelsParado"] == b_parada["pixelsParado"]
                parados[v][1] += 1
        prefixo = [pista, dpr, "sim" if queda else "não", gesto, repeticao, len(a)]
        print("| " + " | ".join(map(str, prefixo + resultados)) + " |")
    print()
    print(" · ".join(f"{titulos[v]} {i}/{n}" for v, (i, n) in totais.items()))
    if parados:
        print("Parado · " + " · ".join(f"{titulos[v]} {i}/{n}" for v, (i, n) in parados.items()))


if __name__ == "__main__":
    registros = ler(sys.argv[1])
    if sys.argv[2:] == ["--memoria"]:
        resumir_memoria(registros)
    elif sys.argv[2:] == ["--hash-gestos"]:
        resumir_hashes(registros)
    elif len(sys.argv) >= 3:
        if len(sys.argv) == 5 and sys.argv[3] == "--jsonl":
            with open(sys.argv[4], "w", encoding="utf-8") as razao:
                comparar(registros, Path(sys.argv[2]), None, razao)
        else:
            comparar(registros, Path(sys.argv[2]), Path(sys.argv[3]) if len(sys.argv) == 4 else None)
    else:
        resumir(registros)
