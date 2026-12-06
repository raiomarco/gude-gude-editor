#!/usr/bin/env python3
import json
import sys
from pathlib import Path

from PIL import Image, ImageChops


def diferenca(a, b):
    with Image.open(a) as arq_a, Image.open(b) as arq_b:
        img_a, img_b = arq_a.convert('RGBA'), arq_b.convert('RGBA')
        assert img_a.size == img_b.size
        caixa = ImageChops.difference(img_a, img_b).getbbox(alpha_only=False)
        if caixa is None:
            return []
        x1, y1, x2, y2 = caixa
        pixels_a, pixels_b = img_a.load(), img_b.load()
        return [(x, y, pixels_a[x, y], pixels_b[x, y])
                for y in range(y1, y2) for x in range(x1, x2) if pixels_a[x, y] != pixels_b[x, y]]


def resumo(pixels):
    if not pixels:
        return {'pixels': 0}
    xs, ys, _, _ = zip(*pixels)
    meio = (max(ys) + min(ys)) / 2
    grupos = []
    for grupo in ([p for p in pixels if p[1] < meio], [p for p in pixels if p[1] >= meio]):
        if grupo:
            x, y, _, _ = zip(*grupo)
            grupos.append([min(x), min(y), max(x), max(y), len(grupo)])
    return {'pixels': len(pixels), 'caixa': [min(xs), min(ys), max(xs), max(ys)], 'grupos': grupos,
            'maxCanal': max(abs(a - b) for _, _, antes, depois in pixels for a, b in zip(antes, depois))}


pasta, ref, outro, *ladrilhos = sys.argv[1:]
diretorio = Path(pasta)
for fase in ('pronto-1', 'pronto-2', 'pronto-3', 'largou-1', 'largou-2', 'largou-3'):
    registro = {'fase': fase}
    for superficie, sufixo in [('janela', ''), ('canvas', '-canvas')]:
        registro[superficie] = resumo(diferenca(diretorio / f'{ref}-{fase}{sufixo}.png',
                                               diretorio / f'{outro}-{fase}{sufixo}.png'))
    print(json.dumps(registro))

if ladrilhos:
    ref, outro = ladrilhos
    for arquivo in sorted(diretorio.glob(f'{ref}-ladrilho-*.png')):
        chave = arquivo.stem.removeprefix(f'{ref}-ladrilho-')
        pixels = diferenca(arquivo, diretorio / f'{outro}-ladrilho-{chave}.png')
        print(json.dumps({'ladrilho': chave.replace('_', '|'), 'pixels': pixels}))
