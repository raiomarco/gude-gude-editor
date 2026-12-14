# Reprodução

O diretório de trabalho da medição foi /tmp/gude-f109 no surge. Comece com esse caminho livre. A partir do repositório do fork com os objetos das bancadas históricas, crie as worktrees sem trocar a branch do repositório principal.

```bash
set -euo pipefail
t=/tmp/gude-f109
mkdir -p "$t/tmp"
git worktree add --detach "$t/aud" origin/aud/f109
git worktree add --detach "$t/base" b340a53
git worktree add --detach "$t/ref" 6b8e269
for par in recorte:4f28b36 canhao:003390f pouso:fe478b4 quedas:7b5d975; do
  git worktree add --detach "$t/${par%:*}" "${par#*:}"
done
cd "$t/aud/bancada/f109"
mv dados "$t/originais"
if test -d imagens; then mv imagens "$t/fotos-originais"; fi
mkdir dados
bash mesclas.sh "$t" >dados/mesclas.tsv 2>dados/commits.txt
bash preparar.sh "$t"
bash unidade.sh fisica recorte pouso quedas
bash unidade.sh fila
```

Os serviços disputam uma única vaga pelo arquivo de carga. O segundo espera enquanto houver uma linha do GUDE. A fila roda a paridade, a física do canhão, a matriz e os controles da F73. Acompanhe os logs no diretório de trabalho e os registros de etapas em dados. Para retomar, use `bash unidade.sh serie f73 cortes r5 checkpoints`, depois `bash unidade.sh controles`. Os perfis concluídos são pulados. As medições de ganho aproveitam janelas com carga baixa. Se faltar dados/medido ao fim da fila, use `bash unidade.sh ganho`. Em caso de corte por carga, os trios completos da janela são reaproveitados na próxima execução.

A bateria parte dos roteiros R6c, R6c2 e da captura da F98c. O script preparar.sh fixa os objetos Git. adaptar.py compartilha os controles de cada caso entre quatro páginas independentes. worker.py conecta o adaptador de cortes da R6b3 ao Worker de 97eb88f, que em produção não oferece a ação de teste. Em F73 e nos seis cortes o motor avança sob demanda na fita para não recalcular previsões invalidadas a cada corte. A R5 inclui o recuo. Cada modo tem controles do mesmo motor. A captura usa o array exato passado ao SHA-256, confere comprimento e hash no servidor e salva todas as versões divergentes como RGBA gzip.

O microbenchmark extrai do arquivo de cada revisão a área de interesse. No recorte a câmera muda de célula. No canhão as seis distâncias e a árvore recomeçam frias. No pouso são as consultas quentes aos pisos. Em quedas são duas passagens por 1.000 eventos já encerrados. A unidade é ms por operação para o conjunto da pista.

A janela mede a chamada completa a desenharQuadro, na thread principal, CPU 4× pelo CDP, 1280 × 720, DPR 1. É um cenário controlado com 100 bolinhas vivas, 900 quedas encerradas e sem avanço da simulação. A câmera alterna duas células para recorte. Para canhão o primeiro quadro é medido com a consulta fria, já aquecidas as outras camadas. Os outros alvos usam quadros em regime. Os dois controles alternam de posição ao redor da candidata. Cada ponto contém a carga e as frequências em kHz. Só contam trios completos abaixo de 10.

Para recalcular a tabela de desempenho, use `python3 -I tempos.py >dados/tempos.tsv`. A base de cada trio é (A + A′) / 2 e o ruído é |A − A′|. A tabela mostra as medianas dos tempos e das diferenças pareadas. Um ganho passa quando a mediana da diferença supera a mediana do ruído e mais da metade dos trios supera o próprio ruído.
