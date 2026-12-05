"""Resume as amostras da F37 e calcula as fatias de CPU por cenário."""
import argparse
import json
from collections import Counter, defaultdict
from pathlib import Path
from statistics import median


def registros(arquivo):
    for linha in arquivo.read_text().splitlines():
        yield json.loads(linha)


def total_ms(eventos):
    """Soma intervalos de CPU sem contar eventos aninhados em dobro."""
    por_thread = defaultdict(list)
    for evento in eventos:
        if evento.get("tdur", 0) > 0:
            por_thread[(evento["pid"], evento["tid"])].append(
                (evento["tts"], evento["tts"] + evento["tdur"])
            )
    total = 0
    for intervalos in por_thread.values():
        fim = 0
        for a, b in sorted(intervalos):
            total += max(0, b - max(fim, a))
            fim = max(fim, b)
    return total / 1000


def perfil(pasta):
    for amostra in registros(pasta / "perfil.jsonl"):
        if "caso" not in amostra:
            continue
        assert not amostra["erros"] and not amostra.get("falha"), amostra
        caso = amostra["caso"]
        trace = pasta / f'trace-{caso.replace("/", "-")}.json'
        eventos = json.loads(trace.read_text())["traceEvents"]
        bruto = amostra["bruto"]
        n = len(bruto)
        marcas = {}
        for nome in ("inicio", "desenho", "fim"):
            marcas[nome] = sorted(
                (e for e in eventos if e["name"] == "TimeStamp" and
                 e.get("args", {}).get("data", {}).get("message") == f"f37-{nome}"),
                key=lambda evento: evento["ts"]
            )[-n:]
        inicios, desenhos, fins = (marcas[k] for k in ("inicio", "desenho", "fim"))
        for quadro, a, b, c in zip(bruto, inicios, desenhos, fins, strict=True):
            assert a["ts"] <= b["ts"] <= c["ts"], caso
            assert abs((c["ts"] - a["ts"]) / 1000 - quadro[1] - quadro[2]) < 3, caso
            assert abs((b["ts"] - a["ts"]) / 1000 - quadro[1]) < 10, caso
        fase = Counter()
        fase_aquecida = Counter()
        for i, quadro in enumerate(bruto):
            fase.update(quadro[4]["tempos"])
            if i >= 3:
                fase_aquecida.update(quadro[4]["tempos"])
        t0, t1 = inicios[0]["ts"], fins[-1]["ts"]
        pid, tid = inicios[0]["pid"], inicios[0]["tid"]
        render = [e for e in eventos if e["ph"] == "X" and t0 <= e["ts"] <= t1]
        principal = [e for e in render if e["pid"] == pid and e["tid"] == tid]
        medidos = {}
        for nome, busca in (
            ("viz", ["Display::DrawAndSwap"]),
            ("quad_software", ["SoftwareRenderer::DoDrawQuad"]),
            ("compositor", ["ProxyImpl::ScheduledActionDraw"]),
            ("raster", ["RasterTask"]),
        ):
            medidos[nome] = total_ms(e for e in render if e["name"] in busca)
        medidos["lifecycle"] = total_ms(e for e in principal if
                                       e["name"] == "WebFrameWidgetImpl::UpdateLifecycle")
        medidos["pre_desenho"] = sum(b["tts"] - a["tts"] for a, b in zip(inicios, desenhos)) / 1000
        medidos["desenho"] = sum(c["tts"] - b["tts"] for b, c in zip(desenhos, fins)) / 1000
        medidos["skia_durante_desenho"] = total_ms(
            e for e in principal if "disabled-by-default-skia" in e.get("cat", "") and
            any(b["ts"] <= e["ts"] and e["ts"] + e["dur"] <= c["ts"] for b, c in zip(desenhos, fins))
        )
        medidos["finalizar_canvas_fora_callback"] = total_ms(
            e for e in principal if e["name"] == "CanvasRenderingContext2D::FinalizeFrame" and
            not any(a["ts"] <= e["ts"] < c["ts"] for a, c in zip(inicios, fins))
        )
        indice = sum(medidos[chave] for chave in ("pre_desenho", "desenho", "lifecycle", "viz", "compositor", "raster"))
        print(json.dumps({
            "caso": caso, "n": n, "fps": amostra["fps"], "cortes": len(amostra["cortes"]),
            "parede_ms": amostra["ms"],
            "cpu_ms": medidos, "cpu_rastreada_ms": indice,
            "desenho_parede_ms": sum(q[2] for q in bruto),
            "etapas_parede_ms": dict(fase.most_common()),
            "etapas_aquecidas_parede_ms": dict(fase_aquecida.most_common())
        }, ensure_ascii=False))


def pares(arquivos):
    grupos = defaultdict(dict)
    for arquivo in arquivos:
        for d in registros(arquivo):
            if "caso" not in d or d.get("falha") or d.get("erros"):
                continue
            grupos[(d["perfil"], d["caso"], d["par"], d["rodada"])][d["lado"]] = d
    series = defaultdict(list)
    for (perfil, caso, par, _), tomadas in grupos.items():
        if len(tomadas) != 2:
            continue
        series[(perfil, caso, par)].append((tomadas["original"], tomadas["candidata"]))
    for (perfil, caso, par), tomadas in sorted(series.items()):
        if len(tomadas) != 3:
            continue
        dados = {}
        for chave in ("fps", "desenhoP95", "ritmo"):
            dados[chave] = {
                "base": median(a[chave] for a, _ in tomadas),
                "alvo": median(b[chave] for _, b in tomadas),
                "delta_pct": [100 * (b[chave] / a[chave] - 1) for a, b in tomadas],
            }
        print(json.dumps({"perfil": perfil, "caso": caso, "par": par, **dados}))


if __name__ == "__main__":
    args = argparse.ArgumentParser()
    subcomandos = args.add_subparsers(dest="acao", required=True)
    subcomandos.add_parser("perfil").add_argument("pasta", type=Path)
    subcomandos.add_parser("pares").add_argument("arquivos", type=Path, nargs="+")
    opcoes = args.parse_args()
    if opcoes.acao == "perfil":
        perfil(opcoes.pasta)
    else:
        pares(opcoes.arquivos)
