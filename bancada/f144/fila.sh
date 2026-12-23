(bash bancada/f144/unidade.sh prova bash bancada/f144/provas.sh I bancada/f144/dados/prova.jsonl; bash bancada/f144/unidade.sh controle bash bancada/f144/provas.sh E bancada/f144/dados/controle.jsonl) &
bash bancada/f144/unidade.sh fisica bash bancada/f144/fisica.sh arvores/C &
wait
bash bancada/f144/unidade.sh trios bash bancada/f144/trios.sh
bash bancada/f144/unidade.sh fria-final bash bancada/f144/fria.sh 30
