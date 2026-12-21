#!/usr/bin/bash
# F116: espera a janela (load1 < 10 e nenhuma outra unidade GUDE pesada na carga.tsv), checando a cada 5 min por até 24 h;
# quando abre, registra a carga (flock -x, trap EXIT) e roda a medição sob Xvfb. Resultado em ~/gude-f116-ganho/{brutos.jsonl,resumo.md}.
set -u
OUT=$HOME/gude-f116-ganho
carga=$HOME/liderancas/carga.tsv
id=gude-f116-ganho-$$
est=$OUT/estado.txt
prazo=$(( $(date +%s) + 24*3600 ))
echo "$(date -Is) aguardando janela (load1 < 10, sem outra unidade gude na carga); prazo 24 h" > "$est"
while :; do
  if awk '{exit ($1>=10)}' /proc/loadavg && awk -F '\t' '$1=="gude"{o=1} END{exit o}' "$carga"; then break; fi
  if [ "$(date +%s)" -ge "$prazo" ]; then echo "$(date -Is) DESISTI: 24 h sem janela" >> "$est"; exit 3; fi
  sleep 300
done
exec 9>"$carga.lock"
flock -x 9
printf 'gude\t%s\t%s\t%s\t%s\n' "$id" "$(date -Is)" "F116 ganho A/B/A' das ideias 1 e 2 na v2.97, Chromium CPU 4x" "$$" >> "$carga"
flock -u 9
limpar() { flock -x 9; sed -i "/^gude[[:space:]]${id}[[:space:]]/d" "$carga"; flock -u 9; }
trap limpar EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
echo "$(date -Is) janela aberta: medindo (load1 $(cut -d' ' -f1 /proc/loadavg))" >> "$est"
export TMPDIR=$(mktemp -d /tmp/gude-f116.XXXXXXXX)
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 8-15 node "$OUT/roteiro/medir.mjs" 9>&- >> "$OUT/medir.log" 2>&1
rc=$?
node "$OUT/roteiro/resumir.mjs" > "$OUT/resumir.log" 2>&1
echo "$(date -Is) fim da medição rc=$rc; resumo em $OUT/resumo.md" >> "$est"
exit $rc
