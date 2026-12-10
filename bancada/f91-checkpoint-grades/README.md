# Grades da física na largada de checkpoint

A v2.9 `ff9bc635c0f929f585ad9b0162961bdd73b69a9a` parte de `a174470d51e4f44d5e3caeb6bd2ff93d963ee6b9` e muda dois arquivos, com 33 adições e 10 remoções. A otimizada `b514e0a6e8d1a8e2336cceabc35e691ee859b4d6` parte de `fbe895713ca1d4327ae7a0debdc2e9db6a1837b2` e muda dois arquivos, com 27 adições e 9 remoções.

A grade do piso contém a caixa inteira de cada polígono. A grade das paredes contém a caixa expandida de cada segmento. A largada consulta a célula de cada posição e mantém as contas de polígono, distância, proximidade entre bolinhas e ordem da fila. A busca percorre todas as paredes se a expansão usada na grade for menor que a folga da largada. Na v2.9, o Testar monta o mundo antes de calcular a fila. Na otimizada, usa a preparação de pista em cache.

## Física e checkpoints

O conferidor de `240b787` passou nos cinco arquivos `referencia-a174470*.json` de cada lado. Cada processo manteve o caso e o resumo originais. `node --check` passou nos quatro arquivos modificados.

As quatro pistas oficiais e os 18 arquivos de teste e estresse de `240b787` vieram sem checkpoints gravados. O roteiro acrescenta 56 bandeiras em cópias das pistas, usando até três entradas de peças espalhadas pelo percurso que acomodem 30 bolinhas. Cada ponto e posição inicial é comparado com `Object.is`, assim como os IDs, posições e assinaturas dos primeiros 300 passos. Na otimizada, a prova usa os módulos do Worker distribuído com a versão. Para a v2.9, a sonda encaminha a lista de posições ao Worker A4 de `6b9c0c9` pela interface existente e acrescenta IDs, posições e assinatura aos retratos de cada passo. O conflito de integração do Worker aparece em `merge-tree.log`.

A sonda de folga reduz a rampa para 0,25 px. A parede em y=65 está a 17,25 px do centro candidato em y=47,75 e sua grade começa em y=48. A candidata repetiu a rejeição da posição pela base. Um sentinela na leitura da grade comprova que a varredura foi usada.

## Imagem e latência

| Prova | v2.9 | Otimizada |
| --- | ---: | ---: |
| Física oficial | 44/44 | 44/44 |
| Checkpoints em 22 pistas, sem e com Worker | 56/56 | 56/56 |
| Folga insuficiente | 1/1 | 1/1 |
| RGBA e câmera efetiva, DPR 1 | 230/230 | 404/404 |
| RGBA e câmera efetiva, DPR 2 | 202/202 | 404/404 |
| Seis cortes F85, DPR 1 | 372/372 | 744/744 |
| Seis cortes F85, DPR 2 | 372/372 | 744/744 |

A imagem usa a fita determinística e a leitura RGBA da R5. O Chromium Headless Shell, em Xvfb próprio, confirmou no CDP que OpenGL, Canvas acelerado, rasterização por GPU e composição por GPU estavam desativados. Cima1 inclui todas as três bandeiras, 3D e Simples, a 2 e 9 ms. Maratona e Tudo Caro incluem troca de bandeira, Recomeçar e gestos de câmera em 3D. A primeira fita da Maratona na v2.9 percorreu as três bandeiras no DPR 1. As demais fitas das duas pistas grandes percorrem a última bandeira, a 2 ms no DPR 1 e 9 ms no DPR 2. Cada combinação usa duas tomadas da própria base como A/A. Na otimizada, os pares incluem o Worker ligado e desligado.

A bateria de seis cortes usa Maratona e Tudo Caro, a 2 e 9 ms, com seis cortes por tomada. Cada tomada também repete a abertura. A otimizada passa a bateria com e sem Worker. Na v2.9, a integração com o Worker A4 tem conflito em `externo.js`. A prova física registra separadamente o Worker A4 usando as posições calculadas pela v2.9 candidata. O gancho da bancada F85 aceita as duas formas de atribuir as posições na abertura para preservar a distribuição de bolinhas prevista na fita.

O ensaio de latência em janela X11 não produziu amostras. Chromium 157 e Chrome for Testing 159 confirmaram o modo em software, mas travaram durante o primeiro círculo de Canvas 2D da própria base, antes do clique. O travamento foi reproduzido fora do jogo com um círculo em 64 × 64. `beginPath()` e `arc()` concluíram, e `fill()` ficou sem resposta. A mesma sonda produziu RGBA `[96, 165, 250, 255]` no Headless Shell. Cima1, Maratona e Tudo Caro ficam sem ganho ou A/A medidos. As duas branches de implementação ficaram locais por causa desse requisito.

## Reprodução

Os roteiros usam cópias em `/tmp/gude-f91-provas`, uma unidade de aplicação por vez registrada em `~/liderancas/carga.tsv`. Cada lançamento verifica a carga e remove sua linha no `trap EXIT`. Cada rodada usa Xvfb próprio, escopo do Chromium de 4 GiB, OpenGL desativado e isolamento dos dispositivos gráficos. A sonda confere o perfil do renderer, Canvas 2D e rasterização a cada tomada.

```bash
bash bancada/f91-checkpoint-grades/roteiros/preparar.sh
pasta=/tmp/gude-f91-provas/scripts
systemd-run --user --unit=gude-f91-fisica-paralela --collect "$pasta/carga.sh" fisica-paralela Física "$pasta/fisica-paralela.sh"
```

Aguarde cada unidade liberar a carga antes da seguinte.

```bash
systemd-run --user --unit=gude-f91-checkpoints --collect "$pasta/carga.sh" checkpoints Checkpoints "$pasta/rodar-checkpoints.sh"
bin_shell="$HOME/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell"
systemd-run --user --unit=gude-f91-pixels --collect "$pasta/carga.sh" pixels Imagem \
  env F91_HEADLESS=1 F91_CHROMIUM="$bin_shell" F91_PIXELS_PARALELO=1 "$pasta/rodar-browser.sh" pixels
systemd-run --user --unit=gude-f91-tempos --collect "$pasta/carga.sh" tempos Latência "$pasta/rodar-browser.sh" tempos
systemd-run --user --unit=gude-f91-f85 --collect --working-directory="$PWD" "$pasta/carga.sh" f85 'Seis cortes' \
  env F91_HEADLESS=1 F73_CHROMIUM="$bin_shell" "$pasta/rodar-f85.sh"
node "$pasta/resumir.mjs"
```

F91 RTX pendente da placa
