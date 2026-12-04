# Pirâmide da pista no Testar 3D

## Spike 2 · aproximação e volta à resolução nativa

O perfil da Longa em DPR 2 colocou o pior quadro da aproximação do Spike 1 em 135,9 ms. Desenhar as bolinhas e seus efeitos custou 103,2 ms, copiar a pirâmide custou 27,3 ms e montar o atlas custou 4,8 ms. O quadro não gerou ladrilhos. Antecipar só a plataforma deixaria a maior parte do custo no mesmo lugar.

No Spike 2, a plataforma tem uma pirâmide mais leve, montada no Worker. O nível mais alto tem metade da resolução por eixo do Spike 1. A prévia abre mão das sombras internas e da rampa das paredes. O Worker recebe no máximo uma solicitação de ladrilho por vez. A fila leva em conta a área visível e a posição estimada dois quadros à frente, com uma cota por quadro durante o gesto. Nessa fase, os ladrilhos prontos podem substituir a pirâmide. Durante o zoom, a partir de 8 px de diâmetro por bolinha, o quadro é desenhado em 65% da resolução CSS e ampliado. O pan mantém a resolução nativa para as bolinhas. Enquanto a pirâmide é montada, o Testar já desenha em 2D.

Após 120 ms de câmera parada, o desenho volta à resolução nativa e monta os ladrilhos no Canvas principal. O Worker pinta na escala nominal, mas uma prova por ladrilho encontrou até 18 níveis de diferença. Por isso os bitmaps do Worker só entram no caminho aproximado. O atlas nativo conserva o histórico de tamanhos do renderer, com rasterização adiada durante a aproximação.

### Origem do resíduo

Na Maratona DPR 2, trocar de tela para a captura preservou o resíduo. Retirar a plataforma zerou a diferença. Os hashes da textura do piso, da sombra interna, do cenário e da sombra externa coincidiram. Na abertura, as duas versões copiaram os mesmos 15 ladrilhos na mesma escala. Dois diferiram. O primeiro estágio que mudou o hash foi a pintura do material do piso. Pintar esses dois ladrilhos num Canvas novo produziu o mesmo hash nas duas versões. Pintá-los num Canvas que já havia pintado naquela escala reproduziu os hashes divergentes da base. Para os dois ladrilhos próximos inspecionados, reutilizar o Canvas após pintar à escala de 1/32 reproduziu os hashes da base. A diferença depende do histórico de reutilização do Canvas. A paridade com o histórico de rasterização do renderer original segue como critério de promoção do spike.

### Provas do Spike 2

Os tempos usam 1.000 bolinhas, viewport de 1.280 × 720, DPR 1 e 2 e os gestos F25. Chromium 157 com canvas acelerado, ANGLE/Vulkan e RTX 4090 Laptop. A bancada verificou o limite de 4 GiB e a afinidade 16–17 em `/proc` para o processo do navegador e da GPU. O Node fica na CPU 18. Pico e p95 abaixo medem o tempo síncrono de desenho entre os quadros intermediários de cada trecho. O intervalo real entre RAFs e as pausas depois do gesto ficam nos dados brutos. As capturas com o relógio lógico comparam quadros com a mesma pose e o mesmo passo de física. O PNG sai de uma segunda superfície, para que a leitura dos pixels não altere o Canvas do Testar.

A rodada abaixo usa uma tomada por combinação, com o controle do Spike 1 e a versão final do Spike 2 em passadas sucessivas. Na aproximação da Longa em DPR 2, o pico caiu de **133,8 para 38,3 ms** e o p95 de **112,8 para 34,6 ms**. Ao afastar, o pico caiu de 121,8 para 32,5 ms. O retorno à imagem nativa ainda teve um pico de 131,8 ms nas pausas dessa pista. O pan em DPR 2 ficou mais caro nas duas pistas.

| Pista | DPR | Gesto | Spike 1 pico / p95 (ms) | Spike 2 pico / p95 (ms) | Pico nas pausas (ms) |
| --- | ---: | --- | ---: | ---: | ---: |
| Maratona | 1 | Pan | 15,7 / 14,5 | 16,9 / 15,7 | 14,0 → 20,0 |
| Maratona | 1 | Zoom | 21,9 / 15,5 | 21,1 / 16,8 | 15,2 → 123,2 |
| Maratona | 1 | Pinça | 13,0 / 9,4 | 16,5 / 9,6 | 36,3 → 30,1 |
| Maratona | 2 | Pan | 45,3 / 38,9 | 78,4 / 59,1 | 49,4 → 44,6 |
| Maratona | 2 | Zoom | 43,2 / 40,5 | 37,2 / 31,7 | 54,6 → 128,8 |
| Maratona | 2 | Pinça | 23,1 / 22,2 | 26,1 / 20,8 | 34,5 → 42,8 |
| Longa | 1 | Pan | 14,4 / 14,4 | 16,4 / 15,9 | 19,6 → 19,6 |
| Longa | 1 | Zoom | 66,5 / 38,4 | 31,7 / 27,5 | 18,1 → 63,0 |
| Longa | 1 | Pinça | 9,9 / 9,1 | 8,2 / 7,8 | 29,5 → 27,0 |
| Longa | 2 | Pan | 40,4 / 36,8 | 66,2 / 48,9 | 62,7 → 55,9 |
| Longa | 2 | Zoom | 133,8 / 112,8 | 38,3 / 33,9 | 130,6 → 131,8 |
| Longa | 2 | Pinça | 19,1 / 18,4 | 18,8 / 18,6 | 31,4 → 24,4 |

| Pista | Montagem em DPR 1 / 2, Spike 1 → Spike 2 (ms) | Pirâmide RGBA, Spike 1 → Spike 2 | Memória do escopo durante o zoom próximo, Spike 1 → Spike 2 |
| --- | --- | --- | --- |
| Maratona | 1.685 → 180 / 2.036 → 188 | 9,6 → 2,4 MiB | 586 → 772 MiB (DPR 1) · 624 → 739 MiB (DPR 2) |
| Longa | 1.425 → 419 / 1.437 → 425 | 15,8 → 4,0 MiB | 619 → 729 MiB (DPR 1) · 669 → 802 MiB (DPR 2) |

Além dos níveis da pirâmide, o cache do Worker reteve de 49,5 a 64,0 MiB de bitmaps durante o zoom. A amostragem de VRAM por processo registrou 16 MiB nos dois lados, sem detectar aumento. A memória do escopo contabiliza todo o Chromium, incluindo o processo da GPU. A medição da montagem acima antecede os gestos da bancada.

Na interface do Testar, com a Longa em DPR 2, do clique em 3D até receber a pirâmide foram 3,27 s no Spike 1 e 0,73 s no Spike 2. O maior intervalo de RAF enquanto aguardava caiu de 1.033 para 66,7 ms. Depois de receber a pirâmide, a primeira transição para o desenho nativo ainda teve um intervalo de 399,9 ms. Voltar ao 2D liberou o desenho, e Esc fechou o Testar nas duas tomadas.

| Pista | DPR | Zoom no meio | Zoom perto | Parada aberta | Parada perto | Pinça durante | Pinça parada | Pan durante | Pan parado |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Maratona | 1 | 18,075% | 23,601% | 0% | 0% | 12,337% | 0% | 0% | 0% |
| Maratona | 2 | 18,060% | 22,231% | 0,188% | 0% | 12,379% | 0,189% | 27,695% | 0% |
| Longa | 1 | 23,094% | 23,466% | 0% | 0% | 23,299% | 0% | 0% | 0% |
| Longa | 2 | 22,977% | 23,640% | 0% | 0% | 23,411% | 0% | 0,087% | 0% |

Contra a v2.7 original (`0741412`), **14 de 16 capturas paradas ficaram idênticas**. Nas duas restantes, a pilha já usava os ladrilhos nativos. O máximo foi de 1/2/1/0 em R/G/B/A. O percentual usa todos os pixels da tela, contando qualquer diferença de canal.

O resultado ainda pede uma rodada antes de virar proposta. O próximo passo é tirar a rasterização nativa do caminho síncrono de retorno e fixar o comportamento da textura entre superfícies novas e reutilizadas. A revisão também precisa validar o custo do pan e reduzir a retenção de bitmaps na aproximação.

Dados em [tempos](tempos-spike2.jsonl.gz), [capturas e poses](pixels-spike2.jsonl.gz), [diferenças e hashes RGBA](diferencas-spike2.jsonl.gz), [diagnóstico](diagnostico-spike2.jsonl.gz) e [abertura pela interface](abertura-spike2.jsonl.gz).

```sh
export PLAYWRIGHT_MODULE=/caminho/para/node_modules/playwright
bancada/spike-zoom/carga.sh --base afea99d --repeticoes 1 --memoria --lados base > controle-spike2.jsonl
bancada/spike-zoom/carga.sh --base afea99d --repeticoes 1 --memoria --lados spike > candidato-spike2.jsonl
cat controle-spike2.jsonl candidato-spike2.jsonl > tempos-spike2.jsonl
python3 bancada/spike-zoom/resumir.py tempos-spike2.jsonl
mkdir -p capturas-spike2
bancada/spike-zoom/carga.sh --base 0741412 --repeticoes 1 --imagens capturas-spike2 > pixels-spike2.jsonl
python3 bancada/spike-zoom/resumir.py pixels-spike2.jsonl capturas-spike2
```

Para localizar a diferença dentro do ladrilho, use `--pistas cima4 --dpr 2 --roteiros zoom --repeticoes 1 --imagens capturas-spike2 --diagnostico --rastro` com a base padrão `40fba21`. Para reproduzir só a prova da superfície reutilizada, use `--pistas cima4 --dpr 2 --repeticoes 1 --lados spike --sonda`. As opções `--perfil` e `--abertura` medem, respectivamente, as partes do renderer e a transição do Testar para 3D.

## Spike 1 · registro histórico

Spike local de 04/12/2026 sobre `otimizado-2.7` (`40fba21`). A v2.5 já guardava ladrilhos de longe no carregamento do modo M (`MAXIMO_GUARDADO`), mecanismo mantido na v2.7. O spike reaproveita o pintor da plataforma num Worker e guarda três imagens da pista inteira. A maior tem até 4.096 px por eixo e aproximadamente 6 MP. As outras têm metade e um quarto da resolução em cada eixo.

Durante o movimento da câmera, o Testar usa os ladrilhos nítidos se já cobrem a tela. Se faltar algum, copia da pirâmide a região visível, na escala disponível mais próxima que cubra a resolução da tela, ou na maior escala. Após 120 ms sem movimento, o gerador original volta a preencher o cache. A troca para os ladrilhos acontece assim que todos os visíveis estão prontos. Cenário, sombra externa, bolinhas e elementos animados continuam sendo compostos a cada quadro. Até a montagem acabar, ou se o Worker falhar, vale o desenho original.

## Medição

Roteiros da F25 no surge, com 1.000 bolinhas, passo fixo de física e sem queda de blocos. Duas rodadas por combinação, alternando base e spike. Chromium com ANGLE/Vulkan na RTX 4090 Laptop, CPUs 16–17, escopo de 4 GiB e Node na CPU 18. A pirâmide foi montada antes dos gestos. Pico e p95 medem o tempo síncrono do desenho no meio de cada trecho do gesto, como na bancada de câmera. O tempo de entrega dos eventos pelo Playwright entra no intervalo de RAF e fica no JSONL.

| Pista | DPR | Gesto | Base pico / p95 (ms) | Spike pico / p95 (ms) | Pico depois do gesto base → spike (ms) |
| --- | --- | --- | --- | --- | --- |
| Maratona | 1 | Pan | 15,7 / 14,1 | 15,1 / 13,3 | 17,2 → 15,2 |
| Maratona | 1 | Zoom | 158,2 / 54,5 | 25,5 / 17,0 | 19,4 → 14,9 |
| Maratona | 1 | Pinça | 116,3 / 98,1 | 13,0 / 10,0 | 13,4 → 15,7 |
| Maratona | 2 | Pan | 62,8 / 52,5 | 45,9 / 36,1 | 45,3 → 48,8 |
| Maratona | 2 | Zoom | 240,8 / 153,4 | 39,0 / 36,1 | 29,4 → 19,8 |
| Maratona | 2 | Pinça | 141,1 / 75,8 | 20,0 / 19,1 | 23,7 → 24,5 |
| Longa | 1 | Pan | 20,2 / 15,8 | 16,5 / 14,0 | 13,4 → 28,5 |
| Longa | 1 | Zoom | 137,4 / 83,7 | 60,9 / 41,5 | 14,1 → 11,3 |
| Longa | 1 | Pinça | 140,5 / 108,0 | 8,9 / 8,7 | 11,3 → 9,2 |
| Longa | 2 | Pan | 64,6 / 55,7 | 36,0 / 34,8 | 47,7 → 60,5 |
| Longa | 2 | Zoom | 395,8 / 212,0 | 132,6 / 107,7 | 14,3 → 18,0 |
| Longa | 2 | Pinça | 87,5 / 68,4 | 18,4 / 18,2 | 21,1 → 14,0 |

O custo de voltar à imagem nítida aparece também na pausa curta ao terminar de abrir o zoom da Longa em DPR 2. O pico nessa pausa foi de 95,9 → 118,1 ms, antes dos 32 quadros finais da tabela.

| Pista | Níveis em pixels | Bitmaps RGBA | Montagem até receber os bitmaps |
| --- | --- | --- | --- |
| Maratona | 295 × 409, 590 × 817, 1.179 × 1.633 | 10,1 MB (9,64 MiB) | 1,71–1,74 s |
| Longa | 470 × 421, 939 × 842, 1.877 × 1.684 | 16,6 MB (15,83 MiB) | 1,41–1,54 s |

Nas amostras por processo, `nvidia-smi pmon` mostrou 16 MiB de VRAM no processo GPU do Chromium antes da montagem, após a montagem e durante o zoom próximo, tanto na base quanto no spike. A leitura não detectou aumento nessas amostras. A conta dos bitmaps é o volume RGBA retido e o pico das superfícies de trabalho do Worker fica pendente.

O spike reduz os travamentos do fundo ao movimentar a câmera. Na Longa em DPR 2, a curva de custo da aproximação seguiu parecida com a base, mesmo com a pirâmide em uso. A reconstrução do atlas de bolinhas a cada mudança de tamanho é a primeira hipótese para esse custo. Vale perfilar o atlas, antecipar os ladrilhos exatos que vão entrar na tela e colocar a rasterização dos faltantes fora do quadro que os exibe. O formato esticado atual suaviza o gesto ao custo de perder o detalhe de perto.

## Diferença de imagem

A captura roda à parte, com o relógio lógico da F25. Cada par tem a mesma pose e o mesmo passo. A porcentagem usa o quadro todo em resolução nativa e conta qualquer diferença RGBA. As capturas com a câmera parada foram feitas 32 quadros após terminar o roteiro e 40 quadros após voltar à pose próxima.

| Pista | DPR | Aproximação no meio | Aproximação perto | Parada aberta | Parada perto |
| --- | --- | --- | --- | --- | --- |
| Maratona | 1 | 11,827% · 130/128/125/0 | [5,267% · 143/143/137/0](comparacoes/cima4-1-durante-perto.png) | [0% · 0/0/0/0](comparacoes/cima4-1-parado-aberto.png) | [0% · 0/0/0/0](comparacoes/cima4-1-parado-perto.png) |
| Maratona | 2 | 11,975% · 162/161/155/0 | [5,236% · 143/143/137/0](comparacoes/cima4-2-durante-perto.png) | [0,204% · 1/2/1/0](comparacoes/cima4-2-parado-aberto.png) | [0,111% · 2/2/2/0](comparacoes/cima4-2-parado-perto.png) |
| Longa | 1 | 18,088% · 101/97/93/0 | [13,206% · 125/124/118/0](comparacoes/longa-1-durante-perto.png) | [0% · 0/0/0/0](comparacoes/longa-1-parado-aberto.png) | [0% · 0/0/0/0](comparacoes/longa-1-parado-perto.png) |
| Longa | 2 | 18,228% · 111/109/105/0 | [13,018% · 126/124/118/0](comparacoes/longa-2-durante-perto.png) | [0% · 0/0/0/0](comparacoes/longa-2-parado-aberto.png) | [0% · 0/0/0/0](comparacoes/longa-2-parado-perto.png) |

Cada célula mostra a proporção de pixels diferentes e as diferenças máximas em R/G/B/A (0–255). O Testar já havia retornado aos ladrilhos nítidos nas oito capturas com a câmera parada. Seis ficaram idênticas. Na Maratona em DPR 2 ficou um resíduo de até 2 níveis por canal. O controle da base contra ela mesma em DPR 2 deu 0% nas quatro capturas. A causa da diferença residual do spike continua em aberto.

Dados brutos em [medidas.jsonl.gz](medidas.jsonl.gz), [pixels.jsonl.gz](pixels.jsonl.gz) e [controle A/A](controle.jsonl.gz). A checagem da interface abriu o código da Longa no editor, acionou Testar → 3D, aplicou a roda, observou o retorno aos ladrilhos e conferiu a liberação da pirâmide ao alternar para 2D e sair com Esc.

## Reproduzir

```sh
export PLAYWRIGHT_MODULE=/caminho/para/node_modules/playwright
bancada/spike-zoom/carga.sh > medidas.jsonl
python3 bancada/spike-zoom/resumir.py medidas.jsonl
mkdir -p capturas
bancada/spike-zoom/carga.sh --roteiros zoom --repeticoes 1 --imagens capturas --memoria > pixels.jsonl
python3 bancada/spike-zoom/resumir.py pixels.jsonl capturas comparacoes
```

Para o controle, use `--controle --pistas cima4 --dpr 2` no comando de captura. Os dois lados carregam o mesmo commit da base.
