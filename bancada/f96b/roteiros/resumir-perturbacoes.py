from collections import Counter, defaultdict
from gzip import open as abrir_gzip
from json import loads
from pathlib import Path
from sys import argv

logs = Path(argv[1])
incluir_parciais = "--parcial" in argv[2:]
alvos = {
    "33": "8a2d5e240c9e210fa3cc432788e2132954100fb1fe6356d71bbf6b618e28c417",
    "35": "e61dda097c74ce53917b5e19f8ec7e38b91b468722a6bea3fbed7b73400fb811",
    "36": "06af7466b4fc3a570fc1e23f03db1cd1aa7898a08272ff77109477f0353b87c9",
}
html = {
    False: "e0c0f358bcadbc6ea38e89e80c4f8bb0825adde0",
    True: "0daade923c3eaefc4f9664250ac5f6e89ec13c13",
}
contagens = defaultdict(Counter)
tomadas = Counter()
referencias = {}
atrasos_medianos = defaultdict(list)
matches = set()
completos = set()
caso = {"pista": "cima4", "queda": True, "dpr": 2, "nome": "cima4-queda-2", "w": 1920, "h": 1080}

for caminho in sorted(logs.glob("p-*.jsonl*")):
    abrir = abrir_gzip if caminho.suffix == ".gz" else open
    with abrir(caminho, "rt") as arq:
        dados = [loads(linha) for linha in arq]
    if len(dados) < 2:
        continue
    resumo = dados[-1] if dados[-1]["tipo"] == "resumo-perturbacao" else None
    if resumo is None and not incluir_parciais:
        continue
    ambiente, metadados, *registros = dados[:-1] if resumo else dados
    tratamento, worker = metadados["tratamento"], metadados["worker"]
    chave = tratamento, worker
    cpus = "16-23" if tratamento == "cpu" else "4-11"
    atraso = {"rede40": 40, "rede80": 80}.get(tratamento, 0)
    assert ambiente["renderer"].startswith("ANGLE (NVIDIA, Vulkan ") and ambiente["cpus"] == cpus
    assert ambiente["canvas"] == ambiente["raster"] == "enabled"
    assert metadados["base"] == "ad3970fbfad830a624c7cbb2f41cfcb91eff49da"
    assert metadados["caso"] == caso and metadados["atraso"] == atraso
    assert metadados["overlay"] == (tratamento == "preload")
    assert metadados["html"] == html[metadados["overlay"]]
    if resumo:
        if atraso:
            atrasos_medianos[chave].append(resumo["atrasoObservado"]["mediana"])
        else:
            assert resumo["atrasoObservado"] is None
    validos = [r for r in registros if r["tipo"] == "perturbada"]
    assert [r["ordem"] for r in validos] == list(range(1, len(validos) + 1))
    assert len(validos) <= metadados["limite"]
    assert all(r["tratamento"] == tratamento and r["worker"] == worker for r in validos)
    assert all(r["quadros"] in (36, 90) for r in validos)
    frequencias = Counter()
    for r in validos:
        assert r["checagens"] == referencias.setdefault(worker, r["checagens"])
        assert sorted(r["bateu"]) == sorted(int(i) for i, alvo in alvos.items() if r["hashes"][i] == alvo)
        frequencias.update(str(i) for i in r["bateu"])
        for i in r["bateu"]:
            matches.add((chave, i))
            if r["quadros"] == 90:
                completos.add((chave, i))
    if resumo:
        assert resumo["feitas"] == len(validos)
        assert all(resumo["ocorrencias"][i] == frequencias[i] for i in alvos)
    tomadas[chave] += len(validos)
    contagens[chave].update(frequencias)

assert matches <= completos

print("tratamento\tworker\ttomadas\tquadro33\tquadro35\tquadro36\tmedianas_de_atraso_ms")
for tratamento in ("controle", "rede40", "rede80", "cpu", "preload"):
    for worker in (False, True):
        chave = tratamento, worker
        if not tomadas[chave]:
            continue
        assert tomadas[chave] <= 300
        medianas = ",".join(f"{x:.2f}" for x in atrasos_medianos[chave]) or "-"
        print(tratamento, int(worker), tomadas[chave], *(contagens[chave][i] for i in alvos),
              medianas, sep="\t")
