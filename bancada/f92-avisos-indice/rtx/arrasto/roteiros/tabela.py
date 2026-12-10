from collections import defaultdict
import json
import sys

tipo, *arquivos = sys.argv[1:]
dados = [json.loads(l) for nome in arquivos for l in open(nome, encoding="utf8") if l.startswith("{")]
versoes = {"ab":"v2.9", "cd":"Otimizada"}
pistas = {"cima1":"Cima1", "cima4":"Maratona", "tudo-caro":"Tudo Caro"}
if tipo == "cortes":
    print("| Raster | Versão | Worker | DPR | Custo | Pista | Cortes | RGBA no conjunto | A/A exato | Abertura |")
    print("| --- | --- | --- | ---: | ---: | --- | ---: | ---: | ---: | --- |")
    for r in sorted(dados, key=lambda r: (r["raster"],r["versao"],r["worker"],r["dpr"],r["custo"],r["pista"])):
        print(f'| {r["raster"]} | {versoes[r["versao"]]} | {"Sim" if r["worker"] else "Não"} | {r["dpr"]} | {r["custo"]} ms | '
              f'{pistas[r["pista"]]} | {r["cortes"]} | {r["quadros"]}/{r["quadros"]} | '
              f'{r["iguaisAA"]}/{r["quadros"]} | {"OK" if r["abertura"] else "Fora do conjunto"} |')
elif tipo == "pixels":
    print("| Versão | Pista | DPR | Custo | RGBA no conjunto | Quadros com mais de um hash na base |")
    print("| --- | --- | ---: | ---: | ---: | ---: |")
    for r in dados:
        if r.get("tipo") == "conjunto-base":
            assert not r["falta"]
            print(f'| {versoes[r["lados"]]} | {r["nome"]} | {r["dpr"]} | {r["custo"]} ms | '
                  f'{r["quadros"]}/{r["quadros"]} | {len(r["variantes"])} |')
elif tipo == "limiar":
    print("| Perfil | Canhões | Pisos | Base (ms) | Com grade (ms) | Ganho | A/A |")
    print("| --- | ---: | ---: | ---: | ---: | ---: | ---: |")
    for d in dados:
        print(f'| {d["perfil"]} | {d["n"]} | {d["p"]} | {d["base"]:.3f} | {d["candidata"]:.3f} | '
              f'{d["ganho"]:+.1f}% | {d["aa"]:.1f}% |')
else:
    f91 = tipo == "janela-f91"
    print("| Perfil | Versão | " + ("Pista | Worker | Ação" if f91 else "Pista | Canhões / pisos | Métrica") +
          " | Base (ms) | Candidata (ms) | Delta (ms) | A/A (ms) | Acima do A/A |")
    print("| --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: | --- |")
    nomes = {"quadroMs":"Quadro", "sincronizadoMs":"Quadro sincronizado", "choquesMs":"Recálculo de avisos"}
    for d in dados:
        if f91:
            perfil, par, pista, worker, metrica = d["grupo"]
            detalhe = "Sim" if worker else "Não"
        else:
            perfil, par, pista, canhoes, pisos, metrica = d["grupo"]
            detalhe = f"{canhoes} / {pisos}"
        r = d["resumo"]
        print(f'| {perfil.upper()} | {versoes[par]} | {pistas.get(pista, pista)} | {detalhe} | {nomes.get(metrica, metrica)} | '
              f'{r["base"]:.3f} | {r["candidata"]:.3f} | {r["ganho"]:+.3f} | {r["aa"]:.3f} | '
              f'{"Sim" if d["acimaAA"] else "Não"} ({d["paresAcimaAA"]}/{d["n"]}) |')
