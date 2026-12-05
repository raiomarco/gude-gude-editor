#!/usr/bin/bash
set -euo pipefail
: "${F45_TEMP:?Informe uma pasta de saída}"
aqui=$(cd "$(dirname "$0")" && pwd)
export F44_FRENTE=f45 F44_FIX_OPT
F44_FIX_OPT=$(git rev-parse --verify fix/otimizado-imagem-2^{commit})
export F44_TEMP="$F45_TEMP/validacao"
executar="$aqui/../imagem-gpu/executar.sh"
modo=${1:-todos}
if [[ $modo != provas ]]; then
  F44_PLANO="$aqui/otimizada.json" F44_REPLAYS=2 \
    "$executar" extra-tempo "$F45_TEMP/otimizada.jsonl" a-1 a-2
fi
if [[ $modo == tempo ]]; then exit; fi
"$executar" validar "$F45_TEMP/otimizada-rgba.jsonl" a-1 a-2 b-1 b-2
F44_ALVOS=fix-otimizado,fix-otimizada-com-worker \
  "$executar" telas "$F45_TEMP/otimizada-telas.jsonl" a-1 a-2 b-1 b-2
python3 -I - "$F45_TEMP/otimizada-rgba.jsonl" "$F45_TEMP/otimizada-telas.jsonl" <<'PY'
import json
import sys
from collections import Counter

for nome, tamanho in zip(sys.argv[1:], (654, 236)):
    contagem = Counter()
    with open(nome, encoding='utf-8') as dados:
        for linha in dados:
            registro = json.loads(linha)
            assert registro['tipo'] != 'erro', registro
            if registro['tipo'] == 'prova':
                assert not registro['diferentes'] and not registro.get('estadosDiferentes'), registro
                contagem[registro['perfil'], registro['dpr']] += registro['nComparados']
    assert contagem == {('a', 1): tamanho, ('a', 2): tamanho, ('b', 1): tamanho, ('b', 2): tamanho}, contagem
PY

pasta="$F45_TEMP/fisica"
mkdir -p "$pasta/base" "$pasta/candidata"
arquivos=(blocos.js bolinhas.js codigo.js desenho.js editor.js externo.js fisica.js rapier2d-compat-0.14.0.es.js tartaruga.js temas.js versao.js)
git archive 0741412 -- "${arquivos[@]}" | tar -x -C "$pasta/base"
git archive "$F44_FIX_OPT" -- "${arquivos[@]}" | tar -x -C "$pasta/candidata"
conferir=(taskset -c 2 node "$aqui/../conferir.mjs")
"${conferir[@]}" gravar-extra "$pasta/base" "$pasta/referencia.json" \
  tudo-caro/1000/3/30 cima4/1000/3/30 cima1/200/5/30 portal-e-encontro/200/5/30 > "$F45_TEMP/fisica.log"
"${conferir[@]}" comparar "$pasta/candidata" "$pasta/referencia.json" >> "$F45_TEMP/fisica.log"
