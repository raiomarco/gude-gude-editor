#!/usr/bin/env python3
import argparse
import gzip
import json
from collections import Counter, defaultdict
from itertools import product
from pathlib import Path
from statistics import median


FASES = (
    "abriu", "carregando-1", "carregando-2", "carregando-3",
    "pronto-1", "pronto-2", "pronto-3", "largou-1", "largou-2", "largou-3",
)
IMAGEM = {"rgba", "canvas", "abaixoDaBarra"}
PISTAS = ("cima4", "editor200")


def ler(caminhos):
    for caminho in map(Path, caminhos):
        abrir = gzip.open if caminho.suffix == ".gz" else open
        with abrir(caminho, "rt", encoding="utf-8") as arquivo:
            yield from map(json.loads, arquivo)


def emitir(dado):
    print(json.dumps(dado, ensure_ascii=False))


def perfil(caminhos):
    grupos = defaultdict(list)
    for d in ler(caminhos):
        for ordem, (inicio, fim, _) in enumerate(d.get("quadros3d", ()), 1):
            tempo = fim - inicio
            partes = defaultdict(float)
            criados = 0
            for nome, a, b in d["etapas"]:
                if inicio <= a <= b <= fim:
                    partes[nome] += b - a
                    criados += nome == "CriacaoLadrilho"
            grupos[d["pista"], ordem].append((tempo, partes, criados))
    for (pista, quadro), amostras in sorted(grupos.items()):
        nomes = sorted({n for _, partes, _ in amostras for n in partes})
        emitir({
            "pista": pista, "quadro": quadro, "amostras": len(amostras),
            "ms": round(median(t for t, _, _ in amostras), 2),
            "partes_pct": {
                nome: round(median(p.get(nome, 0) * 100 / t for t, p, _ in amostras), 2)
                for nome in nomes
            },
            "ladrilhos_novos": [criados for _, _, criados in amostras],
        })
    for pista in {p for p, _ in grupos}:
        quadros = {q for p, q in grupos if p == pista}
        if len(quadros) < 5 or quadros != set(range(1, max(quadros) + 1)):
            return True
    return not grupos or any(len(v) != 3 for v in grupos.values())


def pares(caminhos, parcial):
    grupos = defaultdict(lambda: defaultdict(dict))
    for d in ler(caminhos):
        if d.get("rodada"):
            grupos[d["perfil"], d["pista"], d["modo"]][d["rodada"]][d["lado"]] = d
    esperados = set(grupos) if parcial else set(product(("b", "c", "rtx"), PISTAS, ("3d",)))
    incompletos = esperados - grupos.keys()
    for (cenario, pista, modo), rodadas in sorted(grupos.items()):
        if set(rodadas) != set(range(1, 6)) or any(
            set(r) != {"base", "aa", "candidata"} for r in rodadas.values()
        ):
            incompletos.add((cenario, pista, modo))
            continue
        dados = [rodadas[i] for i in sorted(rodadas)]
        medidas = {
            "largar": lambda d: d["largar"],
            "fim_3d": lambda d: d["quadros3d"][0][1],
            "duracao_3d": lambda d: d["quadros3d"][0][1] - d["quadros3d"][0][0],
        }
        resumo = {}
        for nome, medir in medidas.items():
            tempos = [(medir(r["base"]), medir(r["aa"]), medir(r["candidata"])) for r in dados]
            controles = [(a + b) / 2 for a, b, _ in tempos]
            aa = [abs(a - b) * 100 / controle for (a, b, _), controle in zip(tempos, controles)]
            ab = [(controle - c) * 100 / controle for (_, _, c), controle in zip(tempos, controles)]
            resumo[nome] = {
                "base_ms": round(median(controles), 2),
                "candidata_ms": round(median(c for _, _, c in tempos), 2),
                "ganho_pct": round(median(ab), 2), "aa_max_pct": round(max(aa), 2),
                "ganhos_individuais_pct": [round(x, 2) for x in ab],
            }
        emitir({
            "perfil": cenario, "pista": pista, "modo": modo, **resumo,
            "candidata_preparou": sum(r["candidata"]["geometriaOciosa"] for r in dados),
            "quadros_carregando": {
                lado: [r[lado]["quadrosAntesDoClique"].count("carregando") for r in dados]
                for lado in ("base", "aa", "candidata")
            },
            "largou_antes_do_primeiro_3d": {
                lado: [r[lado]["quadros3d"][0][2] for r in dados]
                for lado in ("base", "aa", "candidata")
            },
        })
    if incompletos:
        emitir({"pares_incompletos": sorted(incompletos)})
    return not grupos or bool(incompletos)


def imagem(quadro):
    return tuple(quadro[k] for k in sorted(IMAGEM))


def estado(quadro):
    return {k: v for k, v in quadro.items() if k not in IMAGEM}


def agrupar(caminhos):
    grupos = defaultdict(list)
    for r in ler(caminhos):
        if "quadros" in r:
            grupos[tuple(r[k] for k in ("perfil", "pista", "modo", "dpr", "custo"))].append(r)
    return grupos


def posterior(tomada):
    return tuple(imagem(q) for q in tomada["quadros"][2:])


def rgba(caminhos, sincronizados):
    originais = agrupar(caminhos)
    repetidos = agrupar(sincronizados)
    esperados = set(product(("rtx", "software"), PISTAS, ("simples", "3d"), (1, 2), (2, 9)))
    falhas = []
    for chave in sorted(esperados | originais.keys() | repetidos.keys()):
        original = originais.get(chave, [])
        tomadas = repetidos.get(chave, original)
        refs = [r for r in tomadas if r["lado"] == "v27"]
        candidatas = [r for r in tomadas if r["lado"] == "candidata"]
        erros = []
        if chave not in esperados or len(refs) < 5 or not candidatas:
            erros.append(["tomadas", len(refs), len(candidatas)])
        elif any(tuple(q["fase"] for q in r["quadros"]) != FASES for r in original + tomadas):
            erros.append(["fases"])
        else:
            referencia = refs[0]
            variantes = {imagem(r["quadros"][1]) for r in refs}
            ref_originais = [r for r in original if r["lado"] == "v27"]
            if chave in repetidos:
                frequencias = Counter(map(posterior, ref_originais))
                padroes = frequencias.most_common(2)
                if (not padroes or padroes[0][1] < 2
                        or len(padroes) == 2 and padroes[0][1] == padroes[1][1]
                        or posterior(referencia) != padroes[0][0]
                        or referencia["quadros"][0] != ref_originais[0]["quadros"][0]
                        or referencia["fisica"] != ref_originais[0]["fisica"]):
                    erros.append(["sincronização precisa repetir a sequência mais comum da prova original"])
            for r in tomadas:
                divergencias = []
                if r["fisica"] != referencia["fisica"]:
                    divergencias.append("física")
                for a, b in zip(referencia["quadros"], r["quadros"], strict=True):
                    if a["fase"] == "carregando-1":
                        ok = estado(a) == estado(b) and imagem(b) in variantes
                    else:
                        ok = a == b
                    if not ok:
                        divergencias.append(a["fase"])
                if divergencias:
                    erros.append([r["lado"], r["tomada"], divergencias])
            emitir({
                "caso": chave, "refs": len(refs), "candidatas": len(candidatas),
                "variantes_carregando_1": len(variantes), "fisica": referencia["fisica"],
                "sincronizado": chave in repetidos,
                "candidatas_prepararam": sum(r["geometriaOciosa"] for r in candidatas),
                "erros": erros,
            })
        if erros:
            falhas.append([chave, erros])
    emitir({"casos": len(esperados), "falhas": falhas})
    return bool(falhas)


def principal():
    parser = argparse.ArgumentParser()
    parser.add_argument("acao", choices=("perfil", "pares", "rgba"))
    parser.add_argument("arquivos", nargs="+")
    parser.add_argument("--sincronizado", action="append", default=[])
    parser.add_argument("--parcial", action="store_true")
    opcoes = parser.parse_args()
    if opcoes.acao == "rgba":
        return rgba(opcoes.arquivos, opcoes.sincronizado)
    if opcoes.acao == "pares":
        return pares(opcoes.arquivos, opcoes.parcial)
    return perfil(opcoes.arquivos)


if __name__ == "__main__":
    raise SystemExit(principal())
