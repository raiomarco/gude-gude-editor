import json
import statistics
from collections import Counter, defaultdict
from pathlib import Path
import sys


def med(xs):
    return round(statistics.median(xs), 3) if xs else 0.0


def soma(xs):
    return round(sum(xs), 2) if xs else 0.0


def resumir_trace(caminho):
    bruto = json.loads(Path(caminho).read_text(encoding="utf-8"))["traceEvents"]
    tss = sorted(
        (e for e in bruto if e.get("name") == "TimeStamp" and
         e.get("args", {}).get("data", {}).get("message", "").startswith("f69-")),
        key=lambda e: e["ts"],
    )
    inicio = next((e for e in tss if e["args"]["data"]["message"] == "f69-coletaInicio"), None)
    fim = next((e for e in tss if e["args"]["data"]["message"] == "f69-coletaFim"), None)
    if not inicio or not fim:
        return {}
    t0, t1 = inicio["ts"], fim["ts"]
    main_key = (inicio["pid"], inicio["tid"])
    threads = {}
    for e in bruto:
        if e.get("ph") == "M" and e.get("name") == "thread_name":
            threads[e["pid"], e["tid"]] = e.get("args", {}).get("name", "")
    worker_keys = {k for k, n in threads.items() if "DedicatedWorker" in n}
    gpu_keys = {k for k, n in threads.items() if "CrGpuMain" in n}

    def run_task_ms(keys):
        por_t = defaultdict(list)
        for e in bruto:
            if e.get("ph") == "X" and (e["pid"], e["tid"]) in keys and e.get("name") in ("RunTask", "ThreadControllerImpl::RunTask"):
                ts, dur = e["ts"], e.get("dur", 0)
                tdur = e.get("tdur", dur)
                if ts + dur >= t0 and ts <= t1 and dur > 0:
                    frac = (min(ts + dur, t1) - max(ts, t0)) / dur
                    por_t[e["pid"], e["tid"]].append((max(ts, t0), min(ts + dur, t1), tdur * frac))
        total_wall = 0.0
        for items in por_t.values():
            cur = 0
            for s, f_end, _ in sorted(items):
                total_wall += max(0, f_end - max(cur, s))
                cur = max(cur, f_end)
        return round(total_wall / 1000.0, 2)

    readbacks = [
        e["name"] for e in bruto
        if e.get("ph") == "X" and t0 <= e.get("ts", 0) <= t1
        and ("ReadPixels" in e.get("name", "") or "readPixels" in e.get("name", "") or "GetImageData" in e.get("name", ""))
    ]
    return {
        "janelaTraceMs": round((t1 - t0) / 1000.0, 2),
        "mainRunTaskWallMs": run_task_ms({main_key}),
        "workerRunTaskWallMs": run_task_ms(worker_keys),
        "gpuMainRunTaskWallMs": run_task_ms(gpu_keys),
        "eventosReadback": Counter(readbacks),
    }


for linha in Path(sys.argv[1]).read_text(encoding="utf-8").splitlines():
    if not linha.startswith("{"):
        continue
    d = json.loads(linha)
    if d.get("tipo") != "diag":
        continue
    print("=" * 72)
    print(f"CASO: {d['caso']['nome']} | ID: {d['id']} | worker={d['worker']} | FPS={d['fps']:.2f} | p95={d['p95']:.1f} ms | quadros={len(d['quadros'])} | passos={d['passos']} | cortes={len(d['cortes'])}")
    tr = resumir_trace(d["tracePath"])
    print("  TRACE:", tr)
    diag = d.get("f78Diag")
    if diag:
        qd = diag["quadrosDetalhe"]
        print(f"  PAGINA ({len(qd)} quadros medidos):")
        print(f"    esperarAcaoMs total={soma([q['esperarAcaoMs'] for q in qd])} ms | max={round(max((q['esperarAcaoMs'] for q in qd), default=0), 2)} ms | >1ms={[round(q['esperarAcaoMs'], 1) for q in qd if q['esperarAcaoMs'] > 1]}")
        print(f"    avancarMs     total={soma([q['avancarMs'] for q in qd])} ms | med={med([q['avancarMs'] for q in qd])} ms | filaHits={diag['filaHits']} | filaMisses={diag['filaMisses']}")
        print(f"    pintarMs      total={soma([q['pintarMs'] for q in qd])} ms | med={med([q['pintarMs'] for q in qd])} ms | max={round(max((q['pintarMs'] for q in qd), default=0), 2)} ms")
        print(f"    aplicarRetratoMs med={med(diag['aplicarRetratoMs'])} ms | total={soma(diag['aplicarRetratoMs'])} ms")
        print(f"    IPC postMessage Worker->Pagina: passo med={med(diag['ipcPassoMs'])} ms (p95={round(sorted(diag['ipcPassoMs'])[int(len(diag['ipcPassoMs'])*0.95)] if diag['ipcPassoMs'] else 0, 3)} ms) | acao={ [round(x, 2) for x in diag['ipcAcaoMs']] } ms")
        print(f"    cortesRttMs na pagina: {[round(x, 1) for x in diag['cortesRttMs']]} ms | fila descartada nos cortes: {diag['filaDescartadaNosCortes']}")
        print(f"    getImageData durante corrida: {diag['getImageDataCorrida']} | bytesRecebidos: {diag['bytesRecebidos']}")
        w = diag.get("worker")
        if w:
            print(f"  WORKER:")
            print(f"    passosProduzidos={w['passosProduzidos']} | passoMs med={med(w['passoMs'])} ms (total={soma(w['passoMs'])} ms)")
            print(f"    retratoPassoMs med={med(w['retratoPassoMs'])} ms (total={soma(w['retratoPassoMs'])} ms)")
            print(f"    transferable zero-copy: {w['buffersDestacados']}/{w['totalRetratos']} buffers destacados (bytes={w['bytesEnviados']})")
            print(f"    CORTES NO WORKER ({len(w['cortes'])}):")
            for c in w["cortes"]:
                print("     ", {k: (round(v, 2) if isinstance(v, float) else v) for k, v in c.items()})
