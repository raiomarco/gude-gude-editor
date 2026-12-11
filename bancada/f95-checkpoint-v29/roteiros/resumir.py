import json
import sys
from collections import Counter
from pathlib import Path
from statistics import median
from urllib.parse import urlsplit


def registros(caminho, tipo):
    for linha in Path(caminho).read_text().splitlines():
        if linha.startswith("{"):
            item = json.loads(linha)
            if item["tipo"] == tipo:
                yield item


def perfil(caminho):
    dados = json.loads(Path(caminho).read_text())
    nos = {no["id"]: no for no in dados["nodes"]}
    pais = {filho: no["id"] for no in nos.values() for filho in no.get("children", [])}

    def funcao(no):
        frame = nos[no]["callFrame"]
        return (frame["functionName"] or "(anônima)",
                urlsplit(frame["url"]).path.rsplit("/", 1)[-1],
                frame["lineNumber"] + 1)

    proprio, inclusivo, categorias, proprio_grade, linhas_grade = (Counter() for _ in range(5))
    nos_grade = set()
    grupos = ["montarCelulas", "lugaresNoCheckpoint", "criarMundo", "colocarBolinhas",
              "desenharQuadroDoTeste", "liberar"]
    for no, duracao in zip(dados["samples"], dados["timeDeltas"], strict=True):
        folha = funcao(no)
        pilha = {folha}
        atual = no
        while atual in pais:
            atual = pais[atual]
            pilha.add(funcao(atual))
        proprio[folha] += duracao
        for frame in pilha:
            inclusivo[frame] += duracao
        nomes = {f[0] for f in pilha}
        categoria = next((grupo for grupo in grupos if grupo in nomes), folha[0])
        categorias[categoria] += duracao
        if categoria == "montarCelulas":
            proprio_grade[folha] += duracao
            nos_grade.add(no)

    for no in nos_grade:
        for tick in nos[no].get("positionTicks", []):
            linhas_grade[(*funcao(no), tick["line"])] += tick["ticks"]

    def milissegundos(contador, limite):
        return [{"funcao": nome, "arquivo": arquivo, "linha": linha, "ms": round(us / 1000, 3)}
                for (nome, arquivo, linha), us in ordenar(contador)[:limite]]

    def ordenar(contador):
        return sorted(contador.items(), key=lambda item: (-item[1], item[0]))

    return {
        "janela_ms": (dados["endTime"] - dados["startTime"]) / 1000,
        "cobertura_ms": sum(dados["timeDeltas"]) / 1000,
        "amostras": len(dados["samples"]),
        "proprio": milissegundos(proprio, 20),
        "inclusivo": milissegundos(inclusivo, 25),
        "categorias_ms": {nome: round(us / 1000, 3) for nome, us in ordenar(categorias)},
        "proprio_grade": milissegundos(proprio_grade, 10),
        "linhas_grade": [{"funcao": nome, "arquivo": arquivo, "linha_declaracao": inicio,
                          "linha_amostrada": linha, "ticks": ticks}
                         for (nome, arquivo, inicio, linha), ticks in ordenar(linhas_grade)[:15]],
    }


def tempos(caminho):
    tomadas = {(r["par"], r["versao"], d["acao"]): d["quadro"]
               for r in registros(caminho, "tempo") for d in r["dados"]}
    resultados = {}
    for versao in ("preparar", "grade", "otimizada"):
        for acao in ("bandeira", "recomeçar"):
            pares = []
            for par in range(2):
                antes = tomadas[par, "base", acao]
                depois = tomadas[par + 1, "base", acao]
                candidata = tomadas[par, versao, acao]
                base = (antes + depois) / 2
                pares.append(dict(base=base, controle_antes=antes, controle_depois=depois,
                                  candidata=candidata, delta=base - candidata, AA=abs(antes - depois)))
            medianas = {chave: median(p[chave] for p in pares)
                        for chave in ("base", "candidata", "delta", "AA")}
            resultados[versao + "/" + acao] = dict(
                pares=pares, medianas=medianas, acima_do_AA=sum(p["delta"] > p["AA"] for p in pares))
    return resultados


raiz = Path(sys.argv[1])
saida = {
    "perfil": {
        "ambiente": next(registros(raiz / "perfil.log", "ambiente")),
        "gesto": next(registros(raiz / "perfil.log", "tempo")),
        **perfil(raiz / "base.cpuprofile"),
    },
    "medicao": {
        "ambiente": next(registros(raiz / "tempos.log", "ambiente")),
        "tempos_ms": tempos(raiz / "tempos.log"),
    },
}
print(json.dumps(saida, ensure_ascii=False, indent=2))
