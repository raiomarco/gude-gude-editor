#!/usr/bin/env python3
"""Atribui tempo de parede do pointermove à apresentação, sem dupla contagem."""
import json
import sys
from bisect import bisect_left
from collections import Counter
from itertools import pairwise
from statistics import mean, median

DOM = {"UpdateLayoutTree", "Layout", "PrePaint", "Paint", "LocalFrameView::RunPaintLifecyclePhase"}
COMPOSICAO = {
    "Layerize", "ProxyMain::BeginMainFrame::commit", "ProxyImpl::ReadyToCommit",
    "LayerTreeHost::WaitForCommitCompletion", "RasterTask", "Display::DrawAndSwap",
}
ENVIO = "SubmitCompositorFrameToPresentationCompositorFrame"


def intervalo(evento, nome):
    return evento["ts"], evento["ts"] + evento["dur"], nome


def contabilizar(fases, sobreposicoes, inicio, fim):
    limites = {inicio, fim}
    for a, b, _ in fases + sobreposicoes:
        if inicio < b and a < fim:
            limites.update((max(inicio, a), min(fim, b)))
    totais = Counter()
    for a, b in pairwise(sorted(limites)):
        nome = next((n for x, y, n in sobreposicoes if x <= a and b <= y), None)
        if nome is None:
            nome = next((n for x, y, n in fases if x <= a and b <= y), "espera após a thread principal")
        totais[nome] += (b - a) / 1000
    return totais


def apresentacoes(eventos, pid):
    pendentes = {}
    pares = set()
    for e in eventos:
        if e["pid"] != pid or e["name"] != ENVIO:
            continue
        chave = e["tid"], tuple(e["id2"].items())
        if e["ph"] == "b":
            pendentes[chave] = e["ts"]
        if e["ph"] == "e" and chave in pendentes:
            pares.add((pendentes.pop(chave), e["ts"]))
    return sorted(pares)


def resumir(eventos):
    movimentos = [e for e in eventos if e["name"] == "f61:movimento"]
    pid, tid = movimentos[0]["pid"], movimentos[0]["tid"]
    principal = [e for e in eventos if e["pid"] == pid and e["tid"] == tid]
    relogio = [e["ts"] for e in principal]
    envios = apresentacoes(eventos, pid)
    fases_frame = [e for e in principal if e["ph"] == "X" and e["name"] == "ProxyMain::BeginMainFrame"]
    commits = [e for e in principal if e["ph"] == "X" and e["name"] == "ProxyMain::BeginMainFrame::commit"]
    desenhos = [e for e in eventos if e["pid"] == pid and e["ph"] == "X" and e["name"] == "MainFrame.Draw"]
    totais = Counter()
    latencias, sincronas, cpu_pos_raf = [], [], []
    quadros_usados = set()
    for i, movimento in enumerate(movimentos):
        seguinte = movimentos[i + 1]["ts"] if i + 1 < len(movimentos) else float("inf")
        janela = principal[bisect_left(relogio, movimento["ts"]):bisect_left(relogio, seguinte)]
        despacho = next(e for e in janela if e["name"] == "EventDispatch")
        inicio = despacho["ts"]
        fim_evento = despacho["ts"] + despacho["dur"]
        marcas = []
        imas = {}
        for evento in janela:
            nome = evento["name"]
            if nome.startswith("f42-etapa:"):
                marcas.append((evento["ts"], nome.removeprefix("f42-etapa:")))
                if nome == "f42-etapa:fim":
                    break
            if nome == "f61:retorno da montagem":
                marcas.append((evento["ts"], "reanalisarRapido depois de montarPista"))
            if nome in {"f61:ímã", "f61:fim do ímã"}:
                imas[nome] = evento["ts"]
        assert marcas and marcas[-1][1] == "fim"
        fim_raf = marcas[-1][0]
        sincronas.append((fim_raf - inicio) / 1000)
        quadro = next((e for e in fases_frame if e["ts"] <= marcas[0][0] and fim_raf <= e["ts"] + e["dur"]), None)
        if quadro is None:
            continue
        fim_principal = quadro["ts"] + quadro["dur"]
        commit = next((e for e in commits if fim_raf <= e["ts"] <= fim_principal), None)
        if commit is None:
            continue
        proximo_commit = next((e["ts"] for e in commits if e["ts"] > commit["ts"]), seguinte)
        desenho = next((e for e in desenhos if commit["ts"] <= e["ts"] < proximo_commit), None)
        if desenho is None:
            continue
        apresentacao = next((par for par in envios
                             if desenho["ts"] <= par[0] <= desenho["ts"] + desenho["dur"]), None)
        if apresentacao is None or apresentacao[0] in quadros_usados:
            continue
        envio, fim = apresentacao
        quadros_usados.add(envio)
        latencias.append((fim - inicio) / 1000)
        fim_raf_marcado = next(e for e in janela if e["ts"] == fim_raf and e["name"] == "f42-etapa:fim")
        if all(k in quadro for k in ("tts", "tdur")) and "tts" in fim_raf_marcado:
            cpu_pos_raf.append((quadro["tts"] + quadro["tdur"] - fim_raf_marcado["tts"]) / 1000)
        inicio_quadro = max(fim_evento, quadro["ts"])
        fases = [
            (inicio, fim_evento, "pointermove"),
            (fim_evento, inicio_quadro, "espera pelo RAF"),
            (inicio_quadro, marcas[0][0], "preâmbulo do RAF"),
            (fim_raf, fim_principal, "pós-RAF na thread principal sem fatia identificada"),
        ]
        fases += [(a, b, nome) for (a, nome), (b, _) in pairwise(marcas)]
        fases = [(a, b, "montarPista" if nome == "reanálise" else nome) for a, b, nome in fases]
        gc, canvas, dom, composicao = [], [], [], []
        for evento in eventos:
            if evento["ts"] >= fim:
                break
            if evento["ph"] != "X" or not evento.get("dur") or evento["ts"] + evento["dur"] <= inicio:
                continue
            nome = evento["name"]
            if evento["pid"] == pid and evento["tid"] == tid and evento["ts"] < fim_principal:
                if nome in {"MinorGC", "MajorGC"}:
                    gc.append(intervalo(evento, "GC"))
                elif nome in DOM:
                    dom.append(intervalo(evento, "DOM nativo"))
                elif evento["ts"] >= fim_raf and ("Canvas" in nome or "Flush" in nome):
                    canvas.append(intervalo(evento, "Canvas depois do RAF"))
            eh_viz = nome == "Display::DrawAndSwap" and evento["ts"] >= envio
            eh_renderer = nome != "Display::DrawAndSwap" and evento["pid"] == pid and evento["ts"] >= fim_raf
            if nome in COMPOSICAO and (eh_viz or eh_renderer):
                composicao.append(intervalo(evento, "composição ativa e raster"))
        ima = [(imas["f61:ímã"], imas["f61:fim do ímã"], "ímã")] if len(imas) == 2 else []
        totais.update(contabilizar(fases, gc + canvas + dom + composicao + ima, inicio, fim))
    return {
        "movimentos": len(movimentos),
        "sem_apresentacao_atribuida": len(movimentos) - len(latencias),
        "mediana_ms_despacho_raf": median(sincronas),
        "mediana_ms_despacho_apresentacao": median(latencias),
        "media_ms": mean(latencias),
        "cpu_principal_pos_raf_ms": mean(cpu_pos_raf),
        "fases": {nome: {"ms": ms / len(latencias), "pct": 100 * ms / sum(latencias)}
                  for nome, ms in totais.most_common()},
    }


with open(sys.argv[1]) as arquivo:
    for linha in arquivo:
        print(json.dumps(resumir(json.loads(linha)), ensure_ascii=False))
