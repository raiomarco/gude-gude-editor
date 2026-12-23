"""Tabelas, Fisher (uma cauda), alcance da amostra e pixels. Uso: python3 -I analisar.py [etapa] [--pixels]"""
import collections, gzip, json, math, pathlib, sys
from concurrent.futures import ProcessPoolExecutor
D = pathlib.Path(__file__).resolve().parent / "dados"
etapa = next((a for a in sys.argv[1:] if a[0] != "-"), "rtx")
ALVOS = {"A": ["fea009ef"], "B": ["608ffeef", "d01e8ee7"], "C": ["1d6af7db", "bcd6f21d", "2540bd95"]}
NOMES = {"ctl-base": "v2.97 (trio plantado)", "ctl-v297w": "2º controle (trio plantado)", "ctl-curto1": "plantado 1 px", "ctl-curto2": "plantado 2 px", "base": "v2.97", "v297w": "v2.97 (2º controle)", "direita": "candidata", "curto1": "plantado 1 px", "curto2": "plantado 2 px"}
L = [json.loads(l) for l in (D / f"{etapa}.jsonl").read_text().split("\n") if l]
ok = [r for r in L if r["ok"]]


def fisher(a, n1, c, n2):
    """P(candidata >= a) dado o total de páginas com variante."""
    k = a + c
    return sum(math.comb(n1, x) * math.comb(n2, k - x) for x in range(a, min(n1, k) + 1) if k - x <= n2) / math.comb(n1 + n2, k)


def alcance(n1, c, n2, poder=.8):
    """Menor taxa da candidata que reprovaria em 80% das vezes, com o controle na taxa vista."""
    corte = next((a for a in range(n1 + 1) if fisher(a, n1, c, n2) < .05), None)
    if corte is None:
        return None
    for m in range(1, 1001):
        p = m / 1000
        if 1 - sum(math.comb(n1, x) * p**x * (1 - p)**(n1 - x) for x in range(corte)) >= poder:
            return corte, p
    return corte, 1


est = collections.defaultdict(collections.Counter)
for r in ok:
    est[r["cond"]].update(r["estados"])
print(f"trios {len(L)}, válidos {len(ok)}; {L[0]['inicio']} a {L[-1]['inicio']}; load1 {min(r['load'] for r in L)} a {max(r['load'] for r in L)}")
for r in L:
    if not r["ok"]:
        print("falhou", r["n"], r["cond"], r["alvo"], (r.get("erro") or r.get("stderr", ""))[:200])
print("estados distintos por condição:", {c: len(e) for c, e in est.items()})
print("\n| cond. | lado | páginas | com variante | taxa | variantes distintas |\n|---|---|---:|---:|---:|---:|")
pag, com, var = collections.Counter(), collections.Counter(), collections.defaultdict(collections.Counter)
for r in ok:
    for k, i in enumerate(r["ordem"]):
        # os controles dos trios plantados não entram na conta da candidata
        g = (r["cond"], i if r["alvo"] == "direita" else "ctl-" + i)
        pag[g] += 1
        vs = [v for v in r["variantes"] if v["pos"] == k]
        com[g] += bool(vs)
        for v in vs:
            var[(r["cond"], v["quadro"], v["hash"])][g[1]] += 1
for g in sorted(pag):
    d = {h for (c, _, h), q in var.items() if c == g[0] and q[g[1]]}
    print(f"| {g[0]} | {NOMES.get(g[1], g[1])} | {pag[g]} | {com[g]} | {100 * com[g] / pag[g]:.1f}% | {len(d)} |")
print()
conds = sorted({g[0] for g in pag})
for t in conds + (["ABC"] if set("ABC") <= set(conds) else []):
    cs = list(t) if t == "ABC" else [t]
    s = lambda f, *ids: sum(f[(c, i)] for c in cs for i in ids)
    a, n = s(com, "direita"), s(pag, "direita")
    if not n:
        continue
    c, m = s(com, "base", "v297w"), s(pag, "base", "v297w")
    c2, m2 = s(com, "v297w"), s(pag, "v297w")
    print(f"{t}: candidata {a}/{n} x v2.97 {c}/{m}, p = {fisher(a, n, c, m):.3f}; só 2º controle {c2}/{m2}, p = {fisher(a, n, c2, m2):.3f}; alcance (corte, taxa com 80%): {alcance(n, c, m)}")
    for x in ("curto1", "curto2"):
        p, q = s(com, "ctl-" + x), s(pag, "ctl-" + x)
        if q:
            print(f"   {NOMES[x]}: {p}/{q}, p = {fisher(p, q, c, m):.2e}")
print("\nhashes da F121:")
for c, hs in ALVOS.items():
    for h in hs:
        print(" ", c, h, next((dict(q) for (cc, _, x), q in var.items() if cc == c and x.startswith(h)), "não voltou"))
rep = [(k, dict(q)) for k, q in var.items() if q["direita"] >= 2 and not any(q[x] for x in ("base", "v297w", "ctl-base", "ctl-v297w"))]
print("repetidos só na candidata:", rep or "nenhum")


def par(t):
    import numpy as np
    (c, i, h), q, comum, wh = t
    def ler(x):
        f = D / "rgba" / f"{x}-{wh}.rgba.gz"
        w, a = map(int, wh.split("x"))
        return np.frombuffer(gzip.decompress(f.read_bytes()), np.uint8).reshape(a, w, 4).astype(int) if f.exists() else None
    a, b = ler(h), ler(comum)
    if a is None or b is None:
        return f"| {c} | {i} | {h[:8]} | {q} | sem RGBA |", c, q, None
    d = np.abs(a - b).max(2); y, x = np.nonzero(d)
    return (f"| {c} | {i} | {h[:8]} | {', '.join(f'{NOMES.get(k, k)} {n}' for k, n in q.items())} | {len(x)} | {d.max()} | {d[d > 0].mean():.2f} | {int((d > 3).sum())} | {x.min()},{y.min()} a {x.max()},{y.max()} |", c, q, int(d.max()))


if "--pixels" in sys.argv:
    COMUM = json.loads((pathlib.Path.home() / ".cache/gude-f121t/comum.json").read_text())
    S = {"A": ("cortes-rtx-2-2-w1/tudo-caro-queda-2-1280x720", "2560x1440"), "B": ("f73-rtx-1-2-w1/cima4-normal-1-1920x1080", "1920x1080"), "C": ("f73-rtx-2-2-w0/cima4-normal-2-1920x1080", "3840x2160")}
    ts = [(k, dict(q), COMUM[S[k[0]][0]][k[1]], S[k[0]][1]) for k, q in sorted(var.items()) if k[0] in S]
    print("\n| cond. | índice | hash | lados | pixels | máximo | média | acima de 3 | caixa |\n|---|---:|---|---|---:|---:|---:|---:|---|")
    maior = collections.defaultdict(int)
    with ProcessPoolExecutor(4) as ex:
        for l, c, q, m in ex.map(par, ts):
            print(l)
            for lado in q:
                if m: maior[(c, NOMES.get(lado, lado))] = max(maior[(c, NOMES.get(lado, lado))], m)
    print("\nmáximo por lado:", dict(maior))
