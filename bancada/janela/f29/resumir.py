"""Resume a F29 com p95 por tomada e diferença dentro de cada par."""
from collections import Counter, defaultdict
from math import ceil
from pathlib import Path
from statistics import median
import json
import sys

METRICAS = ("principal", "raf", "vsync")
ALVOS = ("postes", "canhoes")


def ler(arquivo):
    with Path(arquivo).open() as fonte:
        return [json.loads(linha) for linha in fonte]


def p95(valores):
    return sorted(valores)[ceil(len(valores) * 0.95) - 1]


def rodar_tomada(linha):
    quadros = linha["quadros"]
    return {
        "principal": p95([q["principal"] for q in quadros]),
        "raf": p95([q["raf"] for q in quadros]),
        "vsync": 100 * sum(q["raf"] > 20 for q in quadros) / len(quadros),
    }


def fmt(valor):
    return f"{valor:.1f}".replace(".", ",")


def classe(deltas, margem):
    if all(d >= margem for d in deltas):
        return "ganha"
    if all(d <= -margem for d in deltas):
        return "perde"
    if all(abs(d) < margem for d in deltas):
        return "empata"
    return "misto"


def janela(arquivo):
    cabecalho, *linhas = ler(arquivo)
    assert cabecalho["casos"] == 48
    assert len(linhas) == 48 * 3 * 3
    tomadas = defaultdict(dict)
    for linha in linhas:
        tomadas[linha["id"], linha["lado"]][linha["r"]] = rodar_tomada(linha)
    ids = list(dict.fromkeys(linha["id"] for linha in linhas))
    classes = Counter()
    for alvo in ALVOS:
        print(f"\n## {alvo.capitalize()}\n")
        print("| Cenário | Principal p95 (ms) | rAF p95 (ms) | Vsync perdido (%) | Δ principal, 3 pares (ms) | Principal | Vsync |")
        print("| --- | ---: | ---: | ---: | ---: | --- | --- |")
        for id in ids:
            orig, novo = tomadas[id, "base"], tomadas[id, alvo]
            assert set(orig) == set(novo) == {0, 1, 2}
            deltas = {m: [orig[r][m] - novo[r][m] for r in range(3)] for m in METRICAS}
            celulas = [" → ".join(fmt(median(lado[r][m] for r in range(3))) for lado in [orig, novo]) for m in METRICAS]
            principal, vsync = classe(deltas["principal"], 1), classe(deltas["vsync"], 10)
            classes[alvo, "principal", principal] += 1
            classes[alvo, "vsync", vsync] += 1
            print(f"| {id} | {' | '.join(celulas)} | {' / '.join(map(fmt, deltas['principal']))} | {principal} | {vsync} |")
    print()
    for (alvo, metrica, veredito), total in sorted(classes.items()):
        print(f"- {alvo}, {metrica}, {veredito} em {total} de 48 cenários.")


def pixels(arquivos):
    totais, falhas = Counter(), Counter()
    for arquivo in arquivos:
        cabecalho, *linhas = ler(arquivo)
        estados = defaultdict(dict)
        comparacoes = set()
        tiros = tremores = 0
        hashes_base = set()
        for linha in linhas:
            if "lado" in linha:
                estados[linha["id"]][linha["lado"]] = (linha["estado"], linha["assinatura"])
                assert len(linha["prova"]) == int(cabecalho["op"]["quadros"])
                if linha["lado"] == "base":
                    hashes_base.update(linha["prova"])
                    tiros += linha["quadrosComTiro"]
                    tremores += linha["quadrosComTremor"]
                continue
            if linha["comparado"] == "base":
                continue
            alvo, n, diferentes = linha["comparado"], linha["quadros"], linha["diferentes"]
            comparacoes.add((linha["id"], alvo))
            assert n == int(cabecalho["op"]["quadros"])
            totais[alvo] += n
            falhas[alvo] += len(diferentes)
            if diferentes:
                print(f"{arquivo}: {linha['id']} {alvo}: quadros diferentes {diferentes}")
        assert len(estados) == cabecalho["casos"]
        assert len(hashes_base) > 1, "Todos os quadros da referência são iguais"
        for id, lados in estados.items():
            assert set(lados) == set(cabecalho["lados"]), id
            assert all(estado == lados["base"] for estado in lados.values()), id
        assert comparacoes == {(id, lado) for id in estados for lado in cabecalho["lados"] if lado != "base"}
        if cabecalho["op"].get("suplementar"):
            assert tiros > 0, "A prova suplementar precisa mostrar canhões disparando"
        print(f"{Path(arquivo).name}: {len(estados)} cenários, {tiros} quadros com tiro e {tremores} com tremor na base")
    for alvo, total in totais.items():
        print(f"{alvo}: {total - falhas[alvo]}/{total} quadros idênticos")
    return int(bool(sum(falhas.values())))


def perfil(arquivo):
    _, *linhas = ler(arquivo)
    nomes = ("postesTopos", "corposCanhoes", "pousos", "rotores")
    print("| Cenário | Lado | Topos | Corpos dos canhões | Pousos | Rotores |")
    print("| --- | --- | ---: | ---: | ---: | ---: |")
    for linha in linhas:
        quadros = linha["quadros"]
        valores = [fmt(p95([q["partes"]["tempos"].get(m, 0) for q in quadros])) for m in nomes]
        print(f"| {linha['id']} | {linha['lado']} | {' | '.join(valores)} |")


if __name__ == "__main__":
    modo, *args = sys.argv[1:]
    if modo == "janela":
        janela(*args)
    elif modo == "pixels":
        sys.exit(pixels(args))
    elif modo == "perfil":
        perfil(*args)
    else:
        raise SystemExit("Use janela <jsonl>, perfil <jsonl> ou pixels <jsonl> ...")
