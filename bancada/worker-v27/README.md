# Worker opcional do Testar sobre a v2.7

A candidata `b1aacce3f223b47ab5a03c787966c947ba7f4403` tem como pai `0741412` (v2.7). Altera `externo.js`, `teste-no-worker.js` e `teste-worker.js`. O Testar inicia o Worker sob demanda com `?worker=1`. A correção reaproveita os retratos numerados da F46 e mantém a execução síncrona da v2.7 quando o Worker está desligado.

**Estado em 05/12/2026, 23h07 de Brasília.** A prova em software, a física e a medição do perfil B fecharam. A prova de pixels na RTX começou com a carga abaixo de 60 e sem linha da F51 ou da F53. A execução foi interrompida após seis casos completos. A medição de tempo na RTX segue pendente.

Na versão anterior, a página consumia o tempo de um lote e podia desenhar com o retrato de um passo anterior. Agora o Worker antecipa até oito passos depois de Largar. A página consome os retratos em ordem, espera se faltar o passo pedido e usa a mesma fração restante da v2.7. Recomeçar e Voltar invalidam a rodada anterior. Quando uma queda corta a pista atrás do ponto já antecipado, o Worker recompõe a física até a fronteira do corte.

## O que a prova cobre

Cima1 e Maratona (`cima4`), 200 e 1.000 bolinhas, simples e 3D, com e sem queda induzida, DPR 1 e 2. Cada combinação usa 66 quadros, com Largar, zoom, câmera lenta, pausa, Recomeçar e Voltar. O controle A/A é rodado em contextos novos antes da comparação com a candidata ligada e desligada.

A fita da F47 injeta a mesma semente, sequência de RAFs e relógio de custo nas quatro tomadas. Inclui um trecho de 14 ms por passo que deve disparar o limite de 25 ms no segundo passo. Na RTX há também uma pausa real de 200 ms após cada quadro, como na prova ritmada da F47. A bancada compara todos os bytes RGBA por SHA-256, além da assinatura da física, posições atuais e anteriores, passo, fração, placar e eventos. A cadência real de jogo é medida em outra série.

As verificações de ciclo induzem falha na criação do Worker, erro durante a corrida e uma resposta pendente ao pressionar Recomeçar ou Voltar. O navegador volta a avançar a física nos quatro roteiros. [Amostras do ciclo](evidencias/ciclo.jsonl).

O conferidor independente passou em **43/43 casos**, incluindo 16 com queda. `fisica.js`, `blocos.js` e o pacote Rapier coincidem byte a byte com a v2.7. As referências são as arquivadas pela bancada v2.7 em `d7d9966`. [Saída do conferidor](evidencias/fisica.txt).

## Paridade em software

| DPR | Casos | A/A | Worker ligado | Worker desligado |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 16 | 1.056/1.056 | 1.056/1.056 | 1.056/1.056 |
| 2 | 16 | 1.056/1.056 | 1.056/1.056 | 1.056/1.056 |

Os 16 casos com queda confirmaram o corte e o recuo da previsão. [Matriz em software](evidencias/software.jsonl).

A prova extra de checkpoint em Cima1 largou 30 bolinhas perto do Final nos dois modos e DPRs. Os **864/864 quadros** coincidiram nos três comparativos e cada roteiro registrou as 30 chegadas. [Checkpoint](evidencias/checkpoint.jsonl).

## Paridade parcial na RTX

**396/396 quadros iguais** nos seis casos concluídos, com A/A estável e o Worker ligado e desligado. São três casos por DPR, todos na Cima1 com 200 bolinhas. Eles cobrem o simples com e sem queda e o 3D sem queda. A parada do navegador encerrou as demais tomadas, que ficaram fora da contagem. [Casos concluídos](evidencias/rtx-parcial.jsonl).

O arquivo das 27 tomadas completas inclui três tomadas do caso seguinte. Para reaproveitar esses dados, extraia o arquivo no diretório de saída antes de reiniciar a matriz nas condições de fila abaixo. [Tomadas para retomar](evidencias/rtx-tomadas-parciais.tar.gz).

## Ganho com janela

Maratona inteira, 1.000 bolinhas, sem queda. Cada linha usa cinco pares A/B e cinco pares A/A, em ordem alternada, com contextos novos e 5 s nominais de coleta depois do preparo. FPS conta os quadros desenhados. Ritmo é a parte do tempo real avançada pela física. O p95 mede o intervalo entre quadros desenhados.

| Perfil e modo | DPR | FPS v2.7 → Worker | Ganho pareado | Maior diferença A/A | Pares acima do A/A | Ritmo v2.7 → Worker | p95 v2.7 → Worker |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| B, simples | 1 | 9,58 → 14,13 | +4,28 FPS (+43,5%) | 2,76 FPS | 4/5 | 17,6% → 84,4% | 133,3 → 100,0 ms |
| B, simples, repetição | 1 | 9,28 → 15,92 | +6,13 FPS (+57,1%) | 2,14 FPS | 4/5 | 16,1% → 91,9% | 150,0 → 83,3 ms |
| B, 3D | 1 | 3,13 → 4,81 | +1,65 FPS (+45,7%) | 1,00 FPS | 5/5 | 6,4% → 32,0% | 1.433,3 → 250,1 ms |

Os FPS e os ritmos de cada lado são medianas das tomadas A/B. A coluna de ganho usa a mediana das diferenças dentro dos pares, em FPS e em percentual. A contagem compara cada diferença com a maior diferença absoluta do A/A. O perfil B usa a configuração da F34 de CDP 4× no renderizador e Canvas 2D em software, com as CPUs 29–31 reservadas para a F52. [Tomadas do perfil B](evidencias/tempo-software.jsonl).

A carga média de um minuto chegou a 136,86 durante a primeira série do simples. A repetição usou o mesmo protocolo e ficou entre 15,93 e 27,85. O ganho foi positivo nos dez pares A/B do simples. No 3D a carga ficou entre 20,29 e 33,26, com ganho positivo nos cinco pares. [Repetição do simples](evidencias/tempo-software-simples-repeticao.jsonl).

## Conflitos nos heads locais

`git merge-tree --write-tree` foi aplicado aos dez heads locais, tanto com `b1aacce` quanto com o head anterior `1edac0c`. O resultado foi o mesmo nos dois. Só `pr/diagnostico-testar` tem conflito textual, em `externo.js`. Os outros nove combinaram sem conflito textual. O resultado é do Git para os pares testados. [Heads e saídas](evidencias/conflitos.txt).

O mesmo comando retorna conflito em `externo.js` ao simular o merge da F46 (`ff40219`) com a v2.7. A F52 aplica sobre `0741412` com saída zero.

| Branch | Resultado |
| --- | --- |
| `pr/diagnostico-testar` | Conflito em `externo.js` |
| `pr/reuso-editor` | Combina |
| `pr/montagem-editor` | Combina |
| `pr/ima-editor` | Combina |
| `pr/codificar` | Combina |
| `pr/grade-fina` | Combina |
| `pr/preparar-pista` | Combina |
| `pr/desenho-cache` | Combina |
| `pr/leituras-rapier` | Combina |
| `pr/portais` | Combina |

## Reprodução

No surge, Chromium 159.0.8154.6 com janela X11 no Xvfb, viewport de 1280 × 720 e escopo systemd de 4 GiB. A série de software roda nas CPUs 29–31 e a RTX usa 4–11. Node 26.13.1 roda na CPU 19. Os perfis são conferidos pelo CDP antes da primeira tomada. O lançador registra uma unidade pesada da F52 por vez sob o lock comum, com PID e remoção da linha ao sair.

Com os objetos Git locais, rode uma etapa por vez. Use diretório novo para cada tomada e redirecione a saída da unidade para guardar os dados. Substitua `software pixel` conforme a etapa, por exemplo `rtx pixel`, `software tempo`, `rtx tempo`, `software fisica` ou `software ciclo`.

```bash
saida=$(mktemp -d /tmp/gude-f52-repro.XXXXXXXX)
awk 'NR == 1 { exit !($1 < 60) }' /proc/loadavg &&
systemd-run --user --unit=gude-f52-repro --collect \
  -p StandardOutput=append:"$saida/saida.jsonl" -p StandardError=append:"$saida/erros.txt" \
  "$PWD/bancada/worker-v27/executar.sh" software pixel "$saida"
```

`pixel` aceita um filtro de expressão regular no formato `pista/bolinhas/modo/queda/DPR`. Use `--setenv=F52_CHECKPOINTS=1` na unidade para selecionar a fita extra de checkpoint. `tempo` aceita `pista/modo/DPR`. Para resumir as evidências em software, rode `python3 bancada/worker-v27/resumir.py bancada/worker-v27/evidencias software`.

Antes de iniciar uma unidade de pixels na RTX, confira a fila sob o lock comum. Ela precisa estar sem linha da F51 ou da F53 e a carga média de um minuto precisa estar abaixo de 60. A série salva a tomada ao terminar e confere a fila antes de cada próxima tomada. Se entrar a F53, a série libera o navegador e sai. Para retomar, use o mesmo diretório de saída depois que a fila liberar. A redação da atualização está em [TEXTO-PR17.md](TEXTO-PR17.md).
