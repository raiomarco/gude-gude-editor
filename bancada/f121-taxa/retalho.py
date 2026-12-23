"""Descreve as variantes da Cima4 DPR 2: a da candidata (campanha) e a da base (acervo da F121).
Uso: python3 retalho.py <rgba do acervo> ; grava dados/mapas/*.png (ampliação 8x da diferença)."""
import gzip, json, pathlib, struct, sys, zlib
import numpy as np
D = pathlib.Path(__file__).resolve().parent / "dados"
R = pathlib.Path(sys.argv[1])
idx = dict((l.split("\t")[0], l.split("\t")[1]) for l in open(R / "indice.tsv"))
def ler(pref):
    f = next((D / "rgba").glob(pref + "*"), None)
    if f: return np.frombuffer(gzip.decompress(f.read_bytes()), np.uint8).reshape(2160, 3840, 4)
    n = next(k for k in idx if k.startswith(pref)); ref = idx[n]
    a = np.frombuffer(gzip.decompress((R / (n if ref == "-" else ref)).read_bytes()), np.uint8).copy()
    if ref != "-":
        d = np.frombuffer(gzip.decompress((R / (n + ".diff.gz")).read_bytes()), np.dtype([("i", "<u4"), ("v", "u1")]))
        a[d["i"]] = d["v"]
    return a.reshape(2160, 3840, 4)
def png(nome, a):
    h, w = a.shape[:2]
    b = b"".join(b"\0" + l.tobytes() for l in a)
    c = lambda t, x: struct.pack(">I", len(x)) + t + x + struct.pack(">I", zlib.crc32(t + x))
    (D / "mapas").mkdir(exist_ok=True)
    (D / "mapas" / nome).write_bytes(b"\x89PNG\r\n\x1a\n" + c(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + c(b"IDAT", zlib.compress(b, 6)) + c(b"IEND", b""))
comum = ler("db9ffca1").astype(int)
for lado, h in (("candidata", "1d6af7db"), ("v297-acervo", "06c502ca")):
    a = ler(h).astype(int); d = np.abs(a - comum).max(2); y, x = np.nonzero(d)
    print(lado, h, "px", len(x), "max", d.max(), "alfa muda", bool((a[..., 3] != comum[..., 3]).any()), "caixa", x.min(), y.min(), x.max(), y.max(),
          "níveis", {n: int((d >= n).sum()) for n in (1, 2, 4, 8, 16, 26)}, "sinal médio", round(float((a - comum)[..., :3][d > 0].mean()), 2))
    s = np.s_[150:1470, 1440:2680]
    png(f"C1-{lado}-diferenca.png", np.clip(d[s] * 8, 0, 255).astype(np.uint8)[..., None].repeat(3, 2))
    png(f"C1-{lado}-imagem.png", a[s][..., :3].astype(np.uint8))
png("C1-comum-imagem.png", comum[150:1470, 1440:2680, :3].astype(np.uint8))
for r in map(json.loads, open(D / "rtx.jsonl")):
    if r["cond"] == "C" and any(v["id"] == "direita" for v in r["variantes"]):
        print("trio", r["n"], r["inicio"], "ordem", r["ordem"], "load", r["load"], "s", r["s"])
