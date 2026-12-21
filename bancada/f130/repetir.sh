set -eu
export RETER=1
echo 4161c8005daf54f7a3228f0c0b9a4f2de22f3c48 > visual/antes.sha
cp capturar.js ensaio.js
for i in $(seq 1 24);do
  uptime
  awk '{exit $1>60}' /proc/loadavg
  bash rodar.sh "captura-$i" || jq -es 'any(.[];.tipo=="prova" and .estados==[])' "dados/captura-$i.jsonl"
  if grep -q 17075dac "dados/captura-$i.jsonl";then break;fi
done
