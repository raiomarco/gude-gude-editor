#!/usr/bin/env python3
import gzip
import json
import sys
from pathlib import Path

def medida(caminho):
    dados = Path(caminho).read_bytes()
    return {
        "arquivo": str(caminho),
        "bytes": len(dados),
        "gzip": len(gzip.compress(dados, compresslevel=9, mtime=0)),
    }

base, simd = sys.argv[1], sys.argv[2]
print(json.dumps({
    "v300": medida(base),
    "simd": medida(simd),
}, ensure_ascii=False))
