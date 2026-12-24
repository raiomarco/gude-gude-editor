#!/bin/bash
# quatro repetições válidas (CPU alheia ≤ 25%) em 4× e em 1×, com a ordem dos braços invertida a cada uma; SBK = controle positivo
export PATH=/opt/homebrew/bin:$PATH
cd "$(dirname "$0")" || exit 1
A=V,BMP,ENXUTO,TUDO,SBK,V2; B=V2,SBK,TUDO,ENXUTO,BMP,V
validas(){ node -e "const l=require('fs').existsSync('pareado.jsonl')?require('fs').readFileSync('pareado.jsonl','utf8').trim().split('\n').map(JSON.parse):[];console.log(l.filter(x=>x.cpu===$1&&x.cpuAlheia<=25).length)"; }
for alvo in 1 2 3 4; do for cpu in 4 1; do
  while [ "$(validas $cpu)" -lt $alvo ]; do
    [ "$(date +%H%M)" -ge 2055 ] && { echo HORA; exit; }
    node espera.mjs || { echo JOGO; exit; }
    if [ $((alvo%2)) = 1 ]; then o=$A; else o=$B; fi
    node pareado.mjs $cpu /tmp/a166-par.json.gz pareado.jsonl $o || { echo ERRO; exit; }
  done
done; done
echo FIM
