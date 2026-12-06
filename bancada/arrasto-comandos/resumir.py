import gzip
import json
import re
import sys
from collections import Counter, defaultdict
from statistics import mean, median


def movimentos(quadros):
    return [quadro for quadro in quadros if quadro["nome"] == "movimento"]


def amplitudes(quadros, campo):
    blocos = [quadro["comandos"][campo] for quadro in movimentos(quadros)]
    nomes = set().union(*blocos)
    return {
        nome: {
            "média": round(mean(c.get(nome, 0) for c in blocos), 3),
            "mínimo": min(c.get(nome, 0) for c in blocos),
            "máximo": max(c.get(nome, 0) for c in blocos),
        }
        for nome in sorted(nomes)
    }


def rastro(eventos):
    nomes = re.compile(r"SkCanvas::(?:draw|saveLayer)|CanvasRenderingContext2D::FinalizeFrame")
    janelas = {}
    dentro = []
    for e in sorted(eventos, key=lambda e: e["ts"]):
        nome = e["name"]
        if nome.startswith("f68:"):
            _, lado, posicao, marco = nome.split(":")
            if marco == "início":
                janelas[lado, int(posicao)] = e["ts"], e["pid"], e["tid"]
                dentro = []
            elif 1 <= int(posicao) <= 16:
                inicio, pid, tid = janelas[lado, int(posicao)]
                uniao = 0
                fim = inicio
                chamadas = Counter()
                for evento in dentro:
                    if (evento["pid"], evento["tid"]) != (pid, tid):
                        continue
                    a, b = evento["ts"], min(e["ts"], evento["ts"] + evento["dur"])
                    if evento["name"] != "CanvasRenderingContext2D::FinalizeFrame":
                        chamadas[evento["name"]] += 1
                    uniao += max(0, b - max(a, fim))
                    fim = max(b, fim)
                janelas[lado, int(posicao)] = {"ms": uniao / 1000, "primitivas": sum(chamadas.values())}
        elif e.get("dur") and nomes.search(nome):
            dentro.append(e)
    resumo = {
        lado: {campo: median(janelas[lado, i][campo] for i in range(1, 17)) for campo in ("ms", "primitivas")}
        for lado in ("A1", "A2", "B")
    }
    medidas = ("A1", "A2", "B")
    pares = [[janelas[lado, i] for lado in medidas] for i in range(1, 17)]
    resumo["quadros com outra contagem Skia"] = sum(
        len({lado["primitivas"] for lado in par}) > 1 for par in pares
    )
    return resumo


def contrastes(dado, metrica):
    a1, a2, b = (
        [median(q[metrica] for q in posicao) for posicao in zip(
            *(movimentos(replay[lado]) for replay in dado["amostras"]), strict=True,
        )] for lado in range(3)
    )
    a = [(x + y) / 2 for x, y in zip(a1, a2)]
    ganho = median(100 * (x - y) / x for x, y in zip(a, b))
    aa = median(100 * abs(x - y) / z for x, y, z in zip(a1, a2, a))
    delta = median(x - y for x, y in zip(a, b))
    return median(a), median(b), ganho, aa, delta


def relatar(caminho):
    grupos = defaultdict(list)
    abrir = gzip.open if caminho.endswith(".gz") else open
    with abrir(caminho, "rt", encoding="utf-8") as arquivo:
        print(caminho)
        for linha in arquivo:
            d = json.loads(linha)
            if "contagens" in d:
                a1, a2, b = d["contagens"]
                for a, controle, candidata in zip(movimentos(a1), movimentos(a2), movimentos(b), strict=True):
                    assert a["comandos"] == controle["comandos"] == candidata["comandos"]
                print(d["caso"], d["taxa"], "chamadas por quadro",
                      mean(sum(q["comandos"]["comandos"].values()) for q in movimentos(a1)))
                for tipo in ("redundantes", "semAlteracao"):
                    print(" ", tipo, json.dumps(amplitudes(a1, tipo), ensure_ascii=False))
                if d.get("eventos"):
                    print("  trace da leitura", rastro(d["eventos"]))
            if "provaRGBA" in d:
                print(d["caso"], d["taxa"], "RGBA", d["provaRGBA"])
            if "rodada" in d:
                grupos[d["caso"], d["taxa"]].append(d)
    for (caso, taxa), grupo in grupos.items():
        print(caso, taxa, len(grupo), "pares")
        for metrica in ("total", "desenho", "flush"):
            a, b, ganhos, aa, deltas = zip(*(contrastes(d, metrica) for d in grupo))
            print(f"  {metrica:<7} {median(a):.2f} → {median(b):.2f} ms | delta {median(deltas):+.2f} ms"
                  f" | {median(ganhos):+.2f}% | A/A {max(aa):.2f}% | {sum(g > 0 for g in ganhos)}/{len(grupo)}")
        flush = median(contrastes(d, "flush")[4] for d in grupo)
        total = median(contrastes(d, "total")[0] for d in grupo)
        print(f"  delta do replay em relação ao evento da fita: {100 * flush / total:+.2f}%")


for caminho in sys.argv[1:]:
    relatar(caminho)
