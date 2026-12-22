"""Mapa das diferenças: quadro comum escurecido com os pixels alterados em magenta.

Uso: python3 -I mapa.py saida.png caso quadro hash [hash...]
"""
import pathlib
import struct
import sys
import zlib

sys.argv, args = sys.argv[:1], sys.argv[1:]
AQUI = pathlib.Path(__file__).resolve().parent
exec((AQUI / "analisar.py").read_text().split("linhas = [")[0])
import collections
import gzip
import json

exec("def comuns():" + (AQUI / "analisar.py").read_text().split("def comuns():")[1].split("def fisher")[0])
W, H = 1280, 720


def ler(prefixo):
    f = next(f for p in ("rgba", "comuns") for f in (DADOS / p).glob(prefixo + "*.rgba.gz"))
    return gzip.decompress(f.read_bytes())


saida, caso, quadro, *hashes = args
base = ler(COMUM[caso][int(quadro)])
img = bytearray()
for i in range(0, len(base), 4):
    img += bytes(v // 2 for v in base[i:i + 3])
for h in hashes:
    b = ler(h)
    for i in range(0, len(base), 4):
        if base[i:i + 4] != b[i:i + 4]:
            img[i // 4 * 3:i // 4 * 3 + 3] = b"\xff\x00\xff"


def bloco(tipo, dados):
    return struct.pack(">I", len(dados)) + tipo + dados + struct.pack(">I", zlib.crc32(tipo + dados))


cru = b"".join(b"\0" + bytes(img[y * W * 3:(y + 1) * W * 3]) for y in range(H))
pathlib.Path(saida).write_bytes(b"\x89PNG\r\n\x1a\n" + bloco(b"IHDR", struct.pack(">IIBBBBB", W, H, 8, 2, 0, 0, 0))
                                + bloco(b"IDAT", zlib.compress(cru)) + bloco(b"IEND", b""))
