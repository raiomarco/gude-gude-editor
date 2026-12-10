from pathlib import Path
from json import loads
import sys

logs = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent / "log"

def ler(nome):
    return [loads(linha) for linha in (logs / nome).read_text().splitlines()]

medições = ler("carga-fria-1.jsonl")
renderers = [m for m in medições if m["etapa"] == "renderer"]
assert len(renderers) == 12 and all("SwiftShader" in m["gpu"] for m in renderers)
for m in (m for m in medições if m["etapa"] != "renderer"):
    base = m["lado"] < 2
    tipo = m["etapa"]
    saiu = m["depois"]
    assert m["final"]["preparos"] == (2 if base and m.get("reentrar") else 0 if m.get("falhar") else 1)
    if tipo == "sair-durante-instanciacao":
        assert (saiu["inicializacoes"], saiu["preparos"]) == (1, 0)
    elif m["falhar"]:
        assert m["pedidos"] >= 1
        assert (saiu["inicializacoes"], saiu["preparos"]) == (0, 0)
        assert m["diagnostico"]["hidden"] == (not base)
    elif m["reentrar"]:
        assert m["pedidos"] == 1
        assert (saiu["inicializacoes"], saiu["preparos"]) == (1, 2 if base else 1)
    else:
        assert m["pedidos"] == 1
        assert (saiu["inicializacoes"], saiu["preparos"]) == (int(base), 0)
    print(m["lado"], tipo, m.get("reentrar"), m.get("falhar"), saiu["inicializacoes"], saiu["preparos"])

diagnósticos = [m for m in ler("diagnosticos.jsonl") if "caso" in m]
assert len(diagnósticos) == 5
assert all(m["antes"] == m["depois"] and m["depois"]["voltou"] for m in diagnósticos)
print("Cinco diagnósticos iguais.")
