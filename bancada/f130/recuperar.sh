set -eu
export RETER=1 MASCARA=1 RECUPERAR=1
cp capturar.js ensaio.js
for versao in base fatias;do
 if [[ $versao = base ]];then cp visual/base.sha visual/antes.sha
 else echo 4161c8005daf54f7a3228f0c0b9a4f2de22f3c48 > visual/antes.sha;fi
 for i in 1 2 3;do
  uptime
  awk '{exit $1>60}' /proc/loadavg
  bash rodar.sh "recuperar-$versao-$i" || jq -es 'any(.[];.tipo=="prova" and .estados==[])' "dados/recuperar-$versao-$i.jsonl"
 done
done
