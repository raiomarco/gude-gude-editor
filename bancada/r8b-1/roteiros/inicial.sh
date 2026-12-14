set -eu
t=$1
cd "$t"
rc=0
for etapa in extra piloto completar;do
  echo "$(date -Is)" "$etapa"
  bash r/"$etapa.sh" "$t" || rc=1
done
exit "$rc"
