set -euo pipefail
t=$1
cd "$t"
export ALVOS=opt
for rodada in 1 2 3 4 5; do
  while ! awk '{exit ($1>60)}' /proc/loadavg;do timeout 30 sleep 30 || true;done
  bash r/perfil.sh "$t" r5 software 1 2 1 '^dom/759/2 ' > "e/piloto-janela-$rodada.jsonl"
  bash r/perfil.sh "$t" r5 rtx 1 2 1 '^f52/2/cima4/3d ' > "e/piloto-maratona-$rodada.jsonl"
done
bash r/dirigida.sh "$t"
