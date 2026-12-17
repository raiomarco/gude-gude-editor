# F112 · Consulta da grade fina na v2.97

Base `d0b95ec`, PR 8 `53dfe01`, candidata 8-2 `77b641cd`. O passo consulta a zona antes de avançar o mundo e o piso depois. Para cada consulta dentro da caixa, o PR 8 procura o bloco de 8 × 8 num Map. A 8-2 lê seu número em um Uint32Array. Zero indica ausência e o primeiro bloco recebe 1. O índice ocupa quatro bytes por posição da caixa até o limite de 64 bytes por chave grossa. Acima disso continua o Map. A escolha só ocorre na montagem.

**Na Maratona, o custo extra caiu de 6,67% para 2,05% na RTX e de 3,71% para 1,98% no SwiftShader.** As duas diferenças ficaram dentro do A/A. A criação manteve a redução de aproximadamente 94% nos quatro casos.

| Pista e perfil | Passo médio em ms, base → 8 → 8-2 | Custo da 8-2 / A/A | Criação mediana em ms, base → 8 → 8-2 |
|---|---|---|---|
| Maratona · RTX | 14,54 → 15,51 → 14,83 | +2,05% / 3,26% | 11.938 → 674 → 708 |
| Maratona · SwiftShader | 11,22 → 11,63 → 11,44 | +1,98% / 2,83% | 10.401 → 589 → 591 |
| Tudo Caro · RTX | 19,83 → 21,00 → 21,27 | +7,26% / 0,21% | 10.747 → 647 → 607 |
| Tudo Caro · SwiftShader | 20,11 → 20,67 → 20,08 | −0,17% / 0,27% | 13.272 → 720 → 752 |

**Tudo Caro inconclusiva.** A piora na RTX motivou uma [repetição do passo](dados/repetir.jsonl) nos dois perfis, com abas novas. Na RTX deu 17,13 → 17,20 → 16,55 ms (−3,35% / A/A 3,19%). No SwiftShader deu 17,54 → 18,29 → 18,35 ms (+4,62% / A/A 0,08%). Os sinais mudaram nos dois perfis. A mediana das diferenças por lote ficou dentro do A/A por lote nas seis séries. A meta pelo tempo total não se confirmou em todas. O [resumo](resumo.tsv) preserva as séries separadas, carga e MHz.

## Provas

- [Índices](dados/indices.jsonl) e valores idênticos aos do 8 nas caixas completas da Maratona, Tudo Caro, Longa, Diagonal e uma pista sintética esparsa. As duas últimas usaram Map. Na Maratona, os vetores somam 7,06 MiB (0,52 de índice), contra 41,22 MiB na base. Na Tudo Caro, 4,78 MiB (0,22 de índice) contra 17,36 MiB. Esses totais contam os buffers tipados, sem o restante do heap.
- [Conferidor](roteiros/fisica.sh) e referências originais de `39535c1`, Node 26.15.0. Iguais os 57 casos e 6.705 resumos, incluindo [16 casos de queda](dados/referencia-d0b95ec-queda.json.log) com 714 cortes, isolamento dos mundos e 850 estados de desenho.
- [Seis checkpoints](dados/checkpoint.jsonl) da R6b1. Posições iniciais de 30 bolinhas e 300 passos por bandeira iguais por Object.is na Maratona e na Tudo Caro.
- [Dois diagnósticos](dados/desvio-d0b95ec.json.log) e 120 resumos iguais à v2.97. O controle de vetor próprio detecta o defeito publicado na batalha. [Base](dados/controle-base.log) e [8-2](dados/controle-produto.log) divergem dele exatamente do mesmo jeito.
- `git diff --name-only d0b95ec 77b641cd` dá só `fisica.js`. Sobre o 8, só muda a construção do índice privado. O desenho usa outra grade, `d.gradeDosCaidos`, e não lê `sim.celulas`. Poses, eventos e estruturas que chegam ao desenho mantêm a forma. A verificação cobre o diff e o estado entregue ao desenho, sem captura RGBA.

## Método

Roteiros adaptados da M113 (`665a44c`). Chromium 159 em Xvfb, 1280 × 720, DPR 1, CPUs 8–15, escopo de 4 GiB. Canvas e raster conferidos via CDP. CPU 4× só na aba ativa. Sem desenho. Mil bolinhas com semente 123456789. Load1 e MHz no início, a cada 500 ms e no fim. Pausa a partir de 10 de load1 e descarte do conjunto que atingiu esse limite.

[Passo](dados/passo.jsonl) com 300 passos de aquecimento, depois 30 lotes válidos de 60 passos por pista e perfil. Cada lote alterna A, 8 e 8-2 nas seis ordens, cinco vezes cada. Uma segunda aba da base (A2) roda no mesmo lote, variando de posição. Conferência de assinatura e vivas a cada lote. Média sobre os 1.800 passos válidos por versão, com base M = (A + A2)/2. Custo em % = 100 × (versão − M)/M. A/A = 100 × |A − A2|/M. O resumo separa essa diferença total da mediana das diferenças por lote. São trechos da mesma corrida, sem isolamento do custo individual de cada consulta.

[Criação](dados/criar.jsonl) com Rapier inicializado e um aquecimento por aba. Dez rodadas A, 8, 8-2, A2 em ordem alternada com a inversa. Uma criação por base e três por candidata a cada rodada, com liberação fora do tempo. Medianas de 20, 30 e 30 amostras.

Para reproduzir no surge, use uma cópia sem os JSONL de medição e com os commits locais. Aguarde o fim de cada unidade. O último comando verifica os dados arquivados.

```bash
bash bancada/f112/roteiros/lancar.sh
ETAPA=passo bash bancada/f112/roteiros/lancar.sh
ETAPA=criar bash bancada/f112/roteiros/lancar.sh
ETAPA=indices bash bancada/f112/roteiros/lancar.sh
ETAPA=repetir bash bancada/f112/roteiros/lancar.sh
node bancada/f112/roteiros/resumir.mjs
```
