set -eu
for etapa in imagem completar natural fisica tempo; do
 uptime
 while ! awk '{exit $1>60}' /proc/loadavg;do sleep 30;uptime;done
 echo "$(date -Is) $etapa"
 if [[ $etapa == imagem ]];then bash a/imagem.sh || echo "conferir interrupção";else bash a/$etapa.sh;fi
done
