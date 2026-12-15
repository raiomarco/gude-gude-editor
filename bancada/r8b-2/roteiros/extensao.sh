set -eu
cd "$1"
for w in 0 1;do
  while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 10; done
  ALVOS=trio bash r/perfil.sh "$1" r5 rtx 1 2 "$w" '^arena/' >"arena-$w.jsonl" || echo "Falha na arena $w"
done
while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 10; done
RECUPERAR=1 ALVOS='17 trio' bash r/perfil.sh "$1" r5 rtx 1 2 1 '^nada' >e/recuperacao.jsonl
