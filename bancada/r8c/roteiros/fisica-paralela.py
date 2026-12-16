from concurrent.futures import ThreadPoolExecutor, as_completed
from json import dumps, loads
from pathlib import Path
from queue import Queue
from subprocess import run
import sys

raiz = Path(sys.argv[1])
bancada = raiz / "bancada295/bancada"
pasta = raiz / "dados/fisica-por-caso"
pasta.mkdir(exist_ok=True)
ref_pref = "referencia-d0b95ec"
cpus = Queue()
for cpu in range(16, 24):
    cpus.put(cpu)
log_inicial = raiz / "dados/fisica-principal.log"
linhas_iniciais = log_inicial.read_text().splitlines() if log_inicial.exists() else []
processados = [linha.strip() for linha in linhas_iniciais
               if linha.startswith("IGUAL ")]
casos = []

for sufixo in ("-v297","-v296","-desvio","-v295", "", "-extra", "-estresse", "-queda", "-botao-e-porta"):
    entrada = loads((bancada / ("desvio-d0b95ec.json" if sufixo == "-desvio" else f"{ref_pref}{sufixo}.json")).read_text())
    originais = entrada["casos"]
    pares = (originais.items() if isinstance(originais, dict) else enumerate(originais))
    for ordem, (id_caso, dados) in enumerate(pares):
        arquivo = pasta / f"{sufixo.lstrip('-') or 'oficial'}-{ordem:02d}.json"
        if isinstance(originais, dict):
            pista, quantidade = id_caso.split("/")
            novo = {**entrada, "pistas": [pista], "bolinhas": [int(quantidade)], "casos": {id_caso: dados}}
            rotulo = f'{id_caso}/{novo["segundos"]}s'
        else:
            novo = {**entrada, "casos": [dados]}
            rotulo = f'{dados["pista"]}/{dados["n"]}'
            if sufixo == "-queda":
                rotulo += " com queda"
            else:
                rotulo += f'/{dados["segundos"]}s'
                if dados.get("checkpoint"):
                    rotulo += f' @{dados["checkpoint"]}'
        arquivo.write_text(dumps(novo))
        casos.append(("worker", arquivo))
        if not any(p.split(" assinatura ", 1)[0].split(" ", 1)[1].strip() == rotulo for p in processados):
            casos.append(("principal", arquivo))

def conferir(motor, arquivo):
    cpu = cpus.get()
    try:
        if motor == "worker":
            args = [raiz / "fisica-worker.mjs", raiz, arquivo]
        else:
            args = [bancada / "conferir.mjs", "comparar", raiz / "candidata", arquivo]
        saida = run(["taskset", "-c", str(cpu), "node", "--no-warnings", *args],
                    capture_output=True, text=True)
        (pasta / f"{motor}-{arquivo.stem}.log").write_text(saida.stdout + saida.stderr)
        return motor, arquivo.stem, saida
    finally:
        cpus.put(cpu)

# Começa pelas sondas e despacha no máximo oito processos dentro da unidade.
with ThreadPoolExecutor(max_workers=8) as pool:
    tarefas = [pool.submit(conferir, *caso) for caso in casos]
    for tarefa in as_completed(tarefas):
        motor, nome, saida = tarefa.result()
        print(f"{motor} {nome}\n{saida.stdout}{saida.stderr}", end="", flush=True)
        if saida.returncode:
            for pendente in tarefas:
                pendente.cancel()
            sys.exit(saida.returncode)

for motor in ("principal", "worker"):
    logs = [p.read_text() for p in sorted(pasta.glob(f"{motor}-*.log"))]
    if motor == "principal":
        logs += processados
    iguais = sum(linha.startswith("IGUAL ") for log in logs for linha in log.splitlines())
    assert iguais == 59, (motor, iguais)
    print(f"{motor}: 57/57 e 2/2")
