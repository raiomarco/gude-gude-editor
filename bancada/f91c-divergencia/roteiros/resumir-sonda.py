from collections import Counter, defaultdict
from pathlib import Path
import json
import sys

raiz = Path(sys.argv[1])
quadros, comandos, estados, opcoes, tempos, limpeza = (defaultdict(list) for _ in range(6))
sequencias = Counter()
for linha in (raiz / sys.argv[2]).read_text().splitlines():
    if not linha.startswith("{"):
        continue
    tomada = json.loads(linha)
    if tomada.get("tipo") != "tomada":
        continue
    lado, n = tomada["dir"], tomada["numero"]
    quadro = tomada["quadro"]
    quadros[lado].append(quadro["rgba"])
    comandos[lado].append(tuple((d["sonda"]["comandosSha"], d["sonda"]["tamanho"]) for d in tomada["dados"]))
    limpeza[lado].append(tuple(i for i, d in enumerate(tomada["dados"], 1)
                               if d["sonda"]["desenho"]["limparSuperficie"]))
    estados[lado].append(quadro["sonda"]["estadoSha"])
    captura = json.loads((raiz / f"sonda-{tomada['etapa']}-{lado}-{n}.json").read_text())
    marcas = captura["eventos"]
    i = max(i for i, marca in enumerate(marcas) if marca["evento"] == "clique" and marca["dado"] == 0)
    fim = next(j for j in range(i, len(marcas)) if marcas[j]["evento"] == "desenharQuadro")
    ultima = marcas[i:fim + 1]
    chaves = tuple(m["evento"] for m in ultima)
    sequencias[chaves] += 1
    esperado = ("clique", "opcoes", "worker-pronto", "raf", "desenharQuadro")
    assert chaves == esperado and ultima[2]["dado"] == 0 and ultima[3]["dado"] is True
    opcoes[lado].append(ultima[1]["dado"])
    tempos[lado].append([round(m["ms"] - ultima[0]["ms"], 2) for m in ultima[1:]])
    assert len(captura["estado"]["sim"]["bolinhas"]) == 30
    assert captura["estado"]["sim"]["passos"] == 0
    assert captura["estado"]["limparSuperficie"]

def frequencia(grupos):
    return {lado: dict(Counter(amostras)) for lado, amostras in grupos.items()}

def por_quadro(assinaturas):
    return [dict(Counter(f"{digest}/{total}" for digest, total in amostras))
            for amostras in zip(*assinaturas, strict=True)]

assert set(quadros) == {"c", "d"}
opcoes_iguais = all(o == opcoes["c"][0] for grupo in opcoes.values() for o in grupo)
print(json.dumps({
    "rgba31": frequencia(quadros),
    "estado31": frequencia(estados),
    "comandos31": {lado: por_quadro(amostras)[30] for lado, amostras in comandos.items()},
    "quadrosComMaisDeUmaSequenciaDeComandos": [i for i, c in enumerate(
        por_quadro(comandos["c"] + comandos["d"]), 1) if len(c) > 1],
    "opcoesIguais": opcoes_iguais,
    "quadrosComLimpeza": {lado: [{"quadros": flags, "tomadas": n} for flags, n in Counter(amostras).items()]
                          for lado, amostras in limpeza.items()},
    "ordem": [{"eventos": ordem, "tomadas": total} for ordem, total in sequencias.items()],
    "msDesdeClique": tempos,
}, ensure_ascii=False, indent=2))
