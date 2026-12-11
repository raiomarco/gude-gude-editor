from collections import Counter, defaultdict
from json import loads
from pathlib import Path
from statistics import median
from sys import argv

pasta = Path(argv[1])
etapa = argv[2]

def ler(nome):
    return [loads(linha) for linha in (pasta / f"{nome}.jsonl").read_text().splitlines()]

def pares(grupos, campos):
    for id, dados in grupos.items():
        for campo in campos:
            bs, cs, ganhos, aa = [], [], [], []
            for controles, candidata in dados:
                b1, b2 = (d[campo] for d in controles)
                b = (b1 + b2) / 2
                c = candidata[campo]
                bs.append(b)
                cs.append(c)
                ganhos.append(b - c)
                aa.append(abs(b1 - b2))
            escala = 1 if campo in ("dcl", "quadro") else 2**20
            m = [median(valores) / escala for valores in (bs, cs, ganhos, aa)]
            yield [*id, campo, len(dados), *[f"{valor:.3f}" for valor in m], sum(g > a for g, a in zip(ganhos, aa))]

if etapa == "pixels":
    print("base\traster\tdpr\tquadro\tfrequências base\tfrequências candidatas")
    for raster in ("rtx", "software"):
        registros = [r for r in ler(f"abertura-{etapa}-{raster}") if "base" in r]
        assert len(registros) == 4
        for r in registros:
            assert not r["faltam"] and len(r["controle"]) >= 5 and len(r["candidata"]) == 5
            for i, quadro in enumerate(("inicio", "editor")):
                a, b = [dict(Counter(t["hashes"][i] for t in r[k])) for k in ("controle", "candidata")]
                print(r["base"], raster, r["dpr"], quadro, a, b, sep="\t")

if etapa == "tempos":
    grupos = defaultdict(list)
    for raster in ("rtx", "software"):
        registros = [r for r in ler(f"abertura-{etapa}-{raster}") if "base" in r]
        assert len(registros) == 54
        for r in registros:
            t = r["tomadas"]
            base = r["base"]
            grupos[base, raster, r["atraso"]].append((
                [d for d in t if d["lado"] == base], next(d for d in t if d["lado"] != base)))
    assert len(grupos) == 12 and all(len(trios) == 9 for trios in grupos.values())
    print("base\traster\tatraso (ms)\tmétrica\ttrios\tbase (ms)\tcandidata (ms)\tganho (ms)\tA/A (ms)\tganhos > A/A")
    for linha in pares(grupos, ("dcl", "quadro")):
        print(*linha, sep="\t")

if etapa in ("memoria", "limite"):
    trios = defaultdict(list)
    revisoes = {"grade": "base", "grade-fina": "fina", "grade-otim": "otim"}
    for dado in ler(f"grade-{etapa}"):
        lado = dado["lado"]
        trios[revisoes.get(lado, lado), dado["pista"], dado["zonas"], dado["tomada"]].append(dado)
    grupos = defaultdict(list)
    if etapa == "limite":
        print("base\tzonas\ttipo da base\ttipo da candidata\túltimo valor\tSHA-256 canônico\tcorrida de 300 passos")
    for (base, pista, zonas, tomada), dados in trios.items():
        a = [d for d in dados if d["lado"] == base]
        b = next(d for d in dados if d["lado"] != base)
        assert len(a) == (1 if etapa == "limite" else 2)
        assert all(b["hash"] == d["hash"] and b["celulas"] == d["celulas"] for d in a), (base, pista, zonas, tomada)
        if etapa == "limite":
            assert a[0]["ultimo"] == b["ultimo"] and a[0]["corrida"] == b["corrida"]
            print(base, zonas, a[0]["indices"], b["indices"], b["ultimo"], b["hash"], b["corrida"], sep="\t")
        else:
            grupos[base, pista, zonas].append((a, b))
    if etapa == "limite":
        assert len(trios) == 9
    else:
        assert len(grupos) == 6 and all(len(t) == 3 for t in grupos.values())
        print("base\tpista\tzonas\tmétrica\ttrios\tbase (MiB)\tcandidata (MiB)\tganho (MiB)\tA/A (MiB)\tganhos > A/A")
        for linha in pares(grupos, ("bytes", "arrayBuffers", "rss", "picoRss")):
            print(*linha, sep="\t")
