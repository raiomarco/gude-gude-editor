# Cinco pistas de estresse do GUDE GUDE

Cole um dos códigos `.txt` em **Abra um Código** no editor do fork. O JSON correspondente é a definição, gerada por `node bancada/gerar-estresse.mjs`. A semente é `123456789`.

| Pista | Blocos além de 1 Começo e 1 Final | Caminho (px) | Caixa L × A (px) |
|---|---|---:|---:|
| [Tudo caro](tudo-caro.txt) | 27 roletas, 26 funis 3D, 18 de cada (salão, canhão, bifurcação, divisão, junção, caixa, bumper, turbo), 1 curva | 423.249 | 204.799 × 11.518 |
| [Longa](longa.txt) | 194 zigue-zagues, 4 curvas | 3.427.019 | 385.838 × 381.248 |
| [Diagonal](diagonal.txt) | 198 retas | 565.964 | 401.008 × 401.008 |
| [Roletas](roletas.txt) | 198 roletas | 366.414 | 366.614 × 1.400 |
| [Funis](funis.txt) | 198 funis 3D | 408.614 | 371.728 × 2.883 |

Cada pista passa em `montarPista` sem erros ou avisos, com `podeTestar` verdadeiro, e recupera as mesmas coordenadas, giros, parâmetros e ordem pelo código do editor. O comprimento soma os segmentos de `pista.caminho`. Na Tudo caro, o caminho passa por todos os 164 blocos encaixáveis e o gerador verifica que as 36 caixas e bumpers ficam sobre os salões conectados. As duas portas de cada divisão encaixam na junção. O caminho do motor segue a saída 1 da divisão e retoma a partir da entrada 1 da junção, pois a inversão da peça troca a ordem dos ramos.

## Escolhas de geometria

- **Tudo caro.** Uma curva de 180° dobra o percurso para caber no campo. Salões têm 1.400 px de largura, 3.000 px na parte larga, oito pedras, pinos de raio 24 px espaçados a cada 70 px e desvio de 300 px alternado entre os lados. Divisão e junção usam abertura de 800 px. O motor mantém esses ramos paralelos e ignora os parâmetros antigos de raio, ângulo e afastamento.
- **Longa.** Cinco faixas diagonais aproveitam a projeção mais longa dentro do campo. O zigue-zague de raio 1.200 px e ângulo 70° produz cerca de 17,6 mil px com seis curvas de ida e volta. Dois zigue-zagues usam cinco trocas para afastar as faixas vizinhas. As quatro curvas de retorno precisam de 180° para alinhar a faixa seguinte. É a maior construção obtida, sem prova de ótimo global.
- **Diagonal.** As origens dos blocos precisam ficar entre −200.000 e 200.000 px por eixo. A 45°, 198 retas de 3.000 px passam desse limite. As retas de 2.850/2.840 px deixam as pontas próximas dos dois cantos. O contorno inclui o piso da largada e o fundo depois da chegada e pode ultrapassar a caixa das origens.
- **Roletas.** Oito pás a 400°/s, tambor de raio 700 px e folga mínima (0,5 diâmetro) para maximizar o comprimento das pás. A saída fica reta para manter as 198 roletas encaixadas no campo.
- **Funis.** São três pinos em cada bacia, o máximo, e raio fixo de 600 px. Alternar a mira entre ±100% cancela o desvio lateral acumulado. Os dois primeiros funis viram a boca em +45° e −45°. Os demais seguem com saída reta para manter as 198 bacias encaixadas sem cruzamentos.

O corredor de 160 px é fixo no motor para salão, bifurcação, divisão, junção, canhão, roleta e funil 3D. Longa e Diagonal usam 600 px onde a largura é livre.

## Resultados no surge em 02/12/2026

No Chromium headless 157.0.8103.38, os cinco códigos foram colados em **Abra um Código**. **Testar** e **Largar** avançaram o cronômetro até 00:03 com 200 bolinhas. Entre clicar em **Testar** e observar 00:03, o tempo de parede variou de 29,3 a 219,1 s. O servidor rodou em loopback e foi encerrado ao fim.

No Node v26.13.1, cada linha é um processo na CPU 1 do i9-13980HX, com 94,4% de ociosidade na CPU irmã 0 durante o lote. Foram 3.600 passos após a largada. A criação mede `criarSimulacao` e o RSS indica memória residente do processo. Média e p99 medem só `passo`. A referência de determinismo foi gravada em CPUs de eficiência (24, 25, 26 e 31). Ambos os lotes usaram os arquivos extraídos do commit original `c0bf620` e as dez assinaturas coincidiram. [Medições brutas](../baseline-estresse-surge-2026-12-02.jsonl).

| Pista | Bolinhas | Criação (ms) | Média (ms/passo) | p99 (ms/passo) | RSS pico (MiB) | Chegadas | Quedas | Vivas | Editor/Testar |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Tudo caro | 200 | 10.912,5 | 4,661 | 24,295 | 329,9 | 0 | 20 | 180 | Sim (200 bolinhas) |
| Tudo caro | 1000 | 10.491,7 | 17,609 | 58,176 | 333,2 | 0 | 88 | 912 | — |
| Longa | 200 | 147.486,5 | 3,009 | 8,274 | 3.285,0 | 0 | 2 | 198 | Sim (200 bolinhas) |
| Longa | 1000 | 164.911,8 | 9,313 | 15,305 | 3.065,7 | 0 | 18 | 982 | — |
| Diagonal | 200 | 27.591,6 | 1,438 | 5,600 | 3.450,9 | 0 | 0 | 200 | Sim (200 bolinhas) |
| Diagonal | 1000 | 29.924,9 | 7,567 | 14,827 | 3.137,5 | 0 | 0 | 1000 | — |
| Roletas | 200 | 9.360,3 | 3,129 | 16,320 | 256,5 | 0 | 200 | 0 | Sim (200 bolinhas) |
| Roletas | 1000 | 8.001,1 | 23,045 | 69,305 | 259,1 | 0 | 1000 | 0 | — |
| Funis | 200 | 9.939,7 | 5,489 | 34,711 | 307,5 | 0 | 0 | 200 | Sim (200 bolinhas) |
| Funis | 1000 | 10.709,1 | 22,197 | 71,546 | 329,4 | 0 | 0 | 1000 | — |

Os dez casos completaram os passos com posições e rotações finitas. O maior deslocamento observado em um passo foi 208,4 px e o pico de RSS chegou a 3,37 GiB. A grade fina do motor original ocupa toda a caixa da pista, com 5 bytes por célula de 15 × 15 px. Longa e Diagonal bloqueiam a interface durante a criação da grade no Chromium.

Foi observado uso de swap durante a criação da Longa. O RSS mede as páginas residentes naquele processo.

Os 60 s exercitam a largada e os trechos que as bolinhas alcançam. Na Tudo caro, a primeira caixa quebrou e um bumper foi tocado nas duas lotações. Nenhum canhão disparou nesse intervalo. Na Roletas, todas as bolinhas caíram e o motor seguiu atualizando os 198 rotores até o fim. A parede da morte e o mapa caindo rodam em cenários próprios. Estes arquivos fornecem a geometria para esses testes.
