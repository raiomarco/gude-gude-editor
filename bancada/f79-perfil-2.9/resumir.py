import gzip
import json
import os
import sys
from collections import Counter, defaultdict
from pathlib import Path

CANVAS_NATIVOS = {
    "drawImage", "save", "restore", "fill", "stroke", "setTransform", "transform",
    "translate", "rotate", "scale", "beginPath", "moveTo", "lineTo", "arc", "arcTo",
    "closePath", "fillRect", "strokeRect", "clearRect", "rect", "roundRect", "ellipse",
    "quadraticCurveTo", "bezierCurveTo", "clip", "createImageBitmap", "getImageData",
    "putImageData", "measureText", "fillText", "strokeText", "setLineDash", "getLineDash",
    "createPattern", "createLinearGradient", "createRadialGradient", "isPointInPath",
    "getContext", "fillStyle", "strokeStyle", "lineWidth", "lineCap", "lineJoin",
    "globalAlpha", "globalCompositeOperation", "shadowBlur", "shadowColor", "font",
    "textBaseline", "textAlign", "imageSmoothingEnabled", "imageSmoothingQuality",
    "width", "height", "transferFromImageBitmap",
}

def clip_overlap(a, b, t0, t1):
    if b <= t0 or a >= t1:
        return 0.0
    if b <= a:
        return 0.0
    ov = min(b, t1) - max(a, t0)
    return ov / (b - a)

def classificar_gpu(name):
    low = name.lower()
    if any(k in low for k in ("swap", "present", "display", "surface", "frame", "beginframe", "overlay")):
        return "Composição", f"GPU:{name}"
    return "Canvas/raster", f"GPU:{name}"

def analisar_trace(caminho, meta_jsonl=None):
    opener = gzip.open if str(caminho).endswith(".gz") else open
    with opener(caminho, "rt", encoding="utf-8") as f:
        dados = json.load(f)
    events = dados["traceEvents"] if isinstance(dados, dict) else dados

    threads = {}
    for e in events:
        if e.get("ph") == "M" and e.get("name") == "thread_name":
            threads[(e["pid"], e["tid"])] = e.get("args", {}).get("name", "?")

    ts_marks = [e for e in events if e.get("name") == "TimeStamp"]
    t0 = min((e["ts"] for e in ts_marks if e.get("args", {}).get("data", {}).get("message") == "f69-coletaInicio"), default=None)
    t1 = max((e["ts"] for e in ts_marks if e.get("args", {}).get("data", {}).get("message") == "f69-coletaFim"), default=None)
    if t0 is None or t1 is None:
        all_ts = [e["ts"] for e in events if "ts" in e and e.get("ph") != "M"]
        t0 = min(all_ts) if all_ts else 0
        t1 = max(all_ts) if all_ts else 0
    janela_ms = max(0.001, (t1 - t0) / 1000.0)

    # Identifica marcas de quadros e sub-intervalos no Main
    main_keys = {k for k, v in threads.items() if v == "CrRendererMain"}
    worker_keys = {k for k, v in threads.items() if v == "DedicatedWorker thread"}
    comp_keys = {k for k, v in threads.items() if v == "Compositor"}
    viz_keys = {k for k, v in threads.items() if v == "VizCompositorThread"}
    gpu_keys = {k for k, v in threads.items() if v == "CrGpuMain"}
    tile_keys = {k for k, v in threads.items() if v.startswith("ThreadPoolForegroundWorker") or v.startswith("CompositorTileWorker")}

    commits = []
    paints = []
    layouts = []
    rafs = []
    f69_frames = 0
    f79_frames = 0

    for e in ts_marks:
        ts = e.get("ts", 0)
        if ts < t0 or ts > t1:
            continue
        msg = e.get("args", {}).get("data", {}).get("message", "")
        if msg == "f69-desenhoInicio":
            f69_frames += 1
        elif msg == "f79-ed-quadroInicio":
            f79_frames += 1

    # Coleta intervalos X para Main e outras threads
    other_cats = Counter()
    other_ops = Counter()
    other_ops_cat = {}
    main_x_totals = Counter()
    worker_x_totals = Counter()

    for e in events:
        if e.get("ph") != "X":
            continue
        ts = e.get("ts", 0)
        dur = e.get("dur", 0)
        frac = clip_overlap(ts, ts + dur, t0, t1)
        if frac <= 0:
            continue
        tdur = e.get("tdur", dur) * frac
        key = (e.get("pid"), e.get("tid"))
        name = e.get("name", "")

        if key in main_keys:
            if name == "Commit":
                commits.append((ts, ts + dur))
            elif name in ("Paint", "PrePaint", "Layerize", "LocalFrameView::RunPaintLifecyclePhase"):
                paints.append((ts, ts + dur))
            elif name in ("Layout", "UpdateLayoutTree", "LocalFrameView::RunStyleAndLayoutLifecyclePhases", "HitTest"):
                layouts.append((ts, ts + dur))
            elif name == "FireAnimationFrame":
                rafs.append((ts, ts + dur))
            main_x_totals[name] += tdur
        elif key in worker_keys:
            worker_x_totals[name] += tdur
        elif key in tile_keys:
            if name in ("RasterizerTaskImpl::RunOnWorkerThread", "RasterTask"):
                # Evitar somar pai + filho: RasterizerTaskImpl::RunOnWorkerThread engloba RasterTask
                if name == "RasterizerTaskImpl::RunOnWorkerThread":
                    other_cats["Canvas/raster"] += tdur
                    other_ops["RasterTask (TileWorker)"] += tdur
                    other_ops_cat["RasterTask (TileWorker)"] = "Canvas/raster"
            elif "GC" in name and name.startswith("V8.GC_") and "BACKGROUND" in name:
                # Apenas leaves ou top background GC
                if name in ("V8.GC_SCAVENGER_BACKGROUND_SCAVENGE_PARALLEL", "V8.GC_BACKGROUND_YOUNG_ARRAY_BUFFER_SWEEP", "V8.GC_MINOR_MS_BACKGROUND_SWEEPING"):
                    other_cats["GC"] += tdur
                    other_ops["GC background (TileWorker)"] += tdur
                    other_ops_cat["GC background (TileWorker)"] = "GC"
        elif key in comp_keys:
            if name == "RunTask":
                other_cats["Composição"] += tdur
                other_ops["Compositor (thread)"] += tdur
                other_ops_cat["Compositor (thread)"] = "Composição"
        elif key in viz_keys:
            if name == "RunTask":
                other_cats["Composição"] += tdur
                other_ops["VizCompositor (DrawAndSwap)"] += tdur
                other_ops_cat["VizCompositor (DrawAndSwap)"] = "Composição"
        elif key in gpu_keys:
            if name == "RunTask":
                # Classificar melhor se houver subtarefas
                other_cats["Composição"] += tdur
                other_ops["CrGpuMain (RunTask)"] += tdur
                other_ops_cat["CrGpuMain (RunTask)"] = "Composição"

    # Se houver eventos GPUTask/Raster/Skia específicos dentro de CrGpuMain, ajusta divisão Canvas/raster vs Composição
    gpu_raster_us = 0.0
    gpu_total_us = other_ops.get("CrGpuMain (RunTask)", 0.0)
    if gpu_total_us > 0:
        for e in events:
            if e.get("ph") != "X" or (e.get("pid"), e.get("tid")) not in gpu_keys:
                continue
            name = e.get("name", "")
            if name == "GPUTask" or any(k in name for k in ("Raster", "SkiaOutputSurface", "2DCanvas", "Flush", "Decode", "Upload", "GrDrawingManager")):
                if "SwapBuffers" in name or "FinishPaint" in name or "BeginAccess" in name or "EndAccess" in name:
                    continue
                frac = clip_overlap(e.get("ts", 0), e.get("ts", 0) + e.get("dur", 0), t0, t1)
                if frac > 0:
                    gpu_raster_us += e.get("tdur", e.get("dur", 0)) * frac
        gpu_raster_us = min(gpu_raster_us, gpu_total_us)
        if gpu_raster_us > 0:
            other_cats["Composição"] -= gpu_raster_us
            other_cats["Canvas/raster"] += gpu_raster_us
            other_ops["CrGpuMain (Swap/Composição)"] = gpu_total_us - gpu_raster_us
            del other_ops["CrGpuMain (RunTask)"]
            other_ops_cat["CrGpuMain (Swap/Composição)"] = "Composição"
            other_ops["CrGpuMain (GPUTask/Canvas)"] = gpu_raster_us
            other_ops_cat["CrGpuMain (GPUTask/Canvas)"] = "Canvas/raster"
        else:
            other_ops["CrGpuMain (Swap/Composição)"] = other_ops.pop("CrGpuMain (RunTask)")
            other_ops_cat["CrGpuMain (Swap/Composição)"] = "Composição"

    def in_any(t, ivs):
        for a, b in ivs:
            if a <= t <= b:
                return True
        return False

    # Reconstruir V8 CPU profiles
    profiles = {}
    for e in events:
        if e.get("name") == "Profile":
            profiles[e.get("id")] = {
                "pid": e["pid"], "tid": e["tid"],
                "startTime": e["args"]["data"]["startTime"],
                "nodes": {}, "samples": [], "deltas": []
            }
        elif e.get("name") == "ProfileChunk":
            p = profiles[e.get("id")]
            d = e["args"]["data"]
            cp = d.get("cpuProfile", {})
            for n in cp.get("nodes", []):
                p["nodes"][n["id"]] = n
            p["samples"].extend(cp.get("samples", []))
            p["deltas"].extend(d.get("timeDeltas", []))

    v8_cats = Counter()
    v8_ops = Counter()
    v8_ops_cat = {}
    main_active_us = 0.0
    worker_active_us = 0.0

    for p in profiles.values():
        key = (p["pid"], p["tid"])
        tname = threads.get(key, "?")
        is_main = key in main_keys
        is_worker = key in worker_keys
        if not (is_main or is_worker):
            continue
        cur_t = p["startTime"]
        nodes = p["nodes"]
        for s, dt in zip(p["samples"], p["deltas"]):
            cur_t += dt
            if cur_t < t0 or cur_t > t1:
                continue
            node = nodes.get(s)
            if not node:
                continue
            cf = node.get("callFrame", {})
            fn = cf.get("functionName", "") or "(anon)"
            url = cf.get("url", "").split("/")[-1].split("?")[0]
            if fn in ("(idle)", "(root)", "(unresolved)"):
                continue

            if is_main:
                main_active_us += dt
            else:
                worker_active_us += dt

            # Verifica cadeia de chamada para classificar Rapier / Canvas / JS / GC
            cat = None
            op = None

            if fn == "(garbage collector)":
                cat = "GC"
                op = f"V8 GC ({'Worker' if is_worker else 'Main'})"
            elif fn == "(program)":
                if is_main:
                    if in_any(cur_t, commits):
                        cat = "Canvas/raster"
                        op = "Commit (Canvas2D flush/raster)"
                    elif in_any(cur_t, paints):
                        cat = "Canvas/raster"
                        op = "Paint/PrePaint (Blink)"
                    elif in_any(cur_t, layouts):
                        cat = "JS do jogo"
                        op = "Layout/Style (DOM)"
                    else:
                        cat = "JS do jogo"
                        op = "(program) Main/IPC"
                else:
                    cat = "JS do jogo"
                    op = "(program) Worker/IPC"
            elif "rapier" in url or fn.startswith("wasm-function"):
                cat = "Rapier"
                if fn.startswith("wasm-function"):
                    op = "Rapier Wasm (physics step)"
                else:
                    op = f"Rapier JS ({fn})"
            elif not url:
                # Chamada nativa V8/WebIDL: sobe na pilha para achar quem chamou
                cur = node.get("parent")
                caller = None
                while cur and cur in nodes:
                    pn = nodes[cur]
                    pcf = pn.get("callFrame", {})
                    purl = pcf.get("url", "").split("/")[-1].split("?")[0]
                    if purl:
                        pfn = pcf.get("functionName", "") or "(anon)"
                        caller = (purl, pfn)
                        break
                    cur = pn.get("parent")
                if caller and "rapier" in caller[0]:
                    cat = "Rapier"
                    op = f"Rapier Wasm/native ({caller[1]})"
                elif fn in CANVAS_NATIVOS or (caller and caller[0] in ("desenho.js", "desenho-2d.js", "editor.js", "arte.js") and fn in ("clearRect", "getContext")):
                    cat = "Canvas/raster"
                    if caller:
                        op = f"Canvas.{fn} <- {caller[0]}::{caller[1]}"
                    else:
                        op = f"Canvas.{fn} (native)"
                else:
                    cat = "JS do jogo"
                    if caller:
                        op = f"{caller[0]}::{caller[1]} (native:{fn})"
                    else:
                        op = f"native::{fn}"
            else:
                cat = "JS do jogo"
                op = f"{url}::{fn}"

            v8_cats[cat] += dt
            v8_ops[op] += dt
            v8_ops_cat[op] = cat

    # Consolidar totais
    cats = v8_cats + other_cats
    ops = v8_ops + other_ops
    ops_cat = {**other_ops_cat, **v8_ops_cat}

    n_quadros = None
    if meta_jsonl and meta_jsonl.get("nQuadros"):
        n_quadros = meta_jsonl["nQuadros"]
    elif f69_frames > 0:
        n_quadros = f69_frames
    elif f79_frames > 0:
        n_quadros = f79_frames
    elif len(rafs) > 0:
        n_quadros = len(rafs)
    else:
        n_quadros = 1

    total_cpu_ms = sum(cats.values()) / 1000.0
    total_safe = max(0.001, total_cpu_ms)

    cat_summary = {}
    for c in ("JS do jogo", "Rapier", "Canvas/raster", "GC", "Composição"):
        ms = cats.get(c, 0.0) / 1000.0
        cat_summary[c] = {
            "total_ms": round(ms, 2),
            "ms_por_quadro": round(ms / n_quadros, 2),
            "pct_cpu": round(100.0 * ms / total_safe, 1),
        }

    top5 = []
    for op, us in ops.most_common(5):
        ms = us / 1000.0
        top5.append({
            "operacao": op,
            "categoria": ops_cat.get(op, "?"),
            "total_ms": round(ms, 2),
            "ms_por_quadro": round(ms / n_quadros, 2),
            "pct_cpu": round(100.0 * ms / total_safe, 1),
        })

    top15 = []
    for op, us in ops.most_common(15):
        ms = us / 1000.0
        top15.append({
            "operacao": op,
            "categoria": ops_cat.get(op, "?"),
            "total_ms": round(ms, 2),
            "ms_por_quadro": round(ms / n_quadros, 2),
            "pct_cpu": round(100.0 * ms / total_safe, 1),
        })

    return {
        "arquivo": str(Path(caminho).name),
        "janela_ms": round(janela_ms, 1),
        "quadros": n_quadros,
        "fps_efetivo": round(n_quadros / (janela_ms / 1000.0), 2) if n_quadros > 1 else None,
        "cpu_total_ms": round(total_cpu_ms, 2),
        "cpu_ms_por_quadro": round(total_cpu_ms / n_quadros, 2),
        "main_ms": round(main_active_us / 1000.0, 2),
        "worker_ms": round(worker_active_us / 1000.0, 2),
        "categorias": cat_summary,
        "top5": top5,
        "top15": top15,
    }

def main():
    args = sys.argv[1:]
    out_path = None
    if "--out" in args:
        idx = args.index("--out")
        out_path = args[idx + 1]
        args = args[:idx] + args[idx + 2:]

    alvos = []
    metas = {}
    for a in args:
        p = Path(a)
        if p.is_dir():
            for jf in sorted(p.glob("*.jsonl")):
                with open(jf, "r", encoding="utf-8") as f:
                    for line in f:
                        line = line.strip()
                        if not line or not line.startswith("{"):
                            continue
                        try:
                            obj = json.loads(line)
                        except Exception:
                            continue
                        if obj.get("tipo") == "tomada":
                            cen = obj.get("cenario", {})
                            nome = cen.get("nome") or cen.get("acao")
                            perf = obj.get("perfil")
                            modo = obj.get("modo")
                            if modo == "editor":
                                key = f"trace-ed-{perf}-{nome}.json"
                            else:
                                key = f"trace-{perf}-{nome}.json"
                            metas[key] = obj
            for tf in sorted(list(p.glob("trace-*.json")) + list(p.glob("trace-*.json.gz"))):
                alvos.append(tf)
        elif p.exists():
            alvos.append(p)

    resultados = []
    for tf in alvos:
        base_name = tf.name[:-3] if tf.name.endswith(".gz") else tf.name
        res = analisar_trace(tf, metas.get(base_name))
        resultados.append(res)
        fps_str = f"{res['fps_efetivo']:5.1f} fps" if res["fps_efetivo"] else " 1-shot "
        print(f"\n[{res['arquivo']}] janela={res['janela_ms']}ms q={res['quadros']} ({fps_str}) cpu/q={res['cpu_ms_por_quadro']}ms (main={res['main_ms']}ms worker={res['worker_ms']}ms)")
        cats = res["categorias"]
        cat_line = " | ".join(f"{k}: {v['ms_por_quadro']}ms ({v['pct_cpu']}%)" for k, v in cats.items())
        print(f"  Cats: {cat_line}")
        for i, item in enumerate(res["top5"], 1):
            print(f"    {i}. [{item['categoria']:13s}] {item['ms_por_quadro']:6.2f} ms/q ({item['pct_cpu']:4.1f}%)  {item['operacao']}")

    if out_path:
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(resultados, f, ensure_ascii=False, indent=2)
        print(f"\nSalvo em {out_path} ({len(resultados)} traces).")

if __name__ == "__main__":
    main()
