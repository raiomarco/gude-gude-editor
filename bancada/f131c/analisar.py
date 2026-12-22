"""Tabelas, Fisher e pixels da F131c.

Uso: python3 -I analisar.py [pasta com os RGBA comuns]
Com a pasta, grava em dados/comuns os quadros comuns que servem de par às
variantes (necessário só uma vez). Depois o programa roda só com o acervo.
"""
import collections
import gzip
import json
import math
import pathlib
import shutil
import sys

AQUI = pathlib.Path(__file__).resolve().parent
DADOS = AQUI / "dados"
W, H = 1280, 720

linhas = [json.loads(l) for l in (DADOS / "campanha.jsonl").read_text().split("\n") if l]
ok = [r for r in linhas if r["ok"] and r["marcas_iguais"]]


def comuns():
    """Hash comum por caso e quadro, tirado da série original da F131."""
    fonte = AQUI.parent / "f131/dados/imagem/treze-canhoes-rtx-1-2-w1.jsonl.gz"
    x = [json.loads(l) for l in gzip.open(fonte, "rt")]
    saida = {}
    for queda, chave in ((False, "normal"), (True, "queda")):
        c = [r["hashes"] for r in x if r["tipo"] == "controle" and r["caso"]["queda"] is queda]
        saida[chave] = [collections.Counter(h[i] for h in c).most_common(1)[0][0] for i in range(len(c[0]))]
    return saida


COMUM = comuns()


def fisher(a, b, c, d):
    """Teste exato bilateral da tabela [[a, b], [c, d]]."""
    n1, n2, k = a + b, c + d, a + c
    if not n1 or not n2:
        return 1.0

    def p(x):
        return math.comb(n1, x) * math.comb(n2, k - x) / math.comb(n1 + n2, k)

    obs = p(a)
    return min(1.0, sum(p(x) for x in range(max(0, k - n2), min(n1, k) + 1) if p(x) <= obs * (1 + 1e-9)))


def lado(r, pos):
    if pos < 3:
        return "v2.97"
    return "candidata" if r["cond"] == "i" else "v2.97"


print(f"repetições: {len(linhas)}; válidas: {len(ok)}; "
      f"(i) {sum(r['cond'] == 'i' for r in ok)}, (ii) {sum(r['cond'] == 'ii' for r in ok)}")
print(f"primeira {linhas[0]['inicio']}, última {linhas[-1]['inicio']}; "
      f"carga {min(r['load'] for r in ok)} a {max(r['load'] for r in ok)}")
for r in linhas:
    if r not in ok:
        print("descartada", r["n"], r["cond"], r.get("erro", "")[:300], "marcas", r["marcas_iguais"])
chaves = {(k, t["estado"], t["prefixo"], t["quadros"]) for r in ok for k, t in r["trios"].items()}
print("estados distintos:", sorted((k, e[:8], p[:8], q) for k, e, p, q in chaves))


def afetada(r, pos, caso=None, quadro=None):
    return any(v["pos"] == pos and (caso is None or v["caso"] == caso) and
               (quadro is None or v["quadro"] == quadro) for v in r["variantes"])


recortes = [("qualquer quadro", {}), ("normal (76 quadros)", {"caso": "normal"}),
            ("queda (índices 0 a 12)", {"caso": "queda"}), ("queda, quadro 10", {"caso": "queda", "quadro": 10})]
for titulo, filtro in recortes:
    print(f"\n## páginas com variante: {titulo}")
    grupos = collections.Counter()
    total = collections.Counter()
    for r in ok:
        for pos in (1, 2, 3):
            g = (r["cond"], pos, lado(r, pos))
            total[g] += 1
            grupos[g] += afetada(r, pos, **filtro)
    print("| condição | posição | lado | páginas | com variante | taxa |")
    print("|---|---|---|---|---|---|")
    for g in sorted(total):
        print(f"| ({g[0]}) | {g[1]} | {g[2]} | {total[g]} | {grupos[g]} | {100 * grupos[g] / total[g]:.1f}% |")

    def soma(cond=None, pos=None, l=None):
        gs = [g for g in total if (cond is None or g[0] == cond) and (pos is None or g[1] == pos)
              and (l is None or g[2] == l)]
        k = sum(grupos[g] for g in gs)
        return k, sum(total[g] for g in gs) - k

    for nome, x, y in (("candidata x v2.97 (todas as páginas)", soma(l="candidata"), soma(l="v2.97")),
                       ("posição 3: candidata (i) x v2.97 (ii)", soma("i", 3), soma("ii", 3)),
                       ("posições 1 e 2: (i) x (ii)",
                        tuple(map(sum, zip(soma("i", 1), soma("i", 2)))),
                        tuple(map(sum, zip(soma("ii", 1), soma("ii", 2)))))):
        print(f"{nome}: {x[0]}/{sum(x)} x {y[0]}/{sum(y)}, p = {fisher(*x, *y):.3f}")

print("\n## variantes por caso, quadro e hash")
tab = collections.defaultdict(collections.Counter)
for r in ok:
    for v in r["variantes"]:
        tab[(v["caso"], v["quadro"], v["hash"])][f"({r['cond']}) p{v['pos']} {lado(r, v['pos'])}"] += 1
for chave, c in sorted(tab.items()):
    print(chave[0], chave[1], chave[2][:8], dict(c))
for alvo in ("aad3b9de", "0708de4b"):
    n = sum(v["hash"].startswith(alvo) for r in ok for v in r["variantes"])
    print(alvo, "saiu", n, "vez(es)")


def ler(h):
    for pasta in (DADOS / "rgba", DADOS / "comuns"):
        f = pasta / f"{h}-{W}x{H}.rgba.gz"
        if f.exists():
            return gzip.decompress(f.read_bytes())
    return None


if len(sys.argv) > 1:
    (DADOS / "comuns").mkdir(exist_ok=True)
    for caso, quadro, _ in tab:
        nome = f"{COMUM[caso][quadro]}-{W}x{H}.rgba.gz"
        shutil.copy(pathlib.Path(sys.argv[1]) / nome, DADOS / "comuns" / nome)

print("\n## pixels contra o quadro comum")
print("| caso | quadro | hash | pixels | caixa x0,y0 a x1,y1 | maior diferença R,G,B,A | média do máximo por pixel |")
print("|---|---|---|---|---|---|---|")
for caso, quadro, h in sorted(tab):
    a, b = ler(h), ler(COMUM[caso][quadro])
    if a is None or b is None:
        print("sem RGBA", h[:8])
        continue
    n, soma_max, maior = 0, 0, [0, 0, 0, 0]
    xs, ys = [], []
    for y in range(H):
        i0 = y * W * 4
        if a[i0:i0 + W * 4] == b[i0:i0 + W * 4]:
            continue
        for x in range(W):
            i = i0 + x * 4
            if a[i:i + 4] != b[i:i + 4]:
                d = [abs(a[i + c] - b[i + c]) for c in range(4)]
                maior = [max(m, v) for m, v in zip(maior, d)]
                n += 1
                soma_max += max(d)
                xs.append(x)
                ys.append(y)
    print(f"| {caso} | {quadro} | {h[:8]} | {n} | {min(xs)},{min(ys)} a {max(xs)},{max(ys)} | "
          f"{','.join(map(str, maior))} | {soma_max / n:.1f} |")
