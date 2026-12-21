set -euo pipefail
export ALVOS=antes TAMANHOS=1280x720
v=$PWD/visual
for p in rtx software; do for d in 1 2; do for w in 1 0; do for c in 2 9; do
 arq=dados/$p-$d-$w-$c.jsonl
 if [[ -s $arq && $(grep -c '"tipo":"prova"' "$arq") == 3 ]];then continue;fi
 uptime
 while ! awk 'NR==1{exit $1>60}' /proc/loadavg;do sleep 30; uptime;done
 echo "$(date -Is) $arq"
 bash "$v/r/perfil.sh" "$v" f73 "$p" "$d" "$c" "$w" normal > "$arq"
 grep -c '"tipo":"prova"' "$arq"
done; done; done; done
