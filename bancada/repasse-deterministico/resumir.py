#!/usr/bin/env python3
"""Resume medições e provas da F43, inclusive durante a coleta."""
import argparse
from collections import defaultdict
import gzip
from io import TextIOWrapper
import json
from pathlib import Path
from statistics import median
import tarfile


def registros(dados):
    for linha in dados:
        if linha.endswith("\n"):
            yield json.loads(linha)


def series(arquivo):
    if arquivo.name.endswith(".tar.gz"):
        with tarfile.open(arquivo) as pacote:
            for membro in pacote:
                if membro.isfile() and membro.name.startswith("dados/") and membro.name.endswith(".jsonl"):
                    with TextIOWrapper(pacote.extractfile(membro)) as dados:
                        yield list(registros(dados))
        return
    abrir = gzip.open if arquivo.suffix == ".gz" else open
    with abrir(arquivo, "rt") as dados:
        yield list(registros(dados))


def contraste(a1, a2, b, indices):
    quadros = [(a1[i], a2[i], b[i]) for i in indices if a1[i] + a2[i] > 0]
    if not quadros:
        return None
    controle = [(a + aa) / 2 for a, aa, _ in quadros]
    candidatos = [b for _, _, b in quadros]
    ganhos = [100 * (1 - b / a) for a, b in zip(controle, candidatos, strict=True)]
    aa = [100 * abs(a - aa) / c for (a, aa, _), c in zip(quadros, controle, strict=True)]
    return {
        "ganho": median(ganhos),
        "aa": median(aa),
        "ms": median(controle),
        "delta_ms": median(a - b for a, b in zip(controle, candidatos, strict=True)),
        "ganho_soma": 100 * (1 - sum(candidatos) / sum(controle)),
        "aa_soma": 100 * abs(sum(a - aa for a, aa, _ in quadros)) / sum(controle),
        "quadros": len(quadros),
    }


def perfil(perfil, taxa, dpr):
    if taxa == 1:
        return f"RTX 1× DPR {dpr}"
    return f"{perfil.upper()} DPR {dpr}"


def nome(cena, id_):
    if cena == "f35":
        return "Ladrilhos"
    return {"patch-0": "Canhões", "patch-1": "Topos", "patch-2": "Índice da queda"}[id_]


def medir_desenho(linhas, config, grupos):
    contexto = (config["base"][:7], perfil(config["perfil"], config["taxa"], config["dpr"]))
    tomadas = defaultdict(dict)
    for dado in linhas:
        if dado.get("tipo") == "tomada":
            tomadas[dado["rodada"]][dado["id"]] = dado["quadrosMs"]
    cena = config["cena"]
    for rodada in tomadas.values():
        if not {"base", "aa"}.issubset(rodada):
            continue
        a1, a2 = rodada["base"], rodada["aa"]
        for id_, b in rodada.items():
            if id_ in {"base", "aa"}:
                continue
            for recorte, indices in [("fita", range(len(a1))), ("cortes", config["fita"]["cobertura"]["indicesCortes"])]:
                valor = contraste(a1, a2, b, indices)
                if valor:
                    grupos[nome(cena, id_), *contexto, recorte].append(valor)


def medir_editor(linhas, config, grupos):
    modo = "a" if config["canvas"] == "enabled" else "b"
    metricas = {
        "emissão": ("desenho",),
        "desenho": ("desenho", "flush"),
        "evento e desenho": ("evento", "desenho", "flush"),
    }
    for dado in linhas:
        if "amostras" not in dado:
            continue
        por_passo = list(zip(*(replay[0] for replay in dado["amostras"]), strict=True))
        movimentos = [i for i, fases in enumerate(por_passo) if fases[0]["nome"] == "movimento"]
        for recorte, campos in metricas.items():
            lados = [[], [], []]
            for i in movimentos:
                tempos = [[replay[lado][i] for replay in dado["amostras"]] for lado in range(3)]
                if any(t["desenho"] is None for lado in tempos for t in lado):
                    continue
                for dest, lado in zip(lados, tempos, strict=True):
                    dest.append(median(sum(t[campo] for campo in campos) for t in lado))
            valor = contraste(*lados, range(len(lados[0])))
            if valor:
                contexto = (dado["base"], perfil(modo, dado["taxa"], dado["dpr"]))
                grupos["Seleção", *contexto, f"{dado['n']} peças, {recorte}"].append(valor)


def agregar(grupos):
    for chave, pares in sorted(grupos.items()):
        medidas = {k: [par[k] for par in pares] for k in pares[0]}
        yield {
            **dict(zip(("protótipo", "base", "perfil", "recorte"), chave, strict=True)),
            **{k: median(valores) for k, valores in medidas.items()},
            "aa_max": max(medidas["aa"]),
            "aa_soma_max": max(medidas["aa_soma"]),
            "melhores": sum(x > 0 for x in medidas["ganho"]),
            "pares": len(pares),
        }


def provas(linhas, config, contagem, controles):
    for dado in linhas:
        if dado.get("tipo") == "prova":
            base = dado["base"][:7]
            modo = "RTX" if dado["perfil"] == "a" else "software"
            if dado["id"] == "aa":
                chave = (dado["cena"], modo, dado["dpr"], dado["pista"], dado["vista"])
                controles[chave][base] = dado["original"]
                continue
            nome_prova = nome(dado["cena"], dado["id"])
            total = dado["quadros"]
            divergentes = len(dado["diferentes"])
            estado = None
        elif "divergencias" in dado:
            nome_prova, base = "Seleção", dado["base"]
            modo = "RTX" if config["canvas"] == "enabled" else "software"
            total = dado["quadros"]
            divergentes = sum(x["pixels"] for x in dado["divergencias"])
            estado = sum(x["estado"] for x in dado["divergencias"])
            chave = ("f42", modo, dado["dpr"], str(dado["n"]), dado["caso"] + "/" + dado["gesto"])
            controles[chave][base] = [e["hash"] for e in dado["a"]]
        else:
            continue
        destino = contagem[nome_prova, base, modo, dado["dpr"]]
        destino[0] += total
        destino[1] += divergentes
        if estado is not None:
            destino[2] = (destino[2] or 0) + estado


def comparar_bases(controles):
    for chave, hashes in sorted(controles.items()):
        if not {"0741412", "96ccda2"}.issubset(hashes):
            continue
        a, b = hashes["0741412"], hashes["96ccda2"]
        diferentes = [i for i, (x, y) in enumerate(zip(a, b, strict=True)) if x != y]
        yield {
            **dict(zip(("cena", "canvas", "dpr", "pista", "vista"), chave, strict=True)),
            "quadros": len(a),
            "indices_diferentes": diferentes,
        }


def tabela(medidas, contagem, bases):
    print("| Protótipo | Base | Perfil | Recorte | Base ms | Ganho | A/A med. / máx. | Pares | Δ ms | Soma | A/A soma máx. |")
    print("|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|")
    for d in medidas:
        print(f"| {d['protótipo']} | {d['base']} | {d['perfil']} | {d['recorte']} | "
              f"{d['ms']:.2f} | {d['ganho']:+.1f}% | {d['aa']:.1f}% / {d['aa_max']:.1f}% | "
              f"{d['melhores']}/{d['pares']} | {d['delta_ms']:+.2f} | {d['ganho_soma']:+.1f}% | {d['aa_soma_max']:.1f}% |")
    print("\n| Protótipo | Base | Canvas | DPR | RGBA divergentes | Estados divergentes |")
    print("|---|---|---|---:|---:|---:|")
    for (nome, base, modo, dpr), (total, divergentes, estado) in sorted(contagem.items()):
        estados = "—" if estado is None else f"{estado}/{total}"
        print(f"| {nome} | {base} | {modo} | {dpr} | {divergentes}/{total} | {estados} |")
    if bases:
        print("\n| Cena | Canvas | DPR | Pista | Vista | RGBA divergentes entre as bases |")
        print("|---|---|---:|---|---|---:|")
        for d in bases:
            indices = d["indices_diferentes"]
            if indices:
                print(f"| {d['cena']} | {d['canvas']} | {d['dpr']} | {d['pista']} | {d['vista']} | "
                      f"{len(indices)}/{d['quadros']} |")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dados", nargs="+", type=Path)
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    grupos = defaultdict(list)
    contagem = defaultdict(lambda: [0, 0, None])
    controles = defaultdict(dict)
    for arquivo in args.dados:
        for registros_da_serie in series(arquivo):
            if not registros_da_serie:
                continue
            config, *linhas = registros_da_serie
            if "cena" in config:
                medir_desenho(linhas, config, grupos)
            else:
                medir_editor(linhas, config, grupos)
            provas(linhas, config, contagem, controles)
    medidas = list(agregar(grupos))
    bases = list(comparar_bases(controles))
    if args.json:
        print(json.dumps({"medidas": medidas, "provas": [[*chave, *valores] for chave, valores in contagem.items()],
                          "bases": bases},
                         ensure_ascii=False, indent=2))
    else:
        tabela(medidas, contagem, bases)
