from datetime import datetime
from pathlib import Path
import os
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path.home() / "lideranca-clusterops/scripts"))
from tsv_atomico import editar

acao, unidade, descricao, pid = sys.argv[1:]
fila = str(Path.home() / "liderancas/carga.tsv")

def atualizar(linhas):
    if acao == "abrir":
        carga = Path("/proc/loadavg").read_text().strip()
        print(carga, flush=True)
        if float(carga.split()[0]) > float(os.environ.get("GUDE_CARGA_MAX", "60")):
            raise SystemExit("Carga acima do limite da rodada.")
        if any(linha.split("\t")[0] == "gude" for linha in linhas):
            raise SystemExit("Já há uma rodada do GUDE na fila.")
        dados = ["gude", unidade, datetime.now().astimezone().isoformat(), descricao, pid]
        return [*linhas, "\t".join(dados)]
    return [linha for linha in linhas if linha.split("\t")[1:2] != [unidade]] or [""]

editar(fila, atualizar)
