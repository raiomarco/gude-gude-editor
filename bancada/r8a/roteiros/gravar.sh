#!/usr/bin/bash
# Rodar da raiz da bancada-2.97. Até quatro processos, dentro da unidade de carga.
set -eu
export BASE=${1:?árvore do produto} SAIDA=${2:?pasta de saída}
r=$SAIDA/referencia-d0b95ec
export r
gravar() {
  node bancada/conferir.mjs "$1" "$BASE" "$r$2.json" --v29 "${@:3}"
}
export -f gravar
serie() {
  case $1 in
    oficiais) gravar gravar "" ;;
    queda) gravar gravar-queda -queda ;;
    botao) gravar gravar-extra -botao-e-porta botao-e-porta/30/20/1 ;;
    v295) gravar gravar-extra -v295 bumper-espelho/1/1/1 bumper-lado/1/1/1 portal-s/1/1/1 portal-legado/1/1/1 \
      parede-em-pedacos/1/1/1 ccd-rapidas/3/1/1 ;;
    extra) gravar gravar-extra -extra portal-e-encontro/200/25/6 apocalipse/200/8/6 bumper-e-caixa/100/35/6 \
      funil-com-pinos/200/90/6 canhoes-cruzados/200/60/6 cima3/200/180 cima4/200/180 cima4/30/15@final pecas-v25/200/90/6 ;;
    *) gravar gravar-extra "-estresse-$1" "$1/200/60" "$1/1000/60" ;;
  esac
}
export -f serie
pistas=(tudo-caro longa diagonal roletas funis)
printf '%s\n' tudo-caro oficiais queda extra longa diagonal roletas funis botao v295 | xargs -P4 -n1 bash -ec 'serie "$1"' _
node --input-type=module - "$r" "${pistas[@]}" <<'JS'
import fs from 'node:fs';
const [r,...ids] = process.argv.slice(2);
const pacotes = ids.map(id=>JSON.parse(fs.readFileSync(r+"-estresse-"+id+".json")));
const saida = {...pacotes[0], casos:pacotes.flatMap(p=>p.casos)};
fs.writeFileSync(r+"-estresse.json", JSON.stringify(saida));
JS
