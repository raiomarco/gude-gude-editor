#!/usr/bin/env python3
import collections
import json
import statistics
import sys
from pathlib import Path


def ler(caminho):
    return [json.loads(linha) for linha in Path(caminho).read_text().splitlines()]


def uniao(intervalos):
    fim = total = 0
    for a, b in sorted(intervalos):
        total += max(0, b - max(a, fim))
        fim = max(fim, b)
    return total


def etapas(dado):
    por_nome = collections.defaultdict(list)
    for nome, a, b in dado["etapas"]:
        por_nome[nome].append((a, b))

    def primeiro(nome):
        return (por_nome[nome] or [(0, 0)])[0]

    def duracao(nome):
        a, b = primeiro(nome)
        return b - a

    inicio_carga, _ = primeiro("importando")
    inicio_wasm, _ = primeiro("importou")
    fim_carga, _ = primeiro("wasm")
    total = dado["largar"]
    preparo = duracao("prepararPista")
    mundo = duracao("criarMundo") - preparo
    bolinhas = duracao("colocarBolinhas")
    desenho_na_abertura = sum(max(0, min(b, total) - max(a, fim_carga))
                              for a, b in por_nome["pintarQuadroDoTeste"])
    gc = uniao((a, b) for nome, a, b in dado["gc"] if nome in ("MinorGC", "MajorGC"))
    carga = fim_carga - inicio_carga
    resto = total - inicio_carga - carga - preparo - mundo - bolinhas - desenho_na_abertura
    return {
        "largar": total,
        "montagem-e-abertura": inicio_carga,
        "montarPista": duracao("montarPista"),
        "reanalisar": duracao("reanalisar"),
        "módulo": inicio_wasm - inicio_carga,
        "WASM": fim_carga - inicio_wasm,
        "preparo-físico": preparo,
        "mundo": mundo,
        "bolinhas": bolinhas,
        "desenho-pronto-antes-de-largar": desenho_na_abertura,
        "resto": resto,
        "caminhos-2d": duracao("caminhosDaPista"),
        "desenho-2d-carregando": duracao("desenharSimples"),
        "quadros-carregando": sum(a < fim_carga for a, _ in por_nome["desenharSimples"]),
        "primeiro-quadro-pronto": duracao("pintarQuadroDoTeste"),
        "preparo-3d": duracao("preparar"),
        "texturas-3d": duracao("prepararTexturas"),
        "ladrilhos-3d": duracao("desenharLadrilhos"),
        "GC-sobreposto": gc,
    }


def perfil(caminho):
    dados = collections.defaultdict(list)
    for dado in ler(caminho)[1:]:
        dados[dado["pista"], dado["modo"]].append(etapas(dado))
    for chave, grupo in dados.items():
        print(*chave)
        for campo in grupo[0]:
            valores = [x[campo] for x in grupo]
            if campo == "quadros-carregando":
                print(f"  {campo}: {statistics.median(valores):.0f}")
                continue
            porcentagem = [x[campo] * 100 / x["largar"] for x in grupo]
            print(f"  {campo}: {statistics.median(valores):.1f} ms / {statistics.median(porcentagem):.1f}%")


def pares(caminhos):
    for caminho in caminhos:
        dados = ler(caminho)
        grupos = collections.defaultdict(dict)
        for dado in dados[1:]:
            grupos[dado["pista"]].setdefault(dado["rodada"], {})[dado["lado"]] = dado
        for pista, rodadas in grupos.items():
            print(dados[0]["perfil"], pista)
            if len(rodadas) != 5 or any(set(r) != {"base", "aa", "preparo", "wasm"} for r in rodadas.values()):
                raise ValueError("Série de cinco pares incompleta")
            ab = {lado: [] for lado in ("preparo", "wasm")}
            aa = []
            tempos = collections.defaultdict(list)
            quadros = collections.defaultdict(list)
            for r in rodadas.values():
                for lado, dado in r.items():
                    tempos[lado].append(dado["largar"])
                    quadros[lado].append(dado["quadrosAntesDoClique"].count("carregando"))
                base = (r["base"]["largar"] + r["aa"]["largar"]) / 2
                aa.append(abs(r["base"]["largar"] - r["aa"]["largar"]) / base * 100)
                for lado, amostras in ab.items():
                    amostras.append((base - r[lado]["largar"]) / base * 100)
            print(f"  A/A max {max(aa):.1f}%; base {statistics.median([(a+b)/2 for a, b in zip(tempos['base'], tempos['aa'])]):.1f} ms")
            for lado, amostras in ab.items():
                print(f"  {lado}: {statistics.median(tempos[lado]):.1f} ms, ganho {statistics.median(amostras):.1f}%, "
                      f"{sum(v > 0 for v in amostras)}/5; pares {', '.join(f'{v:.1f}' for v in amostras)}")
            print(f"  quadros de carga {dict(quadros)}")


def rgba(caminhos):
    for caminho in caminhos:
        [meta, *dados] = ler(caminho)
        casos = collections.defaultdict(dict)
        for d in dados:
            casos[d["pista"], d["modo"], d["dpr"], d["custo"]][d["lado"]] = d
        contagem = collections.defaultdict(collections.Counter)
        for caso, lados in casos.items():
            ref = lados["v27"]
            for lado, d in lados.items():
                if lado == "v27":
                    continue
                c = contagem[caso[2], caso[3], lado]
                c["total"] += len(ref["quadros"])
                if len(d["quadros"]) != len(ref["quadros"]):
                    raise ValueError(f"Quantidade diferente de quadros: {caso} {lado}")
                for a, b in zip(ref["quadros"], d["quadros"]):
                    c["tela"] += a["rgba"] != b["rgba"]
                    c["canvas"] += a.get("canvas") != b.get("canvas")
                    c["abaixoDaBarra"] += a.get("abaixoDaBarra") != b.get("abaixoDaBarra")
                    campos_rgba = {"rgba", "canvas", "abaixoDaBarra"}
                    c["estado"] += {k: v for k, v in a.items() if k not in campos_rgba} != {
                        k: v for k, v in b.items() if k not in campos_rgba}
                c["física"] += ref["fisica"] != d["fisica"]
        for (dpr, custo, lado), c in sorted(contagem.items()):
            print(meta["perfil"], "DPR", dpr, "custo", custo, lado, dict(c))


acao, *arquivos = sys.argv[1:]
{"perfil": lambda caminhos: perfil(caminhos[0]), "pares": pares, "rgba": rgba}[acao](arquivos)
