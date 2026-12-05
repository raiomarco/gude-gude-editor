import csv
import json
import math
import sys
from pathlib import Path
from statistics import median

import numpy as np
from PIL import Image, ImageDraw, ImageFont

temporarios, entrega = map(Path, sys.argv[1:3])
comparacoes = entrega / "comparacoes"
comparacoes.mkdir(parents=True, exist_ok=True)
chaves = ("pista", "quantas", "camera", "modo", "dpr")


def carregar(lado):
    medicoes = {}
    for linha in (temporarios / f"{lado}.jsonl").read_text().splitlines():
        caso = json.loads(linha)
        if "chave" not in caso:
            continue
        caso["quantas"] = int(caso["chave"].split("/")[1])
        if "cpuBolinhas" not in caso:
            caso["cpuBolinhas"] = caso["bolinhas"]
        chave = tuple(caso[k] for k in chaves)
        medicoes.setdefault(chave, []).append(caso)
    return medicoes


def p95(valores):
    return sorted(valores)[math.ceil(len(valores) * 0.95) - 1]


def resumir(destino, lado, amostras):
    for metrica, campo in [
        ("bolinhas", "cpuBolinhas"), ("quadro", "custos"), ("raf", "cadencia"),
        ("fisica", "fisica"), ("gpu", "gpuBolinhas"),
    ]:
        valores = [v for a in amostras for v in a.get(campo) or []]
        if valores:
            destino[f"{metrica}_{lado}_p50_ms"] = round(median(valores), 3)
            destino[f"{metrica}_{lado}_p95_ms"] = round(p95(valores), 3)
    parcelas = [100 * b / quadro for a in amostras for b, quadro in zip(a["cpuBolinhas"], a["custos"]) if quadro]
    destino[f"parte_bolinhas_{lado}_p50_pct"] = round(median(parcelas), 1)


def abrir_par(nome):
    return tuple(Image.open(temporarios / lado / f"{nome}.png").convert("RGB") for lado in ("2d", "gl"))


def pixels(imagens):
    a, b = [np.asarray(im, dtype=np.int16) for im in imagens]
    delta = np.abs(a - b).max(axis=2)
    return {
        "pixels_diferentes_pct": round(100 * np.count_nonzero(delta) / delta.size, 4),
        "pixels_delta_maior_8_pct": round(100 * np.count_nonzero(delta > 8) / delta.size, 4),
    }


def tabela(caminho, linhas):
    colunas = list(dict.fromkeys(k for linha in linhas for k in linha))
    with caminho.open("w", newline="") as f:
        escritor = csv.DictWriter(f, colunas, delimiter="\t", lineterminator="\n")
        escritor.writeheader()
        escritor.writerows(linhas)


def painel(arquivo, provas, largura=640, recortar=False, lados=("Canvas 2D", "WebGL2")):
    altura = round(largura * 9 / 16)
    legenda = 34
    imagem = Image.new("RGB", (largura * len(lados), len(provas) * (altura + legenda)), "#171a21")
    desenhar = ImageDraw.Draw(imagem)
    fonte = ImageFont.truetype("DejaVuSans.ttf", 15)
    for i, (titulo, imagens) in enumerate(provas):
        y = i * (altura + legenda)
        for j, (lado, prova) in enumerate(zip(lados, imagens)):
            if recortar:
                cx, cy = prova.width // 2, prova.height // 2
                prova = prova.crop((cx - 550, cy - 309, cx + 550, cy + 309))
            prova = prova.resize((largura, altura), Image.Resampling.LANCZOS)
            imagem.paste(prova, (largura * j, y + legenda))
            desenhar.text((12 + largura * j, y + 8), f"{lado} · {titulo}", font=fonte, fill="white")
    imagem.save(comparacoes / f"{arquivo}.png", optimize=True)


base, gl = carregar("2d"), carregar("gl")
assert base.keys() == gl.keys() and len(base) == 32
linhas, paineis = [], {}
for chave, amostras in base.items():
    a, b = amostras[0], gl[chave][0]
    assert all(a[k] == b[k] for k in ("assinatura", "cam", "vivas", "visiveis")), (a, b)
    pista, quantas, camera, modo, dpr = chave
    imagens = abrir_par(f"{pista}-{quantas}-{camera}-{modo}-{dpr}")
    linha = dict(zip(chaves, chave), vivas=a["vivas"], visiveis=a["visiveis"], assinatura=a["assinatura"], **pixels(imagens))
    resumir(linha, "2d", amostras)
    resumir(linha, "gl", gl[chave])
    linhas.append(linha)
    paineis.setdefault(f"{pista}-{quantas}-dpr{dpr}", []).append((f"{modo} · {camera}", imagens))
tabela(entrega / "matriz.tsv", linhas)
for arquivo, provas in paineis.items():
    painel(arquivo, provas)

linhas = []
for nome in ("pinos", "canhao", "portal"):
    base, gl = abrir_par(nome)
    sobreposto = Image.open(temporarios / "gl" / f"{nome}-sobreposto.png").convert("RGB")
    linhas.append({"peca": nome, **pixels((base, gl)),
                   **{f"sobreposto_{k}": v for k, v in pixels((base, sobreposto)).items()}})
    painel(nome, [(nome, (base, sobreposto, gl))], largura=480, recortar=True,
           lados=("Canvas 2D", "WebGL2 só por cima", "WebGL2 entre os dois planos"))
tabela(entrega / "oclusao.tsv", linhas)
