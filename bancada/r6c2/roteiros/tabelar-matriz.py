"""Extrai as frequências RGBA e as medições em janela dos registros da matriz."""
from collections import defaultdict
import csv
import json
from pathlib import Path
from statistics import median
import sys


def ler(arquivo):
    with arquivo.open() as entrada:
        for linha in entrada:
            if linha.startswith("{"):
                yield json.loads(linha)


def variantes(arquivos, saida):
    saida.writerow(("prova", "caso", "dpr", "custo-ms", "worker", "visual",
                    "quadro", "sha-rgba-candidata", "sha-rgba-base", "frequencia-base"))
    for arquivo in arquivos:
        for registro in ler(arquivo):
            caso = registro.get("caso", registro.get("id", registro.get("nome", "")))
            if isinstance(caso, dict):
                caso = json.dumps(caso, ensure_ascii=False, sort_keys=True)
            for variante in registro.get("variantes", []):
                candidata = variante["candidata"]
                frequencias = {candidata: 0, **variante["frequencias"]}
                for sha, contagem in sorted(frequencias.items()):
                    saida.writerow((arquivo.stem, caso, registro.get("dpr", ""),
                                   registro.get("custo", ""), registro.get("worker", ""),
                                   registro.get("modo", ""), variante["quadro"],
                                   candidata, sha, contagem))


def trios(medicoes, maior_melhor):
    completos = [(p["a"], p["b"], p["aa"]) for p in medicoes.values() if set(p) == {"a", "b", "aa"}]
    bases = [(a + aa) / 2 for a, _, aa in completos]
    candidatas = [b for _, b, _ in completos]
    sentido = 1 if maior_melhor else -1
    ganhos = [(b - a) * sentido for a, b in zip(bases, candidatas)]
    ruido = [abs(a - aa) for a, _, aa in completos]
    assert completos and len(completos) == len(medicoes)
    return [median(valores) for valores in (bases, candidatas, ganhos, ruido)], (
        sum(ganho > aa for ganho, aa in zip(ganhos, ruido)), len(completos)
    )


def tempos(arquivos, saida):
    saida.writerow(("prova", "pista", "medida", "unidade", "base",
                    "candidata", "ganho", "a-a", "trios-acima-aa"))
    for arquivo in arquivos:
        dados = list(ler(arquivo))
        nome = arquivo.stem

        def linha(pista, medida, unidade, valores, acima, total):
            saida.writerow((nome, pista, medida, unidade,
                            *(f"{n:.2f}" for n in valores), f"{acima}/{total}"))

        if nome.startswith("fps-"):
            medicoes = defaultdict(dict)
            lado = {"base": "a", "candidata": "b", "aa": "aa"}
            for r in dados:
                if r.get("tipo") == "tomada":
                    medicoes[r["par"]][lado[r["id"]]] = r["fps"]
            valores, contagem = trios(medicoes, maior_melhor=True)
            linha("cima4", "Quadros por segundo", "fps", valores, *contagem)
        elif nome.startswith("tempo-checkpoints-"):
            for r in dados:
                if r.get("tipo") == "resumo":
                    valores = [r["resumo"][k] for k in ("base", "candidata", "ganho", "aa")]
                    acima = sum(p["ganho"] > p["aa"] for p in r["pares"])
                    linha(r["id"], r["acao"], "ms", valores, acima, len(r["pares"]))
        elif nome.startswith("tempo-abertura-"):
            for r in dados:
                if r.get("tipo") == "resumo":
                    valores = [r[k] for k in ("base", "candidata", "ganho", "aa")]
                    linha(r["pista"], "Testar até o primeiro quadro após largar",
                          "ms", valores, r["ganhou"], r["pares"])
        elif nome.startswith("tempo-arrasto-"):
            pistas = defaultdict(lambda: defaultdict(dict))
            for r in dados:
                if "tomada" not in r:
                    continue
                movimentos = [q["quadroMs"] for q in r["quadros"] if q["rotulo"].startswith("movimento")]
                pistas[r["nome"]][r["rodada"]][r["tomada"]] = median(movimentos)
            for pista, medicoes in sorted(pistas.items()):
                valores, contagem = trios(medicoes, maior_melhor=False)
                linha(pista, "Quadro durante o arrasto", "ms", valores, *contagem)


modo, *caminhos = sys.argv[1:]
{"variantes": variantes, "tempos": tempos}[modo](
    [Path(p) for p in caminhos], csv.writer(sys.stdout, delimiter="\t", lineterminator="\n")
)
