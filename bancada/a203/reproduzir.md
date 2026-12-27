# Reprodução

Na raiz de uma cópia de `aud/a203` com os commits do fork. Node 26.15, Playwright Core e Chromium 159.0.8154.6. Os caminhos de Playwright e Chromium podem ser indicados em PLAYWRIGHT_CORE e CHROMIUM. O script usa o slice do surge. Os dados brutos já estão aqui. Para repetir, use uma cópia com a pasta dados vazia, pois os roteiros acrescentam linhas.

```sh
bash bancada/a203/gude-preparar.sh
rodar_gude_a203() { bash bancada/a203/gude-rodar.sh "$@"; }
rodar_gude_a203 bash bancada/a203/gude-prova.sh
rodar_gude_a203 node bancada/a203/gude-lugares.mjs
rodar_gude_a203 bash bancada/a203/gude-medir.sh
rodar_gude_a203 bash bancada/a203/gude-imagem.sh
GUDE_GPU=1 rodar_gude_a203 bash bancada/a203/gude-imagem.sh
rodar_gude_a203 node bancada/a203/gude-limite.mjs pura antiga limite
rodar_gude_a203 node bancada/a203/gude-pares.mjs
rodar_gude_a203 node bancada/a203/gude-erros.mjs
rodar_gude_a203 bash bancada/a203/gude-mesclas.sh > bancada/a203/dados/mesclas.txt
rodar_gude_a203 bash bancada/a203/gude-conflitos.sh > bancada/a203/dados/conflitos.txt
rodar_gude_a203 node bancada/a203/gude-resumo.mjs
```

As mesclas usam as referências remotas disponíveis e a branch local aud/v300-checkpoint. As provas usam a bancada e as nove referências de e992805e, com a conferência de eliminados de 2a7bd623. Os scripts extraem cópias locais em .gude-a203. Nenhuma página precisa de servidor.

**Tempos.** A é 4c7ba5b6, B é 97b60b99. A/B/B/A em sete blocos por pista e por ambiente, mediana das 14 tomadas de cada lado. Cada bloco acima ou igual a 12 de load1 em qualquer amostra é repetido. Node aquece uma vez cada lado e mede só a função, três chamadas por tomada nas pistas curtas e uma nas grandes. O campo antes é o número de lugares com a função da v2.97 sobre a mesma geometria. A bandeira fica 100 px antes da entrada do Final. A Maratona tem 276 peças e é carregada inteira pela função de teste, sem passar pelo limite do gerador de código.

**Chromium.** Uma página nova por tomada, 1280 × 800, 2D por software, sem largar, câmera na bandeira com zoom 0,4 e semente fixa. O roteiro prepara a pista e a bandeira antes do clique. Do pointerup real em captura até o callback de requestAnimationFrame registrado depois do quadro do jogo. Inclui recriar o mundo e desenhar, sem esperar a apresentação física no monitor. A prova de imagem separada desenha nos instantes 1.000, 1.250 e 1.500 ms. Compara câmera, passo, quantidade de bolinhas e SHA-256 do RGBA do canvas em A/A/B, DPR 1 e 2.
