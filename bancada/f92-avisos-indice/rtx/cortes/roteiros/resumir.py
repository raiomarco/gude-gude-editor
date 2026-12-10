from collections import Counter, defaultdict
from pathlib import Path
from statistics import median
import gzip
import json
import sys

def registros(nome):
    nome = Path(nome)
    abrir = gzip.open if nome.suffix == ".gz" else open
    with abrir(nome, "rt", encoding="utf8") as arquivo:
        for linha in arquivo:
            if linha.startswith("{"):
                yield json.loads(linha)

def emitir(dados):
    print(json.dumps(dados, ensure_ascii=False))

def cortes(nomes):
    for nome in nomes:
        frente, _, raster, versao, custo, worker = Path(nome).name.split(".", 1)[0].split("-")
        tomadas = {}
        ambiente = {}
        for r in registros(nome):
            if r["tipo"] == "ambiente":
                ambiente = {k: r[k] for k in ("base", "candidata", "renderer")}
            if r["tipo"] == "tomada":
                assert len(r["cortes"]) == 6
                assert len(r["camerasPintadas"]) == len(r["camerasOriginais"]) == r["quadros"] == 93
                assert r["camerasPintadas"] == r["camerasOriginais"]
                assert not r["candidata"]["estados"] and not r["aa"][0]["estados"]
                tomadas[r["caso"]["nome"]] = r
            if r["tipo"] == "conjunto-base":
                tomada = tomadas[r["caso"]["nome"]]
                assert not r["falta"], r
                emitir(dict(frente=frente, raster=raster, versao=versao, custo=int(custo), worker=int(worker),
                    pista=r["caso"]["pista"], dpr=r["caso"]["dpr"], quadros=r["quadros"], cortes=6,
                    iguaisAA=r["quadros"] - len(tomada["aa"][0]["rgba"]),
                    variantes=r["variantes"], abertura=True, **ambiente))

def historico(nomes):
    divergencia = json.loads(Path(nomes[0]).read_text())
    for nome in nomes[1:]:
        custo = int(Path(nome).name.split("-")[-2])
        for r in registros(nome):
            if r["tipo"] != "tomada":
                continue
            assert r["camerasPintadas"] == r["camerasOriginais"]
            assert not r["candidata"]["estados"] and not r["aa"][0]["estados"]
            assert r["candidata"]["aberturaIgual"] and r["aa"][0]["aberturaIgual"]
            variantes = []
            if r["candidata"]["rgba"] or r["aa"][0]["rgba"]:
                assert custo == 9 and r["caso"]["nome"] == divergencia["caso"]
                assert r["candidata"]["rgba"] == r["aa"][0]["rgba"] == [0, 1, 2]
                for v in divergencia["divergencias"]:
                    amostras = [v["base"], v["aa"]]
                    assert v["candidata"] in amostras
                    variantes.append(dict(quadro=v["quadro"], candidata=v["candidata"],
                        frequencias=dict(Counter(amostras))))
            emitir(dict(frente="f91", raster="rtx", versao="ab", custo=custo, worker=0, pista=r["caso"]["pista"],
                dpr=r["caso"]["dpr"], quadros=r["quadros"], cortes=6, iguaisAA=r["quadros"] - len(variantes),
                variantes=variantes, abertura=True, base="a174470", candidata="ff9bc63", origem=Path(nome).name))

def janela(frente, nomes):
    pares = defaultdict(lambda: defaultdict(dict))
    for nome in nomes:
        for r in registros(nome):
            if frente == "janela-f91" and r.get("tipo") == "tempo":
                perfil = Path(nome).name.split(".")[0].split("-")[-1]
                for acao in ("bandeira", "recomeçar"):
                    xs = [q["quadro"] for q in r["dados"] if q["acao"] == acao]
                    assert len(xs) == (5 if r["id"] == "cima1" else 1) and min(xs) > 0
                    pares[perfil, r["base"]+r["candidata"], r["id"], r["worker"], acao][r["par"]][r["lado"]] = median(xs)
            if frente == "janela-f92" and "tomada" in r:
                quadros = [q for q in r["quadros"] if q["rotulo"].startswith("movimento-") and q["recalculos"] == 1]
                assert len(quadros) == (1 if r["nome"] == "canhoes-198" else 10)
                for k in ("quadroMs", "sincronizadoMs", "choquesMs"):
                    assert all(q.get(k) is not None and q[k] >= 0 for q in quadros), (k, quadros)
                    pares[r["perfil"], r["lados"], r["nome"], r["alvo"]["canhoes"], r["alvo"]["pisos"], k][r["rodada"]][r["tomada"]] = median(q[k] for q in quadros)
    for grupo, rodadas in sorted(pares.items()):
        esperado = 7
        if modo == "janela-f92" and grupo[2] == "canhoes-198":
            esperado = 3
        elif modo == "janela-f91" and grupo[2] != "cima1":
            esperado = 5
        assert len(rodadas) == esperado, (grupo, len(rodadas))
        resultados = []
        for tomadas in rodadas.values():
            assert set(tomadas) == {"a", "aa", "b"}, grupo
            a, aa, b = (tomadas[k] for k in ("a", "aa", "b"))
            base = (a + aa) / 2
            resultados.append(dict(base=base, candidata=b, ganho=base-b, aa=abs(a-aa)))
        resumo = {k: median(p[k] for p in resultados) for k in resultados[0]}
        passa = sum(p["ganho"] > p["aa"] for p in resultados)
        emitir(dict(grupo=grupo, n=len(resultados), resumo=resumo, paresAcimaAA=passa,
            acimaAA=resumo["ganho"] > resumo["aa"] and passa > len(resultados)/2, pares=resultados))

modo, *nomes = sys.argv[1:]
if modo == "cortes":
    cortes(nomes)
elif modo == "historico":
    historico(nomes)
else:
    janela(modo, nomes)
