"""Confere o SHA-256 RGBA e quantifica a diferença entre as três capturas."""
from hashlib import sha256
from pathlib import Path
import sys

from PIL import Image

origem = Path(sys.argv[1])
base = Image.open(origem / "base.png").convert("RGBA")
print("imagem\tsha-rgba\tpixels-distintos\tbbox-x1-y1-x2-y2-exclusivos\tdelta-maximo")
print("base.png", sha256(base.tobytes()).hexdigest(), 0, "—", 0, sep="\t")
for caminho in sorted(origem.glob("candidata-*.png")):
    imagem = Image.open(caminho).convert("RGBA")
    assert imagem.size == base.size
    sha = sha256(imagem.tobytes()).hexdigest()
    assert sha.startswith(caminho.stem.removeprefix("candidata-"))
    origem_px, alvo_px = base.getdata(), imagem.getdata()
    dif = [(i, max(abs(x - y) for x, y in zip(a, b)))
           for i, (a, b) in enumerate(zip(origem_px, alvo_px)) if a != b]
    xs, ys = zip(*[(i % base.width, i // base.width) for i, _ in dif])
    limites = f"{min(xs)},{min(ys)},{max(xs)+1},{max(ys)+1}"
    print(caminho.name, sha, len(dif), limites, max(n for _, n in dif), sep="\t")
