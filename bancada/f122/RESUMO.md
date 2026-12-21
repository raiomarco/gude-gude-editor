# F122 · Desempenho no arc

AMD Ryzen 9 9950X3D 16-Core Processor, Windows x64, Node v26.12.1, Edge 159.0.4402.72 headless via Playwright Core 1.66.1.
ANGLE (NVIDIA, NVIDIA GeForce RTX 5090 (0x00002B85) Direct3D11 vs_5_0 ps_5_0, D3D11-32.0.16.1664). Canvas 2D e rasterização acelerados confirmados por CDP.
Prioridade BelowNormal e afinidade nos 24 primeiros processadores lógicos de 32.

CPU total nas rodadas válidas, incluindo a bancada, com mediana de 17,87% e máximo de 29,28%.
Pelos deltas de os.cpus(), amostrados após o primeiro quadro e o lote de 14 quadros ou após cada mundo, com mínimo de 1.000 ms de CPU agregados.
Descartamos o trio inteiro se alguma amostra passou de 30%. Os 32 trios descartados permanecem no JSONL.

Tempos em ms. Em cada rodada A/B/A′, M = (A + A′)/2. As colunas trazem medianas independentes dos tempos, do ganho 100 × (M − B)/M e do ruído 100 × |A − A′|/M. Favoráveis contam B < M. Só há ganho acima do ruído quando a mediana do ganho supera a do A/A.

## F117 · Cores do canhão · d0b95ec → 5ac40ee

| Pista | Medida | A | A′ | B | Ganho | A/A | Favoráveis | Passa? |
|---|---|---:|---:|---:|---:|---:|---:|---|
| 198 canhões | 1º quadro 3D | 846,15 | 830,45 | 877,20 | -3,12% | 4,22% | 1/12 | Não |
| 198 canhões | Por quadro | 183,18 | 184,20 | 151,22 | 17,83% | 2,28% | 12/12 | Sim |
| Tudo Caro | 1º quadro 3D | 259,55 | 266,00 | 284,80 | -6,56% | 2,58% | 1/12 | Não |
| Tudo Caro | Por quadro | 35,77 | 35,58 | 30,98 | 13,45% | 6,05% | 12/12 | Sim |

## F118 · Grade fina por linha · 77b641c → 06640f4

| Pista | Medida | A | A′ | B | Ganho | A/A | Favoráveis | Passa? |
|---|---|---:|---:|---:|---:|---:|---:|---|
| Maratona | Criar mundo | 193,84 | 191,29 | 183,11 | 5,20% | 7,80% | 9/12 | Não |
| Maratona | Grade fina | 121,27 | 110,68 | 103,25 | 8,66% | 11,29% | 9/12 | Não |
| Tudo Caro | Criar mundo | 180,40 | 196,43 | 188,36 | 0,00% | 7,50% | 6/12 | Não |
| Tudo Caro | Grade fina | 111,36 | 113,51 | 112,00 | -2,83% | 14,73% | 5/12 | Não |
| Longa | Criar mundo | 224,21 | 226,24 | 221,98 | 4,63% | 7,25% | 7/12 | Não |
| Longa | Grade fina | 153,97 | 162,07 | 149,68 | -0,35% | 9,00% | 6/12 | Não |

## Leitura desta coleta

F117 passa do ruído no desenho em regime nas duas pistas, com 12 de 12 rodadas favoráveis em cada uma. No primeiro quadro, a candidata ficou mais lenta nas duas pistas. A piora supera o A/A em Tudo Caro (6,56% contra 2,58%). Em 198 canhões, fica dentro do ruído.

F118 não supera o A/A em nenhuma das seis medidas. Na Maratona, mesmo com nove rodadas favoráveis em 12, a diferença entre as bases é maior que o ganho mediano nas duas medidas.

## Como medir de novo

Em uma pasta vazia, use worktrees irmãs chamadas out (esta branch), d0b95ec, 5ac40ee, 77b641c e 06640f4 (revisões homônimas). Na pasta mãe execute npm.cmd install --ignore-scripts playwright-core@1.66.1. Em out/bancada/f122, guarde o JSONL anterior fora da pasta para iniciar outra coleta. Execute em processos separados do PowerShell 7 x64:

~~~powershell
pwsh -NoProfile -File ./rodar.ps1 F117
pwsh -NoProfile -File ./rodar.ps1 F118
node resumir.mjs
~~~

O roteiro retoma rodadas faltantes. Usa o Edge instalado e lê as pistas de bancada/pistas-estresse em 035ccbe6, ancestral de origin/aud/f117b. Maratona é a oficial cima4. Todas com 1.000 bolinhas.

F117 segue a F109b. Após quatro quadros de aquecimento por módulo, CPU 4× mais lenta via CDP, desenho novo em cada tomada e coleta de lixo antes do primeiro quadro. Câmera no primeiro canhão, 1280 × 720, DPR 1, zoom 0,65 no primeiro e alternado com 0,42 em regime. O tempo é o da chamada síncrona desenharQuadro, sem esperar apresentação. Em regime vale a mediana dos últimos oito de 14 quadros. O primeiro quadro tem módulos já carregados.

F118 usa Node em velocidade nativa. Após três mundos de aquecimento por versão e pista, cada tomada usa a mediana de três criações com a pista já montada. O tempo de criarMundo inclui montarCelulas, cronometrada por uma função envoltória em cópia temporária de fisica.js. A liberação do mundo fica fora do tempo.
