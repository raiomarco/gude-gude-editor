# F31 — Queda e fases dos turbos em janela

A F31 volta aos casos acima de 16,7 ms no p95 da principal da A7 e às perdas de desenho e cadência. O recorte tem 80 cenários distintos. Os 78 acima do limite na v2.7 e os 43 acima do limite no D1 ficaram contidos nessa seleção histórica. O commit da auditoria é `d9f9e10`, com a matriz original em `bancada/janela/a7/matriz.md`.

## Matriz medida

| Cenários com p95 acima de 16,7 ms | v2.7 | D1 | Candidata |
| --- | ---: | ---: | ---: |
| Thread principal | 72 | 44 | 18 |
| Chamada de desenho | 66 | 35 | 14 |

Os 80 cenários foram medidos duas vezes por versão, com 30 quadros em cada tomada. A [matriz](matriz.md) consolida o lote com `59818f9` para os 65 cenários sem zoom em 3D e a [repetição com `8078318`](medidas-zoom.jsonl.gz) para os 15 zooms em 3D. Os controles de ambos os lotes são `0741412` e `5a789e8`. Na repetição de zoom, os dois pares de cada cenário rodaram em sequência com a ordem dos três lados alternada. Pela regra da A7, uma perda exige diferença no mesmo sentido em ambos os pares, de pelo menos 1 ms no p95 de desenho ou 10 pontos percentuais de intervalos rAF acima de 20 ms. A candidata teve zero perdas de desenho e uma de cadência na matriz.

| Perdas de desenho registradas na A7 | P95 v2.7 / D1 / candidata (ms) | Custo observado no perfil |
| --- | ---: | --- |
| Maratona, simples, 1.000, DPR 1, zoom e queda | 16,1 / 14,9 / 4,0 | Reconstrução dos caminhos após o corte |
| Maratona, simples, 1.000, DPR 2, perto e queda | 22,1 / 20,2 / 4,8 | Reconstrução dos caminhos após o corte |
| Cima1, 3D, 200, DPR 2, zoom e queda | 13,5 / 10,1 / 5,3 | Geração do atlas das bolinhas e ladrilhos no zoom |
| Tudo Caro, 3D, 200, DPR 2, toda sem queda | 46,2 / 33,5 / 30,7 | Geração simultânea das fases dos turbos |
| Tudo Caro, simples, 200, DPR 2, toda com queda | 51,3 / 49,7 / 11,5 | Reconstrução dos caminhos após o corte |
| Tudo Caro, simples, 1.000, DPR 1, perto e queda | 35,3 / 30,8 / 7,3 | Reconstrução dos caminhos após o corte |
| Tudo Caro, simples, 1.000, DPR 2, perto e queda | 44,6 / 51,9 / 8,5 | Reconstrução dos caminhos após o corte |
| Tudo Caro, simples, 1.000, DPR 2, arrasto e queda | 55,7 / 43,5 / 7,7 | Reconstrução dos caminhos após o corte |

A reconstrução dos caminhos era comum à v2.7 e ao D1. Ela explica os quadros pesados dos seis cenários em simples. A diferença de tempo entre as duas versões antigas oscilou na repetição. No pior cenário histórico, Tudo Caro em simples com arrasto e queda, a proporção de intervalos rAF acima de 20 ms caiu de 28,3% na v2.7 e 20,0% no D1 para 11,7% na candidata.

## Perfil dos gargalos

| Trecho medido em janela | v2.7 (ms) | D1 (ms) | Candidata (ms) |
| --- | ---: | ---: | ---: |
| Simples da Maratona, 1.000, DPR 1, zoom. Mediana dos caminhos nos quatro cortes | 20,8 | 17,1 | 3,7 |
| Simples de Tudo Caro, 1.000, DPR 1, perto. Mediana dos caminhos nos quatro cortes | 36,8 | 31,7 | 4,1 |
| Simples de Tudo Caro, 1.000, DPR 2, arrasto. Mediana dos caminhos nos quatro cortes | 30,1 | 41,8 | 4,4 |
| Maratona em 3D, 1.000, DPR 2, toda. Piso no primeiro corte | 60,2 | 29,2 | 3,0 |
| Maratona em 3D, 1.000, DPR 2, toda. Rampa no primeiro corte | 47,5 | 13,2 | 8,4 |
| Tudo Caro, 3D, 200, DPR 2, toda sem queda. 18 turbos na troca do quadro 7 | 24,4 | 23,5 | 6,3 |
| Tudo Caro, 3D, 200, DPR 2, toda sem queda. 18 turbos na troca do quadro 29 | 13,3 | 22,7 | 3,8 |

Os tempos dos turbos cobrem apenas a geração da fase. O primeiro corte do 3D gerou quatro ladrilhos em cada versão. O perfil mede uma tomada de cada lado e separa os tempos por etapa. A candidata cortou o tempo de piso e rampa nesse quadro, com resultado misto para o desenho inteiro da Maratona em DPR 2 na matriz sem instrumentação.

### Cadência de Tudo Caro sem queda

No 3D com 200 bolinhas, DPR 2 e pista inteira, a matriz mediu 76,7% / 78,3% / 95,0% de intervalos rAF acima de 20 ms na v2.7, no D1 e na candidata. Foi a única perda de cadência da candidata nos dois pares. Em quatro pares adicionais, a v2.7 e a candidata deram 53,3% e 48,3%, com sinais mistos e a GPU compartilhada. O controle que desativou o reaproveitamento do piso sem queda deu 56,7% e foi descartado. Nos quadros mais longos do perfil da candidata, apareceram picos nos canhões, nos topos dos postes e nos efeitos, inclusive em quadros sem troca de fase.

### Atlas da Cima1

No zoom do 3D com queda, 200 bolinhas e DPR 2, o perfil encontrou quadros que construíam 640 células para cerca de 25 bolinhas à vista. Ao mudar o zoom com menos de 64 bolinhas visíveis, o atlas agora gera as células que vai usar. Cada célula conserva a escala, o giro, a posição e as chamadas do atlas completo. Ele pode continuar parcial quando o zoom estabiliza.

Em quatro pares do protótipo, o p95 de desenho da candidata caiu de 17,6 para 9,6 ms, frente a 21,3 ms da v2.7 nos mesmos pares. Na prova ampliada, o retorno ao zoom anterior em Tudo Caro alterou 20 pixels por quadro nos quadros 22 e 23, com diferença de um nível por canal. A correção em `8078318` recria o atlas completo ao voltar a um zoom que tinha recebido células em momentos diferentes. Os dois quadros voltaram a coincidir com a v2.7 na prova dirigida.

## O que mudou

- No simples, os caminhos dos pisos, das paredes e dos postes guardam trechos consecutivos por dono. O corte invalida os ramos que contêm esses trechos. A junção conserva a ordem dos subcaminhos e as mesmas chamadas de pintura. Cada corte ainda entrega uma nova vista, preservando o reinício da espera de 150 ms e o limite de 2.048 px das camadas.
- No 3D, um ladrilho reaproveita o mesmo caminho do piso para o relevo, o material, a sombra e a máscara. A seleção da rampa fica disponível enquanto os índices de parede do ladrilho continuarem iguais.
- O cache dos turbos guarda a geometria usada por todas as fases, com as mesmas caixas e seleção de piso e parede. A geração de cada fase monta o traço das paredes uma vez e usa esse traço nas diferentes larguras. A fase, o degrau de escala e a troca são calculados como antes.

A queda da matriz usa o agendador sintético da A7. A mecânica de corrida do jogo fechado não faz parte do fork. O editor público recebe o conjunto de blocos caídos pela simulação local ou pelo Worker quando um chamador agenda cortes.

## Reprodução

As tomadas rodam no surge com Chromium nas CPUs 12–13 e 16–19, Node na CPU 21, escopo de 4 GiB e registro de carga sob o lock comum. A medida usa janela X11 no Xvfb e verifica ANGLE/Vulkan e Canvas acelerado. Os três lados alternam ordem por cenário e repetição.

```bash
export PLAYWRIGHT_MODULE=/caminho/do/node_modules/playwright
pasta=bancada/janela/f31
saida=/caminho/da/saida
mkdir -p "$saida"
"$pasta/rodar.sh" --saida "$saida" --lista "$pasta/selecionados.txt" \
  --antiga 5a789e8 --alvo otimizado-2.7 --repeticoes 2 --quadros 30 > "$saida/matriz.jsonl"
python3 "$pasta/resumir.py" "$saida/matriz.jsonl"
python3 "$pasta/resumir.py" "$pasta/medidas.jsonl.gz" "$pasta/medidas-zoom.jsonl.gz"
rg '/3d/[12]/zoom/' "$pasta/selecionados.txt" > "$saida/zoom.txt"
"$pasta/rodar.sh" --saida "$saida/zoom" --lista "$saida/zoom.txt" \
  --antiga 5a789e8 --alvo otimizado-2.7 --repeticoes 2 --repetir-cenario --quadros 30
"$pasta/rodar.sh" --saida "$saida/perfil" --lista "$pasta/perdas.txt" \
  --antiga 5a789e8 --alvo otimizado-2.7 --repeticoes 1 --quadros 30 --perfil
"$pasta/rodar.sh" --saida "$saida/prova" --lista "$pasta/perdas.txt" \
  --alvo otimizado-2.7 --headless --prova --repeticoes 1 --quadros 42
```

A prova usa o mesmo relógio de animação dos dois lados. Ela compara SHA-256 do RGBA dos quadros escolhidos, a escala da camada do simples e a fase e escala de cada turbo por quadro. O perfil mede partes de um quadro e tem custo próprio. A contagem e o veredito de desempenho usam as tomadas sem instrumentação.

## Provas e candidatos isolados

- O conferidor da `bancada-2.7` confirmou 16 casos de física com queda e oito corridas de 60 segundos contra `0741412`. A conferência de dados do editor passou em 23 pistas e as três capturas do editor bateram. [Dados de física e editor](fisica-editor.log.gz).
- O primeiro lote de pixels conferiu 462 quadros nos dois visuais, nos dois DPRs, com e sem queda. A prova oficial de queda conferiu 162 quadros na principal e 84 no Worker, incluindo estado da física e a ordem dos cortes na fila. [Hashes no replay](prova-pixels.jsonl.gz) · [Prova oficial e editor](provas-editor-worker.log.gz).
- O atlas final passou nos 210 quadros das 15 cenas de zoom em 3D e em mais 14 quadros da Cima1 mantendo o zoom parado depois do movimento. [Prova dos 15 cenários](prova-zoom.jsonl.gz) · [Zoom estabilizado](prova-zoom-estavel.jsonl.gz).
- Com intervalo de 16 quadros entre cortes, os comandos de piso, parede, poste e obstáculo coincidiram em três cortes da Cima1 e três de Tudo Caro. Na Cima1, a camada saiu nos quadros 5, 21 e 37 e voltou nos quadros 15 e 31. Em Tudo Caro, as 18 fases mudaram juntas nos quadros 7 e 29, com a mesma escala. [Comandos, transições e hashes](prova-transicoes.jsonl.gz).
- A cópia de Pages passou em janela nos quatro ensaios de medição da Maratona em simples e 3D, com e sem Worker, e nas duas largadas ao vivo. [Bancada de Pages](pages.log.gz).
- **A7-04** funciona sobre a v2.7 em `pr/caminhos-simples-queda` (`20ef72f`). **A7-05** funciona sobre a v2.7 em `pr/fases-dos-turbos` (`7d258f1`). São duas branches locais com um commit cada. Cada uma reproduziu os 14 quadros do seu caso isolado. [Prova dos caminhos](prova-pr-caminhos.jsonl.gz) · [Prova dos turbos](prova-pr-turbos.jsonl.gz).
