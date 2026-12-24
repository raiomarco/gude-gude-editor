# A166 · as mesmas bolinhas em 3D por menos

**Não achei ganho que valha com a imagem idêntica. Os protótipos que mantêm todos os pixels poupam no máximo ~0,1 ms por quadro em CPU 1× e não passam do ruído em 4×; os outros dois mudam a imagem. A recomendação é não mesclar nada e procurar o tempo no passo da física.**

A parte de tempo ficou incompleta: a máquina esteve ocupada por outros agentes. Pela regra do README (seis rodadas) não há decisão formal; o que sustenta a conclusão é a medida pareada, com as 4 repetições previstas em CPU 4× e 3 das 4 em 1×.

## Onde estão os ms (CPU 4×, 1.000 bolinhas, DPR 1)

Rastro de uma tomada de cada braço, ms por quadro (`rastro-V.txt`, `rastro-SBK.txt`, `fisica-no-quadro.txt`):

| Etapa, na thread principal da página | v2.97 | sem as cópias (SBK) |
|---|---:|---:|
| Física | 20,9 | 14,7 |
| Desenho em JavaScript | 7,0 | 4,9 |
| `RasterCHROMIUM` (empacotar os comandos do canvas) | 6,0 | 2,6 |
| `Commit` | 1,3 | 0,8 |
| Quadro inteiro | 36,6 | 24,0 |

- A thread principal está sempre cheia. A da placa usa 2,6 ms por quadro: agrupar cópias para a GPU não ataca o gargalo.
- **A maior parte da diferença não é o navegador, é a física recuperando passos.** Um passo custa ~10 ms em CPU 4×. O quadro atrasado faz mais passos (2,07 contra 1,44), que o atrasam mais. O custo direto das cópias é ~6,3 ms; o laço o transforma em 12,6 ms.
- Isso corrige a leitura da W164 de que o resto era trabalho do navegador depois do desenho. O rastro foi feito com SBK, não com o braço T dela.
- Na janela medida as 1.000 bolinhas estão no chão: nenhuma queda, voo, morte ou chegada (`contagem.mjs`). São 2.200 cópias por quadro: 1.000 sombras, 1.000 do atlas, 200 brilhos. Nenhuma está fora da tela, porque a pista toda aparece.

## Ablação (3 rodadas, medianas em ms)

| Braço | Quadro | (V+V2)/2 − braço, por rodada |
|---|---:|---|
| V / V2 | 40,84 / 38,18 | ruído 13,17 · 0,83 · 7,00 (mediana 7,00) |
| S, sem sombras | 38,15 | 7,43 · 3,64 · −0,31 |
| B, sem brilho | 41,83 | −0,07 · −1,54 · −4,00 |
| K, sem atlas | 34,00 | 3,91 · 3,77 · 5,12 |
| SBK, sem os três | 23,75 | 11,44 · 14,02 · 18,68 |
| T, o "tudo" da W164 | 18,13 | 11,94 · 19,63 · 20,56 |

O brilho não custa nada mensurável. Sombras e atlas, cada um sozinho, ficam abaixo do ruído de 7 ms; só o conjunto passa dele. As partes não somam o todo.

## Imagem (200 quadros por tomada, tela inteira, RGBA)

A v2.97 repetiu a própria imagem em todos os casos, e o pixel plantado foi acusado em todos. Número = quadros diferentes da v2.97.

| Protótipo | Placa: 3D toda | 3D perto (0,8) | 3D perto (1,6) | 2D | Software: 3D toda | 3D perto | 2D |
|---|---:|---:|---:|---:|---:|---:|---:|
| BMP: sombra, atlas e brilho em `ImageBitmap` | 0 | 0 | 0 | 0 | 0 | 0 | — |
| ALFA: `globalAlpha` só quando muda | 0 | 0 | — | — | — | — | — |
| ENXUTO: ALFA + laço sem listas nem consultas repetidas | 0 | 0 | — | — | 0 | 0 | — |
| TUDO: BMP + ENXUTO | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| BMPS: bitmap em memória comum | **200** | **200** | — | — | 0 | 0 | — |
| DUAS: brilhos numa passada antes | — | **200** | — | — | — | **200** | — |

Coordenada fracionária: não prototipei. Arredondar desloca a bolinha, então muda a imagem.

## Tempo: medida pareada (custo por quadro na thread principal, sem a física)

Os braços se alternam quadro a quadro na mesma página. SBK é o controle positivo e foi acusado.

CPU 4×: 4 repetições válidas de 9; CPU alheia 15.3 24.7 13.4 23.6; quadros por braço 26 ou mais
| Braço | JS | Raster | Commit | Total | V − braço, por repetição | |V − V2| | Acima do ruído |
|---|---:|---:|---:|---:|---|---|---:|
| V | 8,93 | 6,49 | 1,72 | 16,82 | — | 0,82 0,10 0,43 0,04 |  |
| V2 | 9,01 | 6,57 | 1,66 | 16,58 | 0,82 0,10 0,43 0,04 |  |  |
| BMP | 8,50 | 6,46 | 1,81 | 16,57 | 0,65 0,71 -0,06 0,55 |  | 2/4 |
| ENXUTO | 9,36 | 6,35 | 1,68 | 16,64 | 1,00 0,61 0,39 -0,07 |  | 2/4 |
| TUDO | 8,82 | 6,51 | 1,71 | 16,94 | 0,38 0,04 0,54 -0,63 |  | 1/4 |
| SBK | 6,71 | 2,94 | 0,93 | 10,35 | 6,73 5,42 6,69 6,23 |  | 4/4 |

CPU 1×: 3 repetições válidas de 8; CPU alheia 20.7 17.4 17.5; quadros por braço 90 ou mais
| Braço | JS | Raster | Commit | Total | V − braço, por repetição | |V − V2| | Acima do ruído |
|---|---:|---:|---:|---:|---|---|---:|
| V | 1,84 | 1,50 | 0,33 | 3,69 | — | 0,05 0,01 0,00 |  |
| V2 | 1,84 | 1,50 | 0,33 | 3,68 | 0,05 0,01 -0,00 |  |  |
| BMP | 1,84 | 1,52 | 0,33 | 3,72 | 0,04 -0,03 -0,03 |  | 0/3 |
| ENXUTO | 1,83 | 1,51 | 0,33 | 3,68 | 0,07 0,01 0,03 |  | 3/3 |
| TUDO | 1,83 | 1,50 | 0,33 | 3,67 | 0,11 0,02 0,07 |  | 3/3 |
| SBK | 1,36 | 0,67 | 0,19 | 2,24 | 1,49 1,45 1,43 |  | 3/3 |

Pelo critério registrado antes (acima do ruído nas quatro repetições), nenhum protótipo passa em 4×: BMP 2/4, ENXUTO 2/4, TUDO 1/4. Em 1×, ENXUTO e TUDO ficam acima do ruído em 3/3, mas a economia é de 0,01 a 0,11 ms num custo de 3,7 ms; as cópias inteiras custam ~1,45 ms. BMP não muda nada em 1×.

## Tempo: lote da regra (CPU 4×, 2 de 6 rodadas, só descrição)

| Célula | Braço | Métrica | V | P | V2 | Ruído | V − P | Pares |
|---|---|---|---:|---:|---:|---:|---:|---:|
| 1000/1/4 | BMP | Intervalo | 41,80 | 42,11 | 42,96 | 1,29 | -0,31 | 0/2 |
| 1000/1/4 | BMP | P95 | 52,50 | 53,09 | 53,23 | 0,73 | -0,59 | 0/2 |
| 1000/1/4 | BMP | JS | 7,26 | 7,21 | 7,38 | 0,13 | 0,05 | 0/2 |
| 1000/1/4 | BMP | Passos/quadro | 2,20 | 2,22 | 2,19 | 0,07 | -0,02 | 0/2 |
| 1000/1/4 | ENXUTO | Intervalo | 41,80 | 42,61 | 42,96 | 1,29 | -0,81 | 1/2 |
| 1000/1/4 | ENXUTO | P95 | 52,50 | 52,86 | 53,23 | 0,73 | -0,37 | 1/2 |
| 1000/1/4 | ENXUTO | JS | 7,26 | 7,60 | 7,38 | 0,13 | -0,34 | 1/2 |
| 1000/1/4 | ENXUTO | Passos/quadro | 2,20 | 2,08 | 2,19 | 0,07 | 0,12 | 1/2 |
| 1000/1/4 | TUDO | Intervalo | 41,80 | 45,15 | 42,96 | 1,29 | -3,35 | 0/2 |
| 1000/1/4 | TUDO | P95 | 52,50 | 56,25 | 53,23 | 0,73 | -3,76 | 0/2 |
| 1000/1/4 | TUDO | JS | 7,26 | 7,79 | 7,38 | 0,13 | -0,53 | 0/2 |
| 1000/1/4 | TUDO | Passos/quadro | 2,20 | 2,14 | 2,19 | 0,07 | 0,06 | 1/2 |

## Recomendação

1. Não mesclar `v297/bolinhas-iguais`. Fica como registro.
2. O custo acompanha o número de cópias, e não achei como juntar cópias sem mudar a ordem ou o arredondamento da mistura.
3. Se a meta é máquina fraca, olhar o passo da física: em CPU 4× ele pesa mais que toda a pintura e multiplica o resto por ~2,5. Pela conta do modelo (estimativa, não medida), 1 ms a menos por passo tiraria uns 4 ms do quadro.

## Sem medida

- As seis rodadas da regra em CPU 4×, e o lote da regra em CPU 1× (nenhuma rodada).
- A quarta repetição pareada em CPU 1×. ALFA sozinho não teve tempo medido.
- DPR 2, skins com imagem, perda de contexto da placa com os `ImageBitmap`, outros navegadores e hardware fraco de verdade.
- Tempo com a câmera de perto; ali só a imagem foi provada.

## Arquivos

`lote.mjs`/`rodar.sh` (lote), `bracos.mjs` (ablação e protótipos), `imagem.mjs` (imagem), `pareado.mjs`/`pareado.sh` (pareado), `ablacao.mjs`, `contas.mjs`, `contas-pareado.mjs`, `ler-rastro.mjs` (contas). Dados em `*.jsonl`; `esperas.csv` tem as esperas por CPU. `node ablacao.mjs`, `node contas.mjs tempos.jsonl` e `node contas-pareado.mjs` refazem as tabelas. Os rastros brutos foram apagados; ficaram os resumos, e por isso `ler-rastro.mjs` e `fisica-no-quadro.mjs` só rodam com rastros novos.
