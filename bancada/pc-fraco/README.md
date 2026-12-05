# F34 · O 3D perde cadência primeiro e a queda agrava o problema

Em 05/12/2026, no surge. A comparação usa a v2.7 `0741412` e a `otimizado-2.7` `96ccda2` no mesmo hardware.

**O 3D é o primeiro limite em corrida.** Na v2.7, com CPU 4× em software e 200 bolinhas na Maratona, o simples manteve 95% do tempo real. Ligar o 3D na mesma pista derrubou a cadência para 10,9 FPS e o ritmo para 56%. Com 1.000 bolinhas, a física já limita o simples nos perfis 4× e 6× em software, com 78% e 38% do tempo real.

**O primeiro corte concentra o pior atraso.** Na Maratona em 3D e software com CPU 6×, a cadência mediana com queda foi 0,5 → 3,7 FPS e a corrida avançou 0,8% → 6,9% do tempo real. Com as mesmas bolinhas espalhadas e sem corte, a cadência foi 6,7 → 8,2 FPS. Isso separa o efeito do corte da distribuição inicial das bolinhas.

**Antes da corrida, o preparo já pesa.** Abrir a Maratona com 1.000 bolinhas no 6× em software levou 19,96 → 1,92 s. No mesmo perfil, arrastar uma peça no editor passou de 9,1 → 24,5 FPS e confirmar o código de 1.284 → 94 ms.

**Próximo alvo.** Reduzir o trabalho que o Canvas em software faz ao recortar e copiar os ladrilhos de cada bloco que treme. Começaria por limitar a cópia à interseção real do ladrilho com a região visível, com margem para o filtro, mantendo transformação, ordem de composição e fade. O teste de aceitação é RGBA idêntico com a câmera parada e durante zoom e arrasto fracionários, incluindo o primeiro corte e o fade completo.

## Como rodou

| Perfil | CPUs lógicas do Chromium | CPU do renderizador | Canvas 2D e rasterização | O que aproxima |
| --- | --- | --- | --- | --- |
| A | 4–11 | CDP 4× | NVIDIA RTX 4090 Laptop, ANGLE/Vulkan | CPU mais lenta com vídeo dedicado |
| B | 4–11 | CDP 4× | Canvas 2D e rasterização em CPU | CPU mais lenta sem aceleração gráfica |
| C | 4–11 | CDP 6× | Canvas 2D e rasterização em CPU | CPU ainda mais lenta sem aceleração gráfica |
| D | 30–31 | Dois núcleos E de até 4,0 GHz, CDP 1× | Canvas 2D e rasterização em CPU | Pouco paralelismo para física, rasterização e compositor |

Chromium 159.0.8154.6 com janela X11, Xvfb `2800×1800×24`, viewport `1280×720`, DPR 1. `SystemInfo.getInfo` confirmou `enabled` para Canvas 2D e rasterização em A. Em B–D, as duas funções voltaram como `disabled_software` com `--disable-gpu --disable-accelerated-2d-canvas --disable-gpu-rasterization`. O texto do renderer nesses perfis identifica o SwiftShader. O limite do escopo systemd foi 4 GiB para Chromium e filhos. Node 26.13.1 na CPU 2. O host é um Intel Core i9-13980HX.

`Emulation.setCPUThrottlingRate` aplica o fator ao renderizador da página. O perfil D divide duas CPUs reais entre as threads e os processos do navegador. Em B–D, o software compete pela CPU e representa o caso sem aceleração, com resultados dependentes do navegador e do hardware. A medição usa a rede local e o mesmo cache frio de contexto para cada tomada. A abertura inclui carregar o módulo Rapier local. A latência de internet fica fora do ensaio. Os snapshots vieram de `git archive`, e o servidor local injeta os ganchos de medição na resposta HTTP.

- **Testar sem queda.** Semente `123456789`, câmera mostrando a pista toda, física fixa a 1/60 s e limite padrão de até quatro passos e cerca de 25 ms por quadro. Preparo fora da janela de cadência, com o CDP ligado no momento da largada. Medição separada da abertura com o perfil aplicado durante todo o trecho cronometrado.
- **Abertura.** Cima1 é a pista oficial que passa pelo botão `Testar` do editor. A Maratona tem 276 peças e o editor a rejeitou com “Peça fora do campo (32.000 × 32.000)” ao abrir a definição. A Maratona inteira entrou pelo `aoTestar` do próprio site, com os blocos oficiais intactos. Seu tempo cobre o início do Testar até `Largar`, sem a validação anterior do editor.
- **Queda.** No Testar público o usuário corre sem agendador de queda. A bancada espalhou as bolinhas como no ensaio de queda existente e usou o mesmo corte nos dois lados, no passo 1 e depois a cada 10 passos. A base em modo simples recorta a pista quando sai um bloco. As candidatas que tratam a queda no modo simples usam o próprio caminho. O controle mantém as mesmas posições e a mesma câmera, com os blocos inteiros. O ensaio representa uma carga da bancada sobre as APIs públicas, com sequência de cortes controlada.
- **Editor.** Pista válida com 200 peças. O ensaio arrasta uma peça com Shift e alterna a direção da roda durante o zoom. Mede os quadros de desenho do gesto e o clique que confirma gerar o código. Os hashes do código acompanham as amostras.
- **Leitura.** Cada célula principal é a mediana de três pares em ordem AB, BA, AB. O intervalo nominal de cada ensaio de cadência é 1,5 s. Frames lentos podem alongá-lo, o tempo observado entra no cálculo. FPS conta callbacks do Testar que desenharam quadro. Ritmo é quantos segundos avançaram na simulação por segundo real. `100%` é tempo real, mesmo com quadros pulados. O p95 de desenho mede o trecho síncrono que emite o Canvas e inclui espera síncrona do backend. A interpretação de cadência usa também o intervalo entre callbacks. Em amostras com poucos quadros, o p95 se aproxima de um pico.

## Matriz principal

`v2.7 → otimizado-2.7`. Cada tabela tem a mesma escala por linha.

### Testar sem queda

**FPS**

| Pista | Bolinhas | Modo | A | B | C | D |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Cima1 | 200 | Simples | 59,3 → 59,3 | 56,9 → 57,2 | 40,2 → 36,9 | 57,9 → 59,1 |
| Cima1 | 200 | 3D | 55,3 → 57,2 | 32,9 → 33,6 | 17,2 → 23,0 | 57,6 → 56,0 |
| Cima1 | 1000 | Simples | 57,0 → 56,6 | 27,8 → 30,8 | 17,2 → 17,4 | 56,2 → 56,4 |
| Cima1 | 1000 | 3D | 20,0 → 23,9 | 13,1 → 13,0 | 9,3 → 9,4 | 39,5 → 36,2 |
| Maratona | 200 | Simples | 57,7 → 57,3 | 36,2 → 35,8 | 18,8 → 19,0 | 58,0 → 58,6 |
| Maratona | 200 | 3D | 23,7 → 38,0 | 10,9 → 16,0 | 3,8 → 6,2 | 34,5 → 48,8 |
| Maratona | 1000 | Simples | 35,0 → 43,8 | 17,8 → 21,3 | 12,0 → 13,6 | 54,3 → 56,2 |
| Maratona | 1000 | 3D | 12,1 → 12,3 | 6,0 → 8,1 | 2,0 → 4,2 | 22,3 → 28,6 |

**Velocidade da simulação (%)**

| Pista | Bolinhas | Modo | A | B | C | D |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Cima1 | 200 | Simples | 95,5 → 96,6 | 97,3 → 96,8 | 96,3 → 95,4 | 97,4 → 98,6 |
| Cima1 | 200 | 3D | 93,3 → 95,3 | 89,6 → 91,5 | 79,8 → 82,3 | 102,7 → 101,1 |
| Cima1 | 1000 | Simples | 93,2 → 93,3 | 91,6 → 93,9 | 64,6 → 66,1 | 98,1 → 97,3 |
| Cima1 | 1000 | 3D | 77,7 → 85,0 | 64,3 → 66,0 | 33,9 → 38,7 | 93,2 → 93,3 |
| Maratona | 200 | Simples | 98,4 → 98,3 | 95,4 → 96,5 | 84,9 → 88,7 | 97,8 → 97,7 |
| Maratona | 200 | 3D | 88,8 → 71,0 | 55,7 → 61,8 | 21,0 → 35,2 | 80,5 → 87,9 |
| Maratona | 1000 | Simples | 84,2 → 91,3 | 78,1 → 82,7 | 37,9 → 47,8 | 96,3 → 97,8 |
| Maratona | 1000 | 3D | 53,9 → 45,1 | 27,0 → 40,5 | 5,4 → 18,2 | 80,0 → 82,1 |


### Testar com queda simulada

**FPS**

| Pista | Bolinhas | Modo | A | B | C | D |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Cima1 | 200 | Simples | 56,6 → 57,3 | 55,7 → 55,1 | 48,5 → 47,1 | 58,6 → 58,6 |
| Cima1 | 200 | 3D | 47,0 → 50,0 | 2,2 → 4,3 | 1,2 → 3,5 | 9,7 → 25,8 |
| Cima1 | 1000 | Simples | 52,5 → 55,2 | 42,4 → 47,2 | 19,4 → 25,7 | 55,9 → 55,8 |
| Cima1 | 1000 | 3D | 15,7 → 18,3 | 2,5 → 4,4 | 1,3 → 3,9 | 5,5 → 14,0 |
| Maratona | 200 | Simples | 22,4 → 35,4 | 8,1 → 7,9 | 5,8 → 5,7 | 17,0 → 17,5 |
| Maratona | 200 | 3D | 10,0 → 17,9 | 0,9 → 5,3 | 0,5 → 3,6 | 2,4 → 14,2 |
| Maratona | 1000 | Simples | 20,1 → 22,0 | 7,5 → 7,9 | 6,2 → 6,8 | 13,6 → 16,2 |
| Maratona | 1000 | 3D | 7,8 → 10,3 | 0,8 → 4,1 | 0,5 → 3,7 | 2,7 → 10,3 |

**Velocidade da simulação (%)**

| Pista | Bolinhas | Modo | A | B | C | D |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Cima1 | 200 | Simples | 96,6 → 98,7 | 97,3 → 96,4 | 95,0 → 93,9 | 98,8 → 98,6 |
| Cima1 | 200 | 3D | 81,7 → 86,7 | 11,6 → 25,9 | 3,6 → 20,6 | 39,0 → 71,6 |
| Cima1 | 1000 | Simples | 93,1 → 93,1 | 92,7 → 92,1 | 63,6 → 83,6 | 96,3 → 94,0 |
| Cima1 | 1000 | 3D | 66,9 → 78,8 | 11,8 → 24,0 | 2,2 → 14,0 | 29,1 → 62,1 |
| Maratona | 200 | Simples | 59,7 → 84,1 | 31,8 → 31,5 | 16,1 → 14,3 | 87,7 → 86,4 |
| Maratona | 200 | 3D | 33,6 → 55,3 | 2,2 → 21,0 | 0,9 → 10,4 | 11,9 → 65,6 |
| Maratona | 1000 | Simples | 45,4 → 56,0 | 17,2 → 23,2 | 10,4 → 11,3 | 70,2 → 79,5 |
| Maratona | 1000 | 3D | 17,7 → 27,3 | 1,4 → 10,8 | 0,8 → 6,9 | 13,7 → 58,7 |


### Controle da queda, com a mesma distribuição inicial

**FPS**

| Pista | Bolinhas | Modo | A | B | C | D |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Maratona | 1000 | Simples | 25,0 → 24,7 | 15,0 → 14,5 | 12,2 → 12,2 | 50,0 → 51,5 |
| Maratona | 1000 | 3D | 12,3 → 14,8 | 9,7 → 10,2 | 6,7 → 8,2 | 18,6 → 25,1 |

**Velocidade da simulação (%)**

| Pista | Bolinhas | Modo | A | B | C | D |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Maratona | 1000 | Simples | 63,0 → 66,5 | 48,0 → 45,2 | 20,4 → 25,6 | 89,9 → 92,5 |
| Maratona | 1000 | 3D | 36,0 → 45,2 | 29,7 → 32,1 | 11,1 → 13,8 | 85,0 → 89,0 |

### Editor e abertura do Testar

| Métrica | A | B | C | D |
| --- | ---: | ---: | ---: | ---: |
| Arrastar uma peça no editor (FPS) | 18,8 → 47,8 | 14,5 → 34,0 | 9,1 → 24,5 | 35,6 → 49,1 |
| Zoom no editor (FPS) | 55,3 → 59,3 | 32,9 → 35,3 | 22,0 → 24,5 | 50,5 → 55,3 |
| Confirmar geração de código (ms) | 1108,7 → 53,8 | 873,1 → 67,1 | 1283,8 → 93,6 | 393,1 → 22,2 |
| Largar na Cima1 com 200 bolinhas (s) | 0,32 → 0,13 | 0,35 → 0,22 | 0,51 → 0,32 | 0,16 → 0,09 |
| Largar na Cima1 com 1.000 bolinhas (s) | 0,27 → 0,15 | 0,41 → 0,25 | 0,66 → 0,34 | 0,19 → 0,11 |
| Largar na Maratona com 200 bolinhas (s) | 12,67 → 0,83 | 12,91 → 1,22 | 19,93 → 1,65 | 6,07 → 0,56 |
| Largar na Maratona com 1.000 bolinhas (s) | 12,91 → 0,82 | 13,25 → 1,10 | 19,96 → 1,92 | 6,08 → 0,51 |
| Largar na pista do editor com 200 peças (s) | 0,52 → 0,18 | 0,65 → 0,26 | 0,98 → 0,31 | 0,26 → 0,11 |

Na Maratona 3D sem queda do perfil A, a cadência ficou perto de 12 FPS. O ritmo caiu de 54% para 45%, e caiu nos três pares da tomada curta. Nos três perfis em software, tanto a cadência quanto o ritmo medianos subiram nesse caso.

## Onde o 3D gasta tempo

Dois pares extras por perfil, janela nominal de 2,5 s, Maratona inteira com 1.000 bolinhas. A tabela mostra a mediana do p95 por trecho em ms na v2.7 → otimizada. O tempo é associado à chamada do Canvas que bloqueou o renderizador. Uma cópia pode materializar trabalho de desenho enfileirado antes dela.

| Perfil | Piso e queda | Cópia da sombra da plataforma | Topos dos postes |
| --- | ---: | ---: | ---: |
| A | 93,8 → 26,3 | 0,3 → 0,4 | 42,6 → 4,9 |
| B | 1.612,5 → 290,5 | 785,2 → 49,6 | 29,8 → 6,5 |
| C | 2.704,2 → 412,6 | 1.357,6 → 43,4 | 46,6 → 5,6 |
| D | 709,2 → 136,0 | 368,3 → 34,9 | 15,3 → 2,3 |

Uma segunda tomada de dois pares separou os ladrilhos da passagem que desenha tremor e fade. Na **otimizada**, o p95 do tremor e fade foi 236 ms em B e 305 ms em C. A passagem inicial de ladrilhos ficou em 152 e 295 ms. O código volta a chamar o desenhador de ladrilhos dentro do recorte de cada bloco que treme. É o próximo trecho a isolar, começando pelo volume de pixels que o Canvas em software realmente copia. [Desenho da queda e provas existentes](../queda/README.md).

Cada p95 foi calculado sobre a sua série. As versões podem alcançar quantidades diferentes de cortes na mesma janela real.

## PRs e rascunhos isolados

Os testes isolados usam a v2.7 do Felps como controle de cada par. A linha de cada alteração mira o fluxo que exerce sua otimização. As variantes que trabalham forte na Maratona usam 1.000 bolinhas. Os dois PRs com prova na v2.5 que mexem somente em `fisica.js` ou `desenho.js` foram sobrepostos à v2.7, que tinha esses mesmos arquivos antes do patch. A Cima1, a Maratona e a pista do editor têm zero portais. O caminho alterado por `pr/portais` ficou inativo nessas pistas.

Quando mais de uma alteração entra no mesmo cenário, a tomada de controle é compartilhada dentro da rodada. A v2.7 roda antes, depois e antes das candidatas, e a ordem das candidatas gira entre rodadas. O número entre parênteses conta quantos pares melhoraram na direção da métrica. Por exemplo, `(3/3)` quer dizer três pares melhores. Uma diferença pequena pode ser variação. `worker-testar` usa `?worker=1`, com ativação conferida em cada amostra. O ganho isolado do Worker no perfil D compara os dois lados sob a mesma afinidade, com CDP 1×. A taxa efetiva da thread do Worker em A–C ficou sem medição independente.

Em `editor-setas`, a opção Sentido da Pista ficou ligada nos dois lados. `funis-js` começou no passo 120 com 30 bolinhas no cano. `canhoes-fora` usou câmera perto de um canhão, zoom 0,5. `preparar-pista` mediu Recomeçar no mesmo objeto de pista, com Rapier já carregado.

A primeira bateria dos isolados em software foi interrompida quando outra carga ocupou os núcleos da bancada. Repetimos essa bateria depois de confirmar a folga nas CPUs pelo `/proc/stat`. A tabela usa essa repetição. Quando o primeiro quadro ocupou quase toda a janela, a repetição aguardou o segundo quadro e mediu o tempo real transcorrido. No ensaio de `testar-ciclo`, os megapixels são a soma de largura × altura do canvas principal e das sombras imediatamente depois de voltar ao editor.

| Variante | Métrica | A | B | C | D |
| --- | ---: | ---: | ---: | ---: | ---: |
| `editor-setas` | arrasto com Setas (FPS) | 17,6 → 24,3 (3/3) | 12,7 → 15,4 (3/3) | 9,0 → 9,3 (3/3) | 23,7 → 31,1 (3/3) |
| `testar-ciclo` | canvas e sombras retidos ao voltar (MP) | 18,932 → 0,000 (3/3) | 18,932 → 0,000 (3/3) | 18,932 → 0,000 (3/3) | 18,932 → 0,000 (3/3) |
| `funis-js` | p95 da física no funil (ms/quadro) | 56,1 → 44,1 (3/3) | 48,3 → 48,1 (1/3) | 52,8 → 39,8 (3/3) | 35,7 → 34,4 (2/3) |
| `canhoes-fora` | p95 do desenho 3D perto de um canhão (ms) | 12,5 → 8,4 (3/3) | 79,7 → 80,9 (1/3) | 115,3 → 115,7 (1/3) | 60,8 → 48,4 (3/3) |
| `caminhos-simples-queda` | p95 do desenho simples com queda (ms) | 39,0 → 9,7 (3/3) | 126,9 → 134,3 (1/3) | 293,2 → 226,4 (2/3) | 71,4 → 73,2 (0/3) |
| `fases-dos-turbos` | p95 do desenho 3D com queda (ms) | 313,1 → 162,8 (3/3) | 1923,6 → 1831,9 (2/3) | 4108,4 → 3880,8 (2/3) | 770,6 → 792,3 (1/3) |
| `queda-sombra` | p95 do desenho 3D com queda (ms) | 313,1 → 240,3 (2/3) | 1923,6 → 1095,6 (3/3) | 4108,4 → 2196,9 (3/3) | 770,6 → 619,1 (3/3) |
| `codificar` | gerar código (ms) | 995,7 → 108,7 (3/3) | 1104,0 → 99,2 (3/3) | 2139,9 → 216,7 (3/3) | 527,7 → 46,1 (3/3) |
| `pas-rapidas` | ritmo no Testar simples (%) | 84,2 → 81,6 (1/3) | 77,1 → 83,0 (2/3) | 22,1 → 25,5 (2/3) | 96,9 → 97,2 (1/3) |
| `leituras-rapier` | ritmo no Testar simples (%) | 84,2 → 86,6 (2/3) | 77,1 → 83,2 (2/3) | 22,1 → 29,0 (3/3) | 96,9 → 97,6 (3/3) |
| `grade-fina` | largada a frio (s) | 14,98 → 1,38 (3/3) | 13,97 → 1,57 (3/3) | 28,52 → 3,37 (3/3) | 6,44 → 0,76 (3/3) |
| `preparar-pista` | Recomeçar na mesma pista (s) | 14,72 → 0,08 (3/3) | 12,69 → 0,06 (3/3) | 26,30 → 0,14 (3/3) | 6,14 → 0,04 (3/3) |
| `ima-editor` | arrastar (FPS) | 14,7 → 18,8 (3/3) | 14,2 → 17,1 (3/3) | 6,0 → 6,9 (3/3) | 32,8 → 45,2 (3/3) |
| `montagem-editor` | arrastar (FPS) | 14,7 → 31,4 (3/3) | 14,2 → 23,4 (3/3) | 6,0 → 10,1 (3/3) | 32,8 → 48,5 (3/3) |
| `queda-rampa` | p95 do desenho 3D com queda (ms) | 313,1 → 260,3 (3/3) | 1923,6 → 1588,1 (3/3) | 4108,4 → 3088,4 (3/3) | 770,6 → 641,9 (2/3) |
| `desenho-cache` | p95 do desenho 3D (ms) | 136,4 → 129,0 (2/3) | 391,5 → 481,4 (0/3) | 856,6 → 789,5 (3/3) | 148,9 → 158,5 (1/3) |
| `reuso-editor` | largada a frio na Cima1 (ms) | 354,6 → 328,9 (3/3) | 368,9 → 383,0 (1/3) | 774,2 → 798,0 (2/3) | 166,1 → 165,0 (2/3) |
| `reuso-editor` | arrastar (FPS) | 14,7 → 14,8 (1/3) | 14,2 → 14,5 (2/3) | 6,0 → 6,4 (2/3) | 32,8 → 32,8 (2/3) |
| `queda-ladrilhos` | p95 do desenho 3D com queda (ms) | 313,1 → 647,1 (0/3) | 1923,6 → 2061,0 (1/3) | 4108,4 → 3786,7 (2/3) | 770,6 → 1035,8 (0/3) |
| `diagnostico-testar` | largada a frio na Cima1 (ms) | 354,6 → 344,0 (2/3) | 368,9 → 404,3 (1/3) | 774,2 → 767,4 (2/3) | 166,1 → 172,5 (2/3) |
| `worker-testar` | cadência da Maratona (FPS) · 3d | 11,8 → 18,4 (3/3) | 6,1 → 9,8 (2/3) | 1,5 → 1,6 (2/3) | 19,2 → 21,1 (2/3) |
| `worker-testar` | cadência da Maratona (FPS) · simples | 39,4 → 59,9 (3/3) | 19,0 → 43,9 (3/3) | 9,6 → 17,8 (3/3) | 53,8 → 54,6 (2/3) |
| `queda-piso` | p95 do desenho 3D com queda (ms) | 313,1 → 153,4 (3/3) | 1923,6 → 1847,8 (2/3) | 4108,4 → 3578,2 (3/3) | 770,6 → 692,1 (2/3) |

**Onde os ganhos apareceram.** Em B, `grade-fina` levou a primeira largada da Maratona de 13,97 para 1,57 s. `preparar-pista` levou Recomeçar de 12,69 s para 60 ms. `worker-testar` subiu de 19,0 para 43,9 FPS no simples, `montagem-editor` subiu o arrasto de 14,2 para 23,4 FPS e `codificar` baixou a confirmação de 1.104 para 99 ms. Os cinco ganhos apareceram nos três pares. Em D, o Worker teve efeito menor no simples (53,8 → 54,6 FPS) e no 3D (19,2 → 21,1 FPS), com ganho em dois pares de cada modo.

**Queda e rascunhos.** Em C, `queda-sombra` reduziu o p95 do desenho 3D na queda de 4,11 para 2,20 s nos três pares. `queda-rampa` foi de 4,11 para 3,09 s. Entre os rascunhos, `funis-js` baixou de 52,8 para 39,8 ms o p95 da física por quadro no caso focado no funil. `caminhos-simples-queda` ganhou nos três pares em A e variou em software. `queda-ladrilhos` piorou nos três pares em A, de 313 para 647 ms no p95.

## Reprodução

```sh
export F34_TEMP=/tmp/gude-f34-repeticao
mkdir -p "$F34_TEMP"
taskset -c 2 node bancada/pc-fraco/preparar.mjs
F34_MS=1500 bancada/pc-fraco/executar.sh a,b,c,d principal.json > "$F34_TEMP/principal.jsonl"
F34_CONTROLE_COMUM=1 F34_MS=1500 bancada/pc-fraco/executar.sh a,b,c,d candidatas.json > "$F34_TEMP/isolados.jsonl"
```

Para medir o perfil por trecho, use `F34_ETAPAS=1 F34_MS=2500 F34_PARES=2` e reduza `casos` em uma cópia de `principal.json` para `controle/cima4/1000/3d` e `queda/cima4/1000/3d`.

`F34_CHROMIUM` e `PLAYWRIGHT_CORE` selecionam executáveis locais. `preparar.mjs` extrai os commits, monta a matriz e grava o manifesto com os SHAs. `executar.sh` registra a carga com o lock do surge e remove seu registro ao sair. `chromium.sh` aplica a afinidade e o limite do escopo. [Amostras e metadados](amostras.jsonl.gz) · [Manifesto dos PRs](candidatas.json) · [Cálculo das tabelas](resumir.py).
