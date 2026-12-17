# M113 · Desempenho na v2.97

Cada PR foi comparado isoladamente à base do Felps `d0b95ec`. Mediana (p95) em ms, base → candidata. N indica amostras de base/candidata por perfil. O [resumo](resumo.tsv) inclui todas as pistas, ruído A/A, carga e MHz por caso.

| PR | Operação e pista | N | RTX 4090 Laptop | SwiftShader |
|---|---|---:|---:|---:|
| 8 | Criar simulação · Maratona | 20/30 | 12.418 (15.333) → 721 (1.130) | 9.515 (14.681) → 612 (966) |
| 8 | Criar simulação · Tudo Caro | 20/30 | 13.038 (17.219) → 767 (1.500) | 10.841 (14.247) → 661 (875) |
| 9 | Recomeçar · Maratona | 20/30 | 12.418 (15.333) → 68 (317) | 9.515 (14.681) → 46 (71) |
| 9 | Recomeçar · Tudo Caro | 20/30 | 13.038 (17.219) → 103 (170) | 10.841 (14.247) → 81 (126) |
| 11 | Montagem rápida · Maratona | 100/50 | 81,5 (118,3) → 32,3 (41,3) | 73,4 (114,4) → 30,9 (56,3) |
| 11 | Montagem rápida · Grande | 100/50 | 41,6 (63,3) → 7,2 (13,6) | 27,8 (36,1) → 4,6 (7,4) |
| 22 | Lados das paredes · Tudo Caro | 100/50 | 171,0 (203,1) → 84,3 (114,8) | 171,9 (214,4) → 84,7 (245,2) |
| 22 | Montagem completa · Tudo Caro | 100/50 | 271,3 (374,7) → 171,6 (268,9) | 272,0 (352,5) → 166,0 (359,0) |

Os quatro PRs melhoraram as medianas nas pistas grandes. O 22 teve p95 maior na Tudo Caro em software. Na Grande, com 200 blocos e apenas 537 paredes, o ganho do 22 na montagem completa ficou no ruído. Na Bumper e Caixa, com cinco blocos, o 11 não teve ganho mensurável. O 8 caiu de 29,45 para 9,30 ms na RTX e de 24,80 para 9,30 ms em software nessa pista. O 9 ficou em 7,55 e 5,85 ms.

## Passo do PR 8

**Piora provável na Maratona, efeito neutro na Tudo Caro.** Na série principal, depois de 120 passos de aquecimento, medimos cinco lotes de 60 por tomada. As diferenças pareadas ficaram dentro do ruído A/A nos quatro casos. Na Tudo Caro com RTX, a piora de 9,14% chegou perto do A/A de 9,80%. Por isso repetimos as duas pistas com as simulações prontas e alternância mais frequente.

No [controle](passo.jsonl), após 300 passos de aquecimento, alternamos A, 8 e A2 **a cada 60 passos**, cinco vezes em cada uma das seis ordens. Foram 30 trios válidos por pista e perfil, dois descartados no total. As assinaturas e contagens de vivas coincidiram em cada lote. A tabela mostra mediana (p95) dos ms/passo de 60 lotes da base e 30 do PR por linha. A última coluna compara os tempos totais dos 1.800 passos válidos por versão com a média das duas bases.

| Pista e perfil | Base → PR 8 | Lotes mais lentos | Custo total adicional / A/A | Load1 | MHz |
|---|---:|---:|---:|---:|---:|
| Maratona · RTX | 8,82 (15,00) → 9,15 (16,65) | 23/30 | +6,70% / 3,44% | 5,61–7,56 | 4.002 |
| Maratona · SwiftShader | 9,41 (15,27) → 10,28 (15,92) | 22/30 | +4,03% / 0,01% | 5,11–6,72 | 4.217 |
| Tudo Caro · RTX | 13,99 (16,45) → 13,94 (16,05) | 14/30 | −1,17% / 2,79% | 1,65–2,48 | 4.236 |
| Tudo Caro · SwiftShader | 18,77 (23,63) → 18,48 (23,27) | 17/30 | +1,92% / 0,56% | 6,61–9,85 | 3.655 |

Na Maratona, as médias passaram de 9,47 para 10,11 e de 9,66 para 10,05 ms/passo. O custo total subiu além do A/A nos dois perfis, mas a piora mediana por lote (7,15% e 3,13%) ficou dentro do A/A (8,89% e 8,64%). Os lotes são consecutivos na mesma corrida. O resultado vale para esse trecho e não isola o custo do `Map.get`. Na Tudo Caro, o sinal do custo total mudou entre perfis e a diferença pareada ficou no ruído em ambos.

## Método e reprodução

- Chromium 159 em Xvfb, 1280 × 720, DPR 1, CPU 4× via CDP, CPUs 8–15, escopo de 4 GiB. Canvas e raster verificados. Sem desenho ou rede. Antes de cada tomada, `uptime`. Load1 e MHz por CPU no início, a cada 500 ms e no fim. Pausa e descarte ao atingir 10. MHz inclui CPUs ociosas.
- [Série principal](brutos.jsonl) com 560 tomadas válidas e 23 descartadas. RTX com load1 de 4,20 a 9,92 e mediana de 3.300 MHz. SwiftShader de 2,16 a 9,99 e 3.327 MHz. Dez rodadas A → 8 → 9 → A2 ou A → 11 → 22 → A2, inversas nas pares. Uma aba por versão e pista, duas da base. Aquecimento de quatro ciclos do editor ou uma criação de simulação.
- O 8 (`53dfe01`) e o 9 (`75e4975`) medem `criarSimulacao` com Rapier inicializado, 1.000 bolinhas, semente 123456789 e descarte do mundo fora do tempo. A base e o 8 refazem a grade a cada criação. O 9 reutiliza o preparo da mesma pista. Seu primeiro preparo fica fora da medição.
- O 11 (`1dad782`) mede `montarPista` rápida, sem lados nem encontros, e completa. O 22 (`b1b9fe0`) mede montagem completa e `ladosDasParedes`. Só a sonda isolada captura a função e os argumentos numa cópia em memória. Confere o vetor com a montagem completa. Na pista pequena, cada amostra do editor agrega 12 chamadas.
- Mediana e p95 (posição ⌈0,95 n⌉) das amostras válidas. Para cada rodada, M é a média das medianas de A e A2. Ganho = 100 × (M − mediana da candidata)/M. A/A = 100 × |mediana de A − mediana de A2|/M. O resumo mostra a mediana dessas porcentagens e quantas rodadas favoreceram a candidata. Ganho dentro do A/A é inconclusivo.

O piloto foi excluído porque as abas inativas consumiam CPU com a desaceleração ligada. Na série publicada só a aba em medição recebeu 4×. Uma edição do lançador durante a coleta causou erro de shell depois da última gravação. A retomada confirmou as 560 tomadas sem alterar os arquivos brutos.

No surge, com as referências históricas locais, use um diretório de trabalho sem os dois JSONL para começar do zero. O lançador retoma registros ausentes. Espere cada unidade terminar antes do próximo comando. Para conferir os dados publicados, basta o último comando.

```bash
bash bancada/m113/roteiros/lancar.sh
ETAPA=passo bash bancada/m113/roteiros/lancar.sh
node bancada/m113/roteiros/resumir.mjs
```
