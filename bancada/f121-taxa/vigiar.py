"""Sai quando a campanha tem N trios, quando para, ou quando aparece desvio claro na candidata."""
import collections, json, pathlib, subprocess, sys, time
D = pathlib.Path(__file__).resolve().parent / "dados"
alvo, limite = int(sys.argv[1]), time.time() + 60 * float(sys.argv[2])
while time.time() < limite:
    f = D / "rtx.jsonl"
    L = [json.loads(l) for l in f.read_text().split("\n") if l] if f.exists() else []
    pag = collections.defaultdict(lambda: collections.defaultdict(set))
    for r in L:
        for v in r["variantes"]:
            pag[(r["cond"], v["quadro"], v["hash"])][v["id"]].add(r["n"])
    claro = [(k[0], k[1], k[2][:8], len(q["direita"])) for k, q in pag.items() if len(q["direita"]) >= 3 and not (q["base"] or q["v297w"])]
    estado = [r["n"] for r in L if r["ok"] and len(set(r["estados"])) > 1]
    vivo = subprocess.run(["systemctl", "--user", "is-active", "-q", "gude-f121t-rtx"]).returncode == 0
    if claro or estado or not vivo or len(L) >= alvo or sum(not r["ok"] for r in L[-10:]) >= 3:
        break
    time.sleep(15)
print("trios", len(L), "vivo", vivo, "claro", claro, "estado", estado)
