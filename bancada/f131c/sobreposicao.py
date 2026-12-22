"""Os pixels alterados nas variantes da candidata também aparecem em variantes da v2.97?

Uso: python3 -I sobreposicao.py
Cada alteração é (posição do pixel, RGBA da variante, RGBA comum). Compara no
mesmo quadro e em qualquer quadro (a câmera fica parada em trechos).
"""
import collections
import gzip
import json
import pathlib

AQUI = pathlib.Path(__file__).resolve().parent
DADOS = AQUI / "dados"
ref = json.loads((DADOS / "referencia.json").read_text())


def ler(h):
    f = next(f for p in ("rgba", "comuns") for f in [DADOS / p / f"{h}-1280x720.rgba.gz"] if f.exists())
    return gzip.decompress(f.read_bytes())


def alteracoes(caso, quadro, h):
    a, b = ler(h), ler(ref[caso][quadro])
    saida = set()
    for y in range(720):
        i0 = y * 5120
        if a[i0:i0 + 5120] != b[i0:i0 + 5120]:
            saida.update((i, a[i:i + 4], b[i:i + 4]) for i in range(i0, i0 + 5120, 4) if a[i:i + 4] != b[i:i + 4])
    return saida


lados = collections.defaultdict(set)
for linha in (DADOS / "campanha.jsonl").read_text().split("\n"):
    if not linha:
        continue
    r = json.loads(linha)
    for v in r["variantes"]:
        lado = "candidata" if v["pos"] == 3 and r["cond"] == "i" else "v2.97"
        lados[(v["caso"], v["quadro"], v["hash"])].add(lado)
delta = {k: alteracoes(*k) for k in lados}
base = [k for k, l in lados.items() if "v2.97" in l]

print("| quadro | hash só da candidata | pixels | também na v2.97, mesmo quadro | também na v2.97, qualquer quadro |")
print("|---|---|---|---|---|")
for k in sorted(k for k, l in lados.items() if l == {"candidata"}):
    mesmo = set().union(*[delta[b] for b in base if b[:2] == k[:2]] or [set()])
    todos = set().union(*[delta[b] for b in base])
    n = len(delta[k])
    print(f"| {k[0]} {k[1]} | {k[2][:8]} | {n} | {len(delta[k] & mesmo)} | {len(delta[k] & todos)} |")

print("\nMesma conta para cada variante da v2.97 contra as OUTRAS variantes da v2.97 (controle):")
print("| quadro | hash | pixels | em outra variante da v2.97 |")
print("|---|---|---|---|")
for k in sorted(base):
    outros = set().union(*[delta[b] for b in base if b != k])
    print(f"| {k[0]} {k[1]} | {k[2][:8]} | {len(delta[k])} | {len(delta[k] & outros)} |")
