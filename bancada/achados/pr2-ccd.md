# O PR 2 acelera o editor e muda a física

Medição local no surge, em 03/12/2026, sobre a v2.0 `6e572f1`. O autor relatou 20,1 → 15,3 ms/passo com 5.000 bolinhas sobre a 1.95 `c0bf620`, em uma pista da comunidade. As medições abaixo usam as pistas da bancada.

O primeiro commit e a combinação dos dois mudaram as oito corridas oficiais. Em 28 casos do conferidor, A e C divergiram em 22 cada. B preservou os oito oficiais e divergiu em cinco casos no total, nas duas cargas de `roletas`, nas duas de `longa` e com 5.000 bolinhas distribuídas. O desligamento integral do CCD produziu travessias de parede na `roletas`.

## O que os commits fazem

1. **`39faef4`, física.** Desliga o CCD (detecção contínua de colisão) das bolinhas. Mantém a configuração das outras peças.
2. **`39faef4`, física.** Lê a velocidade antes dos impulsos e estima as seguintes em JS com Δv = impulso/massa. Na varredura das pás, usa a posição anterior com margem de 60 px. Acima de 4 milhões de células, abandona a grade fina e usa as consultas exatas.
3. **`39faef4`, desenho 3D.** Abaixo de 4 px de raio na tela, tira as sombras de contato. Abaixo de 2,5 px, troca a bolinha por um quadrado e agrupa os quadrados por cor.
4. **`39faef4`, desenho Simples.** Descarta bolinhas fora do quadro com margem e agrupa quadrados por cor no zoom distante. Inclui páginas de medição.
5. **`1a2c742`, física.** Começa com CCD desligado e alterna antes do passo do Rapier conforme a velocidade de cada bolinha ativa no chão. Liga estritamente acima de 20 m/s. O commit altera apenas `fisica.js`.

## Como a comparação foi montada

- **Base** é a v2.0 original com a bancada local (`fbcbcfb`). **A** é só `39faef4` (`5f385eb`). **B** é só a regra seletiva de `1a2c742`. **C** são os dois commits (`350a499`).
- Em A e C, preservei a atualização parcial da grade quando um bloco cai. O limite de alocação entra antes de construir a grade. No 3D preservei os efeitos da v2.0 de choque no ar e reaparecimento. O agrupamento em pontos vale quando a bolinha já está opaca.
- B roda em uma cópia temporária da v2.0. Usa o `linvel()` já lido para o pulo da parede, ou lê a velocidade se o pulo estiver desativado. Aplica a regra antes dos impulsos de turbo, rampa e inclinação, no mesmo lugar que C. O blob de `fisica.js` medido é `bc75d6ac9fad923316785f9883ef2dd75ea04c9a`.
- O formulário limita a entrada a 1.000. Ao montar para 5.000 via `montarPista`, o motor ampliou a largada e acomodou as 5.000 bolinhas nas quatro pistas. Na cena distribuída de 5.000 da `cima3`, usei a geometria montada para 1.000 e passei posições explícitas, em grade de 24 px pelo piso, com folga das paredes, pinos, bumpers e caixas. Cada cenário usou as mesmas posições nas quatro revisões.

## Tempo de física

Node v26.13.1 no CPU 0 no surge (Intel Core i9-13980HX). A bancada deixou a CPU irmã 1 livre. Houve cerca de 12% de atividade do sistema nela durante um recorte de sete minutos. Semente `123456789`.

São cinco pares por cenário, em processos novos, com ordem alternada e a mesma execução base em cada rodada de A, B e C. O tempo exclui a montagem da pista e da simulação. A trajetória e a quantidade de bolinhas vivas podem mudar, então o ganho é do cenário completo.

Nas oito combinações oficiais com 200 e 1.000 bolinhas, a mediana do ganho foi **34,8% em A** (15,7% a 58,1%), **12,3% em B** (0,3% a 24,6%) e **29,2% em C** (21,3% a 50,5%). De A para C, o seletivo aumentou o tempo em 8,2% na mediana das comparações pareadas.

As colunas de tempo estão em ms/passo. Os percentuais são as medianas dos ganhos calculados dentro de cada par. Por isso podem diferir da razão direta entre os tempos da tabela. A janela foi de 20 s nas cargas oficiais de 200 e 1.000, 5 s na largada normal de 5.000 e 10 s na carga distribuída.

| Pista | Bolinhas | Janela | v2.0 | A | B | C | Ganho A | Ganho B | Ganho C |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `cima1` | 200 | 20 s | 1,017 | 0,683 | 0,994 | 0,741 | +26,5% | +0,3% | +27,1% |
| `cima1` | 1000 | 20 s | 5,013 | 3,420 | 4,341 | 3,973 | +32,8% | +13,1% | +21,3% |
| `cima2` | 200 | 20 s | 1,632 | 1,148 | 1,211 | 1,110 | +15,7% | +11,6% | +26,7% |
| `cima2` | 1000 | 20 s | 5,551 | 3,394 | 4,912 | 3,934 | +39,5% | +18,0% | +32,0% |
| `cima3` | 200 | 20 s | 1,341 | 0,947 | 1,032 | 0,942 | +29,4% | +18,7% | +21,6% |
| `cima3` | 1000 | 20 s | 7,829 | 4,944 | 6,099 | 5,385 | +36,9% | +24,6% | +31,2% |
| `cima4` | 200 | 20 s | 3,812 | 1,890 | 4,075 | 1,794 | +48,6% | +5,1% | +50,5% |
| `cima4` | 1000 | 20 s | 15,224 | 6,105 | 13,604 | 8,206 | +58,1% | +8,1% | +43,7% |
| `cima1` | 5000 | 5 s | 27,879 | 19,956 | 23,347 | 21,304 | +29,5% | +16,5% | +24,6% |
| `cima2` | 5000 | 5 s | 27,239 | 17,033 | 22,661 | 20,048 | +31,4% | +16,8% | +24,4% |
| `cima3` | 5000 | 5 s | 27,484 | 22,902 | 29,072 | 22,854 | +21,4% | +7,9% | +22,2% |
| `cima3` distribuída | 5000 | 10 s | 34,597 | 20,847 | 25,384 | 24,132 | +34,6% | +26,4% | +25,6% |
| `cima4` | 5000 | 5 s | 51,763 | 24,294 | 46,892 | 27,771 | +53,9% | +7,1% | +45,4% |

Com 5.000 na largada normal, B já diferiu da base na assinatura do passo 300 da `cima1` (`510e1619` → `4f801936`). As duas tinham 32 saídas e nenhuma chegada nesse ponto. B conservou a assinatura no mesmo checkpoint na `cima2`, na `cima3` e na `cima4`.

## Estado e resultado das corridas

O conferidor da frente R2 (`bancada-2.0`, `d494a8a`) resume o estado a cada 60 passos nas pistas oficiais. A cópia da v2.0 bateu nos oito casos antes da comparação com os patches.

Nas tabelas, cada cenário traz o primeiro checkpoint diferente, o primeiro passo em que a assinatura de posição e velocidade divergiu quando disponível (entre parênteses), e **chegadas / quedas / primeira chegada em segundos**. Queda é `sim.quedas`. O traço indica que ninguém chegou na janela.

### Quatro pistas oficiais em 60 s

A e C divergiram nos oito casos. B bateu com a referência em todos os checkpoints e nas assinaturas de cada passo. Na `cima2` com 1.000 bolinhas, C teve 18 chegadas e 31 quedas a menos que a base. A primeira chegada foi 1,79 s mais tarde.

| Pista | Bolinhas | Janela | v2.0 | A | B | C |
| --- | --- | --- | --- | --- | --- | --- |
| `cima1` | 200 | 60 s | 199 / 0 / 35,83 | **360** (360) · 198 / 1 / 34,66 | **IGUAL** · 199 / 0 / 35,83 | **360** (360) · 198 / 1 / 34,66 |
| `cima1` | 1000 | 60 s | 556 / 72 / 37,23 | **240** (216) · 568 / 65 / 30,90 | **IGUAL** · 556 / 72 / 37,23 | **300** (264) · 585 / 67 / 36,69 |
| `cima2` | 200 | 60 s | 138 / 61 / 34,07 | **600** (547) · 159 / 40 / 34,07 | **IGUAL** · 138 / 61 / 34,07 | **600** (547) · 159 / 40 / 34,07 |
| `cima2` | 1000 | 60 s | 513 / 148 / 34,46 | **240** (210) · 485 / 106 / 26,03 | **IGUAL** · 513 / 148 / 34,46 | **600** (567) · 495 / 117 / 36,25 |
| `cima3` | 200 | 60 s | 0 / 15 / — | **360** (343) · 0 / 16 / — | **IGUAL** · 0 / 15 / — | **360** (343) · 0 / 15 / — |
| `cima3` | 1000 | 60 s | 0 / 4 / — | **240** (206) · 0 / 3 / — | **IGUAL** · 0 / 4 / — | **300** (257) · 0 / 9 / — |
| `cima4` | 200 | 60 s | 0 / 26 / — | **540** (517) · 0 / 24 / — | **IGUAL** · 0 / 26 / — | **540** (517) · 0 / 15 / — |
| `cima4` | 1000 | 60 s | 0 / 7 / — | **240** (206) · 0 / 6 / — | **IGUAL** · 0 / 7 / — | **420** (416) · 0 / 8 / — |

Com o CCD sempre ligado em A, ainda houve divergência em três pistas com 200 bolinhas na janela de 600 passos. Na `cima1`, no passo 360, a bolinha 17 manteve as coordenadas e o `vx` saiu de −11,74878693 para −11,74878597 m/s. A pista usa a grade fina e não tem roleta, o que isola o efeito da reconstrução de velocidades.

Com 5.000 distribuídas na `cima3`, B divergiu no passo 76 e terminou 60 s com 2.029 chegadas ante 2.031 da base. A primeira chegada foi a mesma até os centésimos e nenhuma das duas teve quedas. Na `roletas` com 200 e 1.000, B divergiu nos passos 324 e 331, respectivamente, com a mesma contagem final de quedas da base.

### Sondas e corrida distribuída

| Pista | Bolinhas | Janela | v2.0 | A | B | C |
| --- | --- | --- | --- | --- | --- | --- |
| `funil-com-pinos` | 200 | 60 s | 197 / 3 / 8,24 | **IGUAL** · 197 / 3 / 8,24 | **IGUAL** · 197 / 3 / 8,24 | **IGUAL** · 197 / 3 / 8,24 |
| `roletas` | 200 | 60 s | 0 / 200 / — | **300** (264) · 0 / 200 / — | **360** (324) · 0 / 200 / — | **360** (324) · 0 / 200 / — |
| `roletas` | 1000 | 60 s | 0 / 1000 / — | **240** (211) · 0 / 1000 / — | **360** (331) · 0 / 1000 / — | **300** (249) · 0 / 1000 / — |
| `funis` | 200 | 60 s | 0 / 0 / — | **IGUAL** · 0 / 0 / — | **IGUAL** · 0 / 0 / — | **IGUAL** · 0 / 0 / — |
| `funis` | 1000 | 60 s | 0 / 0 / — | **240** (211) · 0 / 0 / — | **IGUAL** · 0 / 0 / — | **300** (246) · 0 / 0 / — |
| `cima3` | 5000 | 60 s | 2031 / 0 / 0,65 | **60** (1) · 2071 / 0 / 0,65 | **120** (76) · 2029 / 0 / 0,65 | **60** (1) · 2084 / 2 / 0,65 |

### Pistas de teste da R2

| Pista | Bolinhas | Janela | v2.0 | A | B | C |
| --- | --- | --- | --- | --- | --- | --- |
| `portal-e-encontro` | 200 | 25 s | 193 / 7 / 8,67 | **414** · 193 / 7 / 8,67 | **IGUAL** · 193 / 7 / 8,67 | **414** · 193 / 7 / 8,67 |
| `apocalipse` | 200 | 8 s | 0 / 200 / — | **IGUAL** · 0 / 200 / — | **IGUAL** · 0 / 200 / — | **IGUAL** · 0 / 200 / — |
| `bumper-e-caixa` | 100 | 35 s | 68 / 32 / 15,37 | **300** · 67 / 33 / 15,42 | **IGUAL** · 68 / 32 / 15,37 | **300** · 67 / 33 / 15,42 |
| `funil-com-pinos` | 200 | 90 s | 197 / 3 / 8,24 | **IGUAL** · 197 / 3 / 8,24 | **IGUAL** · 197 / 3 / 8,24 | **IGUAL** · 197 / 3 / 8,24 |
| `canhoes-cruzados` | 200 | 60 s | 36 / 154 / 15,32 | **306** · 34 / 159 / 15,41 | **IGUAL** · 36 / 154 / 15,32 | **306** · 34 / 159 / 15,41 |
| `cima3` | 200 | 180 s | 184 / 16 / 73,16 | **360** · 182 / 18 / 66,21 | **IGUAL** · 184 / 16 / 73,16 | **360** · 184 / 16 / 66,21 |
| `cima4` | 200 | 180 s | 0 / 139 / — | **540** · 0 / 135 / — | **IGUAL** · 0 / 139 / — | **540** · 0 / 104 / — |
| `cima4` @final | 30 | 15 s | 30 / 0 / 1,72 | **60** · 30 / 0 / 1,72 | **IGUAL** · 30 / 0 / 1,72 | **60** · 30 / 0 / 1,72 |

### Pistas de estresse da R2

| Pista | Bolinhas | Janela | v2.0 | A | B | C |
| --- | --- | --- | --- | --- | --- | --- |
| `tudo-caro` | 200 | 60 s | 0 / 74 / — | **300** · 0 / 136 / — | **IGUAL** · 0 / 74 / — | **360** · 0 / 94 / — |
| `tudo-caro` | 1000 | 60 s | 0 / 201 / — | **240** · 0 / 299 / — | **IGUAL** · 0 / 201 / — | **300** · 0 / 225 / — |
| `longa` | 200 | 60 s | 0 / 0 / — | **60** · 0 / 0 / — | **60** · 0 / 0 / — | **60** · 0 / 0 / — |
| `longa` | 1000 | 60 s | 0 / 0 / — | **60** · 0 / 0 / — | **60** · 0 / 0 / — | **60** · 0 / 0 / — |
| `diagonal` | 200 | 60 s | 0 / 0 / — | **IGUAL** · 0 / 0 / — | **IGUAL** · 0 / 0 / — | **IGUAL** · 0 / 0 / — |
| `diagonal` | 1000 | 60 s | 0 / 0 / — | **IGUAL** · 0 / 0 / — | **IGUAL** · 0 / 0 / — | **IGUAL** · 0 / 0 / — |

## Travessias de parede e pino

A sonda lê o centro antes e depois de `physicsPipeline.step`. Exclui bolinhas no ar ou no cano e peças desligadas. Assim, os teletransportes e saltos executados pelo código da corrida depois do Rapier ficam fora da contagem.

Para parede, o segmento dos centros precisa cruzar o interior da cápsula entre suas pontas e sair além de raio + meia espessura. A sonda conta separadamente a saída quando o centro já começa sobreposto à cápsula. Para pino, exige que ambos os centros estejam livres e que o segmento entre eles passe pelo interior do círculo. O teste geométrico usa as posições nas pontas do passo, com tolerância de 0,05 px.

No controle sintético, uma bolinha lançada de `x = −20 px` a 100 m/s cruzou a parede em A e chegou a `x = +30 px` em um passo. Em um teste separado, fez o mesmo com um pino circular de raio 5 px. A base, B e C seguraram a bolinha em `x ≈ −15,50 px` nos dois testes. As assinaturas do controle com obstáculos isolados bateram nas quatro revisões nas velocidades testadas entre 12 e 30 m/s, incluindo 20 e 20,001 m/s.

Em uma contraprova artificial, a bolinha começou parada e recebeu 100 m/s de um turbo no próprio passo. A força foi de 6.000 m/s², acima do limite de 40 m/s² do editor. B e C atravessaram a parede como A, porque a decisão de CCD já tinha sido tomada com velocidade zero. A base segurou a bolinha. O teste delimita a equivalência observada nas pistas.

Na pista de estresse `roletas`, A registrou **60 travessias de parede com 200 bolinhas** e **268 com 1.000**, contra zero na base. No passo 239 do caso de 1.000, a bolinha 865 cruzou a parede de índice 129, com velocidade pré-passo de 132,30 m/s. As 1.000 bolinhas caíram nas duas revisões, mas A registrou apenas 143 pulos intencionais da parede, ante 1.000 na base.

Em 60 s, só A registrou travessias nas pistas sondadas. As células mostram **parede / pino / saída com sobreposição inicial**. São ocorrências por peça e passo.

| Pista | Bolinhas | v2.0 | A | B | C |
| --- | --- | --- | --- | --- | --- |
| `cima4` | 200 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| `cima4` | 1000 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| `funil-com-pinos` | 200 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| `roletas` | 200 | 0 / 0 / 0 | 60 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| `roletas` | 1000 | 0 / 0 / 0 | 268 / 0 / 2 | 0 / 0 / 0 | 0 / 0 / 0 |
| `funis` | 200 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| `funis` | 1000 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| `cima3` | 5000 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |

## Desenho no Chromium

Chromium 157.0.8103.38 headless, CPUs 26–27, 1280 × 720 e DPR 1. O CDP confirmou Canvas 2D, rasterização e composição acelerados com ANGLE/Vulkan na NVIDIA RTX 4090 Laptop. Usei `--enable-gpu --use-gl=angle --use-angle=vulkan --enable-features=Vulkan --disable-vulkan-surface`.

As cenas mantêm a física parada para comparar as mesmas posições e cores. São cinco pares alternados de 20 quadros após 40 de aquecimento, nos dois modos do editor. Os tempos são medianas da duração da chamada de desenho em ms. O p95 dos intervalos de `requestAnimationFrame` acompanha a cadência observada no Chromium headless.

| Pista | Bolinhas | Câmera | Raio (px) | Modo | v2.0 | A | Ganho pareado | p95 rAF v2.0 → A |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `cima1` | 200 | inteira | 1,35 | 3D | 5,90 | 4,90 | +19,1% | 16,8 → 16,7 |
| `cima1` | 200 | inteira | 1,35 | simples | 0,30 | 0,30 | +0,0% | 16,8 → 16,8 |
| `cima1` | 1000 | inteira | 1,35 | 3D | 9,40 | 5,40 | +42,6% | 33,3 → 16,7 |
| `cima1` | 1000 | inteira | 1,35 | simples | 0,70 | 0,50 | +16,7% | 16,8 → 16,8 |
| `cima2` | 200 | inteira | 1,63 | 3D | 9,70 | 8,40 | +11,6% | 16,8 → 16,8 |
| `cima2` | 200 | inteira | 1,63 | simples | 0,60 | 0,60 | +0,0% | 16,8 → 16,8 |
| `cima2` | 1000 | inteira | 1,63 | 3D | 13,40 | 8,10 | +39,3% | 33,4 → 16,8 |
| `cima2` | 1000 | inteira | 1,63 | simples | 0,70 | 0,50 | +16,7% | 16,8 → 16,8 |
| `cima3` | 200 | inteira | 1,28 | 3D | 6,90 | 6,10 | +11,6% | 16,7 → 16,7 |
| `cima3` | 200 | inteira | 1,28 | simples | 0,80 | 0,80 | +0,0% | 16,7 → 16,8 |
| `cima3` | 1000 | inteira | 1,28 | 3D | 13,70 | 7,60 | +45,3% | 50,1 → 16,8 |
| `cima3` | 1000 | inteira | 1,28 | simples | 1,20 | 1,10 | +14,3% | 16,8 → 16,7 |
| `cima4` | 200 | inteira | 0,14 | 3D | 11,20 | 9,70 | +8,1% | 33,4 → 33,4 |
| `cima4` | 200 | inteira | 0,14 | simples | 18,30 | 18,40 | -4,6% | 83,4 → 83,4 |
| `cima4` | 1000 | inteira | 0,14 | 3D | 28,60 | 10,00 | +64,7% | 33,4 → 33,4 |
| `cima4` | 1000 | inteira | 0,14 | simples | 16,00 | 15,20 | +5,0% | 66,7 → 66,7 |
| `cima3` | 5000 | inteira | 1,28 | 3D | 50,70 | 6,20 | +87,6% | 83,4 → 16,8 |
| `cima3` | 5000 | inteira | 1,28 | simples | 1,90 | 1,30 | +35,0% | 33,3 → 16,8 |
| `cima3` | 1000 | perto | 8,40 | 3D | 13,60 | 13,30 | +2,9% | 50,0 → 33,4 |
| `cima3` | 1000 | perto | 8,40 | simples | 0,90 | 0,80 | +0,0% | 16,7 → 16,7 |

## Compatibilidade com F1 e F3

**F1 (leitura sem wrapper) e CCD seletivo podem rodar juntos.** A regra seletiva reaproveitou `velocidadeEm(corpo, leitura)` para a medição na `otimizado` `91b4bbe`. A F1 reduz a alocação dos getters. O CCD seletivo reduz os corpos que passam pelo solver contínuo. A aritmética de A e C mexe nos mesmos getters e pode alterar o arredondamento em relação ao Rapier.

**F3 (geometria) e CCD seletivo também podem rodar juntos.** A F3 guarda a posição pós-Rapier durante a varredura das pás e relê quando uma pá desloca a bolinha. Essa lógica cobre o trabalho que A tenta reduzir com uma margem sobre a posição antiga. A F3 acelera a construção da grade fina. O limite de alocação de A trata pistas enormes e se sobrepõe às mudanças posteriores de grade esparsa da F12. Na `cima4`, A e C caem no caminho sem grade fina porque a caixa da pista pede 8.645.175 células.

Na `roletas` de estresse com 1.000 bolinhas, a sonda mediu deslocamentos brutos de até 120 px em um passo de A. A margem de 60 px sobre a posição anterior usada em A e C fica abaixo desse deslocamento.

Na `otimizado`, em cinco pares de `cima3` com 1.000 bolinhas por 20 s, B reduziu **5,390 → 4,199 ms/passo**. O ganho pareado mediano foi **22,0%**, com faixa de 15,3% a 27,1% e assinatura `c781293c` em todos os pares. Essa branch já reúne F1, F3 e outras otimizações.

Sobre a 1.95 original, no mesmo caso, B reduziu **7,555 → 5,840 ms/passo**. O ganho pareado foi de **22,4%** na mediana, com faixa de 19,2% a 27,0% e a mesma assinatura.

Para a v2.0, o encaixe esperado é usar o getter da F1 na comparação de 20 m/s e manter a varredura e a grade da F3. O ganho na branch combinada da v2.0 fica em aberto, pois o perfil de colisões e o código mudaram desde a 1.95.
