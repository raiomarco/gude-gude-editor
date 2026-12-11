from collections import Counter
from itertools import product
from json import loads
from pathlib import Path
from sys import argv

logs = Path(argv[1])
etapa = argv[2]
rotulo = argv[3]
refs = argv[4:]
rasters = ("rtx", "software")
tamanhos = {(1280, 720), (320, 239), (585, 464), (911, 697), (1920, 1080)}
pistas = ("cima4", "tudo-caro")
resultados = []


def ler(nome, raster):
    caminho = logs / f"{nome}-{rotulo}.jsonl"
    if not caminho.is_file():
        return []
    dados = [loads(linha) for linha in caminho.read_text().splitlines()]
    if dados:
        sonda = dados[0]
        assert sonda["tipo"] in ("ambiente", "perfil"), caminho
        if raster == "rtx":
            assert sonda["renderer"].startswith("ANGLE (NVIDIA, Vulkan "), caminho
            assert sonda["canvas"] == sonda["raster"] == "enabled", caminho
        else:
            assert "SwiftShader" in sonda["renderer"], caminho
            assert sonda["canvas"] == sonda["raster"] == "disabled_software", caminho
    return dados


def caso(registro):
    chave = registro["caso"]
    return chave["w"], chave["h"], chave["pista"], chave["queda"], chave["dpr"]


def tabular(ref, raster, worker, dpr, custo, casos_ok, total_casos,
            quadros_ok, total_quadros, aberturas, cortes, variantes,
            completos, divergencias):
    if divergencias:
        status = "reprovou"
    elif completos:
        status = "passou"
    else:
        status = "incompleto"
    resultados.append(status)
    print(ref[:7], raster, worker, dpr, custo, f"{casos_ok}/{total_casos}",
          f"{quadros_ok}/{total_quadros}", aberturas, cortes, variantes, status, sep="\t")


print("sha\traster\tworker\tdpr\tcusto\tcasos\tquadros\taberturas\tcortes\tvariantes\testado")

if etapa == "f73":
    for raster, worker in product(rasters, (0, 1)):
        dados = ler(f"f73-{raster}-w{worker}-alternado", raster)
        tomadas = [r for r in dados if r["tipo"] == "tomada"]
        if dados:
            assert dados[0]["candidata"] == refs[0]
        for dpr in (1, 2):
            recorte = [r for r in tomadas if r["caso"]["dpr"] == dpr]
            esperados = {(w, h, pista, queda, dpr)
                         for (w, h), pista, queda in product(tamanhos, pistas, (False, True))}
            assert len({caso(r) for r in recorte}) == len(recorte)
            assert all(caso(r) in esperados for r in recorte)
            assert all(len(r["cameras"]) == r["quadros"] == (90 if r["caso"]["queda"] else 75)
                       for r in recorte)
            assert all(len(r["cortes"]) == (4 if r["caso"]["queda"] else 0) for r in recorte)
            assert all(len(r["candidata"]) == r["quadros"] + 1 for r in recorte)
            invalidos = sum(len(r["falta"]) for r in recorte)
            aberturas = sum(0 not in r["falta"] for r in recorte)
            quadros = sum(r["quadros"] - sum(i > 0 for i in r["falta"]) for r in recorte)
            tabular(refs[0], raster, worker, dpr, "alternado",
                    sum(not r["falta"] for r in recorte), 20, quadros, 1650, f"{aberturas}/20",
                    sum(len(r["cortes"]) for r in recorte), sum(len(r["variantes"]) for r in recorte),
                    len(recorte) == 20, invalidos)
elif etapa == "cortes":
    for raster, worker, custo in product(rasters, (0, 1), (2, 9)):
        dados = ler(f"cortes-f93-{raster}-w{worker}-{custo}", raster)
        tomadas = {caso(r): r for r in dados if r["tipo"] == "tomada"}
        for ref in refs:
            conjuntos = [r for r in dados if r["tipo"] == "conjunto-base" and r["ref"] == ref]
            for dpr in (1, 2):
                recorte = [r for r in conjuntos if r["caso"]["dpr"] == dpr]
                assert len({caso(r) for r in recorte}) == len(recorte)
                assert all(r["quadros"] == 93 and r["caso"]["queda"] for r in recorte)
                cameras = "camerasPintadas" if refs[0] == ref else "camerasPintadasExtra"
                detalhes = [tomadas[caso(r)] for r in recorte]
                assert all(len(r["cortes"]) == 6 and r[cameras] == r["camerasOriginais"]
                           for r in detalhes)
                assert set(r["caso"]["pista"] for r in recorte) <= set(pistas)
                assert all((r["caso"]["w"], r["caso"]["h"]) == (1280, 720) for r in recorte)
                invalidos = sum(len(r["falta"]) for r in recorte)
                aberturas = sum(0 not in r["falta"] for r in recorte)
                quadros = sum(r["quadros"] - sum(i > 0 for i in r["falta"]) for r in recorte)
                tabular(ref, raster, worker, dpr, custo, sum(not r["falta"] for r in recorte),
                        2, quadros, 186, f"{aberturas}/2", 6 * len(recorte),
                        sum(len(r["variantes"]) for r in recorte), len(recorte) == 2, invalidos)
elif etapa == "r5":
    for raster, worker, custo, dpr in product(rasters, (0, 1), (2, 9), (1, 2)):
        dados = ler(f"r5-{raster}-w{worker}-{custo}-{dpr}", raster)
        for ref in refs:
            recorte = [r for r in dados if r["tipo"] == "prova" and r["sha"].startswith(ref)]
            assert len({r["caso"] for r in recorte}) == len(recorte)
            assert all(r["cameras"] and len(r["candidata"]) == r["quadros"] for r in recorte)
            motores = Counter(r["worker"] for r in recorte)
            assert motores[True] <= 5
            if len(recorte) == 15:
                assert sum(r["quadros"] for r in recorte) == 370
                assert motores[True] == 5 * worker
            invalidos = sum(len(r["falta"]) for r in recorte)
            quadros = sum(r["quadros"] for r in recorte) - invalidos
            tabular(ref, raster, worker, dpr, custo, sum(not r["falta"] for r in recorte),
                    15, quadros, 370, "-", "-", sum(len(r["variantes"]) for r in recorte),
                    len(recorte) == 15, invalidos)
else:
    raise SystemExit(f"Etapa desconhecida: {etapa}")

assert resultados
raise SystemExit(not all(status == "passou" for status in resultados))
