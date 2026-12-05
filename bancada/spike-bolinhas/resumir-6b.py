import csv
import gzip
import json
import math
import sys
from collections import defaultdict
from pathlib import Path
from statistics import median

import numpy as np
from PIL import Image, ImageDraw, ImageFont


CAMPOS = ("pista", "bolinhas", "camera", "modo", "dpr")
LADOS = ("v27", "2d", "gl6", "gl")
METRICAS = {"raf": "cadencia", "cpu": "custos", "bolinhas_cpu": "cpuBolinhas", "bolinhas_gpu": "gpuBolinhas"}
EVENTOS = {
    "raf_js": ("CrRendererMain", "FireAnimationFrame"),
    "commit": ("CrRendererMain", "Commit"),
    "readback": ("CrRendererMain", "GLES2::ReadPixels"),
    "espera_readback": ("CrRendererMain", "ImplementationBase::WaitForCmd"),
    "espera_token": ("CrRendererMain", "CommandBufferProxyImpl::WaitForToken"),
    "quad_software": ("VizCompositorThread", "SoftwareRenderer::DoDrawQuad"),
    "raster_gpu": ("CrGpuMain", "RasterDecoderImpl::DoRasterCHROMIUM"),
    "swap_skia": ("VizCompositorThread", "SkiaRenderer::SwapBuffers"),
}


def tabela(caminho, linhas):
    colunas = list(dict.fromkeys(k for linha in linhas for k in linha))
    with caminho.open("w", newline="") as arquivo:
        escritor = csv.DictWriter(arquivo, colunas, delimiter="\t", lineterminator="\n", restval="NA")
        escritor.writeheader()
        escritor.writerows(linhas)


def medidas(caminho):
    for linha in caminho.read_text().splitlines():
        amostra = json.loads(linha)
        if "cadencia" in amostra:
            yield amostra


def percentis(valores):
    ordenados = sorted(valores)
    return round(median(ordenados), 3), round(ordenados[math.ceil(len(ordenados) * 0.95) - 1], 3)


def pixels(a, b):
    def rgb(caminho):
        with Image.open(caminho) as imagem:
            return np.asarray(imagem.convert("RGB"), dtype=np.int16)

    delta = np.abs(rgb(a) - rgb(b)).max(axis=2)
    return tuple(round(100 * np.count_nonzero(delta > limite) / delta.size, 5) for limite in (0, 8)) + (int(delta.max()),)


def perf(amostras):
    resultado = {}
    for nome, campo in METRICAS.items():
        valores = [v for a in amostras for v in (a.get(campo) or [])]
        if valores:
            p50, p95 = percentis(valores)
            resultado.update({f"{nome}_p50_ms": p50, f"{nome}_p95_ms": p95})
    return resultado


def matriz(pasta, ambiente):
    por_caso = defaultdict(lambda: defaultdict(list))
    for lado in LADOS:
        for amostra in medidas(pasta / f"{lado}.jsonl"):
            por_caso[tuple(amostra[k] for k in CAMPOS)][lado].append(amostra)
    assert len(por_caso) == 16
    for caso, por_lado in por_caso.items():
        base = por_lado["gl6"][0]
        for lado in LADOS:
            amostras = por_lado[lado]
            atual = amostras[0]
            mesmas = all(atual[k] == base[k] for k in ("cam", "vivas", "visiveis", "assinatura"))
            if lado != "v27":
                assert mesmas, (caso, lado)
            linha = dict(zip(CAMPOS, caso), ambiente=ambiente, lado=lado, quadros=sum(len(a["cadencia"]) for a in amostras),
                         assinatura=atual["assinatura"], mesma_cena_spike6=mesmas, visiveis=atual["visiveis"],
                         superficie="×".join(map(str, atual.get("superficie") or [])), **perf(amostras))
            if lado != "gl":
                pista, bolinhas, camera, modo, dpr = caso
                nome = f"{pista}-{bolinhas}-{camera}-{modo}-{dpr}.png"
                linha["delta_6b_pct"], linha["delta_6b_maior_8_pct"], linha["delta_6b_maximo"] = pixels(
                    pasta / lado / nome, pasta / "gl" / nome)
            yield linha


def perfil(caminho):
    eventos = json.loads(caminho.read_text())["traceEvents"]
    marcas = sorted(e["ts"] for e in eventos if e["name"].startswith("gude:inicio:") or e["name"] == "gude:ultimo-raf")
    threads = {(e["pid"], e["tid"]): e["args"]["name"] for e in eventos if e["name"] == "thread_name"}
    por_evento = defaultdict(list)
    for evento in eventos:
        if evento["ph"] == "X":
            chave = (threads.get((evento["pid"], evento["tid"])), evento["name"])
            if chave in EVENTOS.values():
                por_evento[chave].append(evento)
    for i, (inicio, fim) in enumerate(zip(marcas, marcas[1:])):
        linha = {"sonda": caminho.parent.name, "caso": caminho.name.removesuffix(".trace.json"),
                 "quadro": i, "raf_ms": round((fim - inicio) / 1000, 3)}
        for nome, chave in EVENTOS.items():
            duracoes = [e["dur"] for e in por_evento[chave] if inicio <= e["ts"] < fim]
            linha[f"{nome}_ms"] = round(sum(duracoes) / 1000, 3)
            linha[f"{nome}_n"] = len(duracoes)
        yield linha


def comparacao(pasta, destino):
    casos = (("Toda", "cima4-5000-toda-3d-2.png"), ("Perto", "cima4-5000-perto-3d-2.png"))
    lados = (("v27", "v2.7"), ("gl6", "Spike 6"), ("gl", "Spike 6b"))
    largura, altura, legenda = 416, 234, 32
    painel = Image.new("RGB", (largura * len(lados), (altura + legenda) * len(casos)), "#171a21")
    pincel = ImageDraw.Draw(painel)
    fonte = ImageFont.truetype("DejaVuSans.ttf", 15)
    for linha, (camera, nome) in enumerate(casos):
        y = linha * (altura + legenda)
        for coluna, (lado, titulo) in enumerate(lados):
            x = coluna * largura
            with Image.open(pasta / lado / nome) as imagem:
                painel.paste(imagem.convert("RGB").resize((largura, altura), Image.Resampling.LANCZOS), (x, y + legenda))
            pincel.text((x + 12, y + 7), f"{titulo} · {camera}", fill="white", font=fonte)
    painel.save(destino, optimize=True)


def recibos(temporarios, matriz_headless):
    caminhos = set(temporarios.glob("*.jsonl")) | set(matriz_headless.glob("*.jsonl"))
    for caminho in sorted(caminhos):
        for linha in caminho.read_bytes().splitlines():
            yield {"arquivo": caminho.relative_to(temporarios).as_posix(), "medida": json.loads(linha)}
    for peca in ("pinos", "canhao", "portal"):
        a = temporarios / "oclusao-gl6" / f"{peca}.png"
        b = temporarios / "oclusao-gl" / f"{peca}.png"
        if a.exists() and b.exists():
            delta, maior_8, maximo = pixels(a, b)
            yield {"arquivo": "oclusao", "medida": {"peca": peca, "delta_pct": delta, "delta_maior_8_pct": maior_8,
                                                    "delta_maximo": maximo}}


if __name__ == "__main__":
    temporarios, entrega = map(Path, sys.argv[1:3])
    pasta = temporarios / "matriz-headless"
    tabela(entrega / "matriz-6b.tsv", list(matriz(pasta, "headless")))
    tabela(entrega / "perfil-6b.tsv", [linha for caminho in sorted(temporarios.glob("*/*.trace.json")) for linha in perfil(caminho)])
    comparacao(pasta, entrega / "comparacoes" / "maratona-6b.png")
    with (entrega / "medidas-6b.jsonl.gz").open("wb") as arquivo:
        with gzip.GzipFile(filename="", fileobj=arquivo, mode="wb", mtime=0) as comprimido:
            for recibo in recibos(temporarios, pasta):
                comprimido.write((json.dumps(recibo, ensure_ascii=False) + "\n").encode())
