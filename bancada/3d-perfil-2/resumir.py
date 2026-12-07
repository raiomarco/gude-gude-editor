"""Resume os rastros, os pares e as provas da F75."""

import argparse
import gzip
import json
from collections import Counter, defaultdict
from pathlib import Path
from statistics import median


def registros(arquivo):
    abrir = gzip.open if arquivo.suffix == ".gz" else open
    with abrir(arquivo, "rt", encoding="utf-8") as fonte:
        for linha in fonte:
            if linha.strip():
                yield json.loads(linha)


def intervalos(eventos, nomes):
    por_thread = defaultdict(list)
    for e in eventos:
        if e["name"] in nomes and e.get("tdur", 0) > 0:
            por_thread[e["pid"], e["tid"]].append((e["tts"], e["tts"] + e["tdur"]))
    return por_thread


def total_ms(por_thread):
    total = 0
    for items in por_thread.values():
        fim = 0
        for inicio, ate in sorted(items):
            total += max(0, ate - max(fim, inicio))
            fim = max(fim, ate)
    return total / 1000


def perfil(arquivo):
    for linha in registros(arquivo):
        if linha["tipo"] != "tomada":
            continue
        nome = linha["caso"]["nome"]
        origem = arquivo.with_name(f"trace-{nome}.json")
        arquivo_trace = origem if origem.exists() else origem.with_suffix(".json.gz")
        abrir = gzip.open if arquivo_trace.suffix == ".gz" else open
        with abrir(arquivo_trace, "rt", encoding="utf-8") as fonte:
            bruto = json.load(fonte)["traceEvents"]
        def marca(e):
            return e.get("args", {}).get("data", {}).get("message", "")[4:]

        tss = sorted(
            (e for e in bruto if e["name"] == "TimeStamp" and
             e.get("args", {}).get("data", {}).get("message", "").startswith("f69-")),
            key=lambda e: e["ts"],
        )
        inicio = next(e for e in tss if marca(e) == "coletaInicio")
        fim = next(e for e in tss if marca(e) == "coletaFim")
        chave = inicio["pid"], inicio["tid"]
        t0, t1 = inicio["ts"], fim["ts"]
        completas = [e for e in bruto if e["ph"] == "X" and
                     t0 <= e["ts"] and e["ts"] + e["dur"] <= t1]
        principal = [e for e in completas if chave == (e["pid"], e["tid"])]
        trabalhadores = {(e["pid"], e["tid"]) for e in bruto if e["ph"] == "M" and
                          e["name"] == "thread_name" and "DedicatedWorker" in e["args"]["name"]}
        trabalhador = [e for e in completas if (e["pid"], e["tid"]) in trabalhadores]
        fatias = Counter()
        prev = None
        quadro = []
        janela_do_worker = 0
        for e in tss:
            if not t0 < e["ts"] < t1:
                continue
            rotulo = marca(e)
            if rotulo == "copiaCamara":
                quadro = [e]
            elif quadro:
                quadro.append(e)
            if rotulo != "fim" or not quadro:
                continue
            marcas = {marca(evento): evento for evento in quadro}
            janela_do_worker += (marcas["workerFim"]["ts"] - marcas["workerInicio"]["ts"]) / 1000
            for a, b in zip(quadro, quadro[1:]):
                etapa = marca(a)
                if etapa.startswith(("worker", "retrato")):
                    continue
                fatias[etapa] += (b["tts"] - a["tts"]) / 1000
            quadro = []
        for e in tss:
            if not t0 < e["ts"] < t1:
                continue
            if marca(e) == "retratoInicio":
                prev = e
            elif marca(e) == "retratoFim" and prev:
                fatias["retratos"] += (e["tts"] - prev["tts"]) / 1000
                prev = None
        cpu_principal = total_ms(intervalos(principal, {"RunTask"}))
        cpu_worker = total_ms(intervalos(trabalhador, {"RunTask"}))
        composicao = total_ms(intervalos(completas, {"Display::DrawAndSwap", "ProxyImpl::ScheduledActionDraw"}))
        raster = total_ms(intervalos(completas, {"RasterTask"}))
        commit = total_ms(intervalos(principal, {"Commit"}))
        ciclo = total_ms(intervalos(principal, {"LocalFrameView::RunStyleAndLayoutLifecyclePhases",
                                               "LocalFrameView::RunPaintLifecyclePhase", "PrePaint"}))
        skia = total_ms(intervalos(principal, {e["name"] for e in principal if
                                              "disabled-by-default-skia" in e.get("cat", "")}))
        grupos = {
            "pista": sum(fatias[k] for k in ("cenario", "preparoQueda", "sombraPlataforma",
                       "ladrilhos", "queda", "turbos", "postes", "resto")),
            "bolinhas": sum(fatias[k] for k in ("bolinhasCaminho", "bolinhasPreencher",
                           "atlasFim", "bolinhasCaindoAtras")),
            "atlas": fatias["bolinhasPreencher"],
            "ladrilhos": fatias["ladrilhos"],
            "sombra_plataforma": fatias["sombraPlataforma"],
            "sombras_bolinhas": fatias["sombrasBolinhas"],
            "placar": fatias["placar"],
            "camera": sum(fatias[k] for k in ("calcularCamera", "camaraInicio", "camaraFim", "copiaCamara", "bandeiras")),
            "retratos": fatias["retratos"],
            "commit": commit, "ciclo": ciclo, "composicao": composicao, "raster": raster,
            "skia_inclusivo": skia,
        }
        cpu = cpu_principal + composicao + raster
        assert cpu > 0 and len(linha["quadros"]) > 1
        cams = [q["cam"] for q in linha["quadros"]]
        print(json.dumps({
            "caso": nome, "n": len(linha["quadros"]) - 1, "fps": linha["fps"],
            "cortes": len(linha["cortes"]), "passos": linha["passos"],
            "parede_ms_quadro": (t1 - t0) / 1000 / (len(linha["quadros"]) - 1),
            "cpu_principal_mais_viz_e_raster_ms": cpu, "fatias_ms": fatias,
            "worker_cpu_ms_quadro": cpu_worker / (len(linha["quadros"]) - 1),
            "worker_ate_desenho_parede_ms_quadro": janela_do_worker / (len(linha["quadros"]) - 1),
            "camera": {
                "lideres": len({c["lider"] for c in cams}),
                "posicoes": len({(c["x"], c["y"]) for c in cams}),
                "zoom": [min(c["zoom"] for c in cams), max(c["zoom"] for c in cams)],
            },
            "cpu_ms_por_grupo": grupos, "percentual": {k: 100 * ms / cpu for k, ms in grupos.items()},
        }, ensure_ascii=False))


def tempo(arquivos):
    pares = defaultdict(dict)
    for arquivo in arquivos:
        for d in registros(arquivo):
            if d["tipo"] != "tomada":
                continue
            k = d["modo"], d["perfil"], d["caso"]["nome"], d["par"]
            if d["modo"] == "fita":
                pares[k].update(zip(d["ids"], d["tomadas"], strict=True))
            else:
                pares[k][d["id"]] = d
    series = defaultdict(list)
    for (*serie, rodada), lados in sorted(pares.items()):
        if set(lados) == {"base", "aa", "candidata"}:
            series[tuple(serie)].append(lados)
    for (modo, perfil, nome), rodadas in sorted(series.items()):
        metricas = ("paredeMs", "emitirMs", "flushMs") if modo == "fita" else ("fps", "p95", "passos")
        for metrica in metricas:
            a, aa, b = [[r[lado][metrica] for r in rodadas] for lado in ("base", "aa", "candidata")]
            aas, abs_aas, ganhos, base = [], [], [], []
            sentido = 1 if metrica in ("fps", "passos") else -1
            for x, y, z in zip(a, aa, b, strict=True):
                controle = (x + y) / 2
                base.append(controle)
                ruido = 100 * (y - x) / controle if controle else 0
                aas.append(ruido)
                abs_aas.append(abs(ruido))
                ganhos.append(sentido * 100 * (z - controle) / controle if controle else 0)
            escala = len(rodadas[0]["base"]["quadrosMs"]) if modo == "fita" else 1
            print(json.dumps({"modo": modo, "perfil": perfil, "caso": nome, "metrica": metrica,
                "pares": len(rodadas), "base": median(base) / escala, "candidata": median(b) / escala,
                "ganho": median(ganhos), "ganhos": ganhos, "aa": aas, "max_aa": max(abs_aas),
                "melhores": sum(g > 0 for g in ganhos),
            }))


def sondas(arquivos):
    series = defaultdict(list)
    for arquivo in arquivos:
        for d in registros(arquivo):
            if d["tipo"] != "tomada":
                continue
            lados = dict(zip(d["ids"], d["tomadas"], strict=True))
            nome = d["caso"]["nome"]
            a, aa = (lados[k]["paredeMs"] for k in ("base", "aa"))
            controle = (a + aa) / 2
            n = len(lados["base"]["quadrosMs"])
            for k, tomada in lados.items():
                if k in ("base", "aa"):
                    continue
                sonda = k.removeprefix("sonda-") if k.startswith("sonda-") else d.get("refs", {}).get(k, arquivo.stem)
                series[nome, sonda].append({
                    "n": n, "base_ms": controle / n, "sonda_ms": tomada["paredeMs"] / n,
                    "percentual": 100 * (controle - tomada["paredeMs"]) / controle,
                    "aa": 100 * abs(a - aa) / controle,
                })
    for (nome, sonda), pares in sorted(series.items()):
        ganhos = [p["percentual"] for p in pares]
        print(json.dumps({
            "caso": nome, "sonda": sonda, "pares": len(pares), "n": pares[0]["n"],
            "base_ms": median(p["base_ms"] for p in pares), "sonda_ms": median(p["sonda_ms"] for p in pares),
            "percentual": median(ganhos), "ganhos": ganhos, "aa_max": max(p["aa"] for p in pares),
        }))


def prova(arquivos):
    for arquivo in arquivos:
        dados = list(registros(arquivo))
        revalidacoes = defaultdict(list)
        for d in dados:
            if d["tipo"] == "revalidacao":
                revalidacoes[d.get("ref", "piloto")].append(d)
        for ref, casos in revalidacoes.items():
            fases = Counter()
            for d in casos:
                fases.update(d.get("fases", {}))
            print(json.dumps({
                "arquivo": arquivo.name, "perfil": casos[0]["perfil"], "ref": ref,
                "casos": len(casos), "quadros": sum(d["quadros"] for d in casos),
                "matriz": sorted({(d["caso"]["w"], d["caso"]["h"], d["caso"]["dpr"]) for d in casos}),
                "cortes": sum(len(d.get("cortes", [])) for d in casos), "fases": fases,
                "rgba": sum(len(d["rgba"]) for d in casos), "fisica": sum(len(d["fisica"]) for d in casos),
                "aberturas_diferentes": sum(not d["aberturaIgual"] for d in casos),
            }, ensure_ascii=False))
        if revalidacoes:
            continue
        casos = [d for d in dados if d["tipo"] == "tomada"]
        print(json.dumps({
            "arquivo": arquivo.name,
            "casos": len(casos),
            "quadros_por_versao": sum(d["quadros"] for d in casos),
            "cortes": sum(len(d["cortes"]) for d in casos),
            "matriz": sorted({(d["caso"]["w"], d["caso"]["h"], d["caso"]["dpr"]) for d in casos}),
            "max_eventos_de_queda": max((d["cobertura"]["quedas"] for d in casos), default=0),
            "divergencias": {
                k: {
                    "rgba": sum(len(r["rgba"]) for r in resultados),
                    "fisica": sum(len(r["estados"]) for r in resultados),
                    "aberturas": sum(not r["aberturaIgual"] for r in resultados),
                }
                for k, resultados in (
                    ("aa", [r for d in casos for r in d["aa"]]),
                    ("base", [d["base"] for d in casos]),
                    ("candidata", [d["candidata"] for d in casos]),
                )
            },
        }))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("modo", choices=("perfil", "tempo", "sondas", "prova"))
    ap.add_argument("arquivos", type=Path, nargs="+")
    opcoes = ap.parse_args()
    if opcoes.modo == "perfil":
        for arquivo in opcoes.arquivos:
            perfil(arquivo)
    elif opcoes.modo == "tempo":
        tempo(opcoes.arquivos)
    elif opcoes.modo == "sondas":
        sondas(opcoes.arquivos)
    else:
        prova(opcoes.arquivos)
