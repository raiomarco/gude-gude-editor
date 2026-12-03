# Reduz buscas e cópias quando a câmera do Testar se move

Candidata local `919989a`, de um commit sobre a v2.0 (`6e572f1`). Na Maratona, o pior quadro do zoom sem queda caiu de **168,4 para 154,3 ms**. A [bancada da câmera](../camera/README.md) reproduz a troca entre pista inteira, arrastos, aproximação da bolinha líder e pinça.

## O que muda

- A roda e a pinça reutilizam os limites dos pisos em vez de percorrer a pista toda a cada evento. A medida da janela e da barra continua sendo lida a cada enquadramento.
- Os ladrilhos consultam as caixas do índice espacial da F18/F23. A consulta retorna pisos, paredes, obstáculos e postes na ordem original e aplica os filtros de bloco caído ou isolado.
- Na rampa dos ladrilhos, cada ponta copia em `darken` só o retângulo coberto pelos traços. O restante da camada é branco opaco. A foto de um bloco usa a cópia integral.

A ordem das cópias, os níveis de detalhe, os limites do cache, a espera do zoom e as cotas de geração seguem a v2.0. Ela já usa ladrilhos guardados de outros níveis como cobertura enquanto gera os nítidos.

## O que motivou a mudança

No primeiro perfil com a v2.0, as cópias internas da rampa, as cópias dos ladrilhos e a composição do quadro foram os maiores grupos de amostras em `drawImage`. A roda e a pinça ainda percorriam todos os vértices dos pisos apenas para aplicar o limite de zoom.

Em uma sondagem no surge com o profiler ligado, Maratona, 1.000 bolinhas, 3D, DPR 1, sem queda, o pan teve p50 de 10,7 ms e p95 de 29,6 ms. O zoom teve p50 de 26,2 ms e p95 de 96,7 ms. O pior quadro levou 318,0 ms ao abrir o zoom no degrau −4.

## Comparação A/B

<!-- comparacao:inicio -->
Surge em 03/12/2026, i9-13980HX e RTX 4090 Laptop, Chromium 157.0.8103.38 em ANGLE/Vulkan nas CPUs 16–17, Node 26.13.1 na CPU 18. Load de 1/5/15 min de 1,51–4,43 / 2,55–3,07 / 3,28–3,52. Maratona, 1.000 bolinhas, 3D, 1.280 × 720, DPR 1, uma passagem por versão em cada condição.

Cada célula traz o p95 do desenho em ms, **sem queda / com queda**. As versões de referência são v2.0 `6e572f1`, +3 PRs da queda `4c0ac7b` e `otimizado-2.0` `509e9da`.

A I4 publicou depois `0ddc776`, com alteração apenas em `bancada/README.md`. As medições usam o commit travado no início da bancada.

| Roteiro | v2.0 | +3 PRs da queda | otimizado-2.0 | Candidata |
| --- | ---: | ---: | ---: | ---: |
| Pan | 15,8 / 359,5 | 16,5 / 73,9 | 15,0 / 70,5 | 15,7 / 346,8 |
| Roda na líder | 56,2 / 338,1 | 52,5 / 125,8 | 53,7 / 91,2 | 55,8 / 341,3 |
| Pinça | 101,3 / 288,8 | 102,4 / 118,6 | 93,2 / 121,1 | 96,9 / 378,7 |
| Vai e volta | 12,3 / 281,2 | 11,8 / 64,1 | 10,6 / 44,0 | 11,6 / 344,3 |
| Pista toda | 28,7 / 410,8 | 26,2 / 63,4 | 16,0 / 61,3 | 25,6 / 387,6 |
| Segue a frente | 52,2 / 365,3 | 50,1 / 102,5 | 47,3 / 102,1 | 49,2 / 416,0 |

O p95 do manipulador da roda, considerando só os quadros com roda ativa, foi **3,1 → 0,2 ms** sem queda. No desenho sem queda, o pior quadro durante a roda caiu de **168,4 → 154,3 ms** ao abrir o zoom no degrau −4. Com queda, o pior quadro do zoom subiu de **502,9 → 675,8 ms**. Os três PRs da queda levaram esse pior quadro a 196,5 ms.

| Quadro de zoom | v2.0 | +3 PRs da queda | otimizado-2.0 | Candidata |
| --- | ---: | ---: | ---: | ---: |
| Início da aproximação, sem queda | 24,4 | 24,5 | 11,7 | 25,0 |
| Início da aproximação, com queda | 38,1 | 126,2 | 38,3 | 39,5 |
| Pior troca de degrau, sem queda | 35,8 | 34,5 | 31,5 | 33,3 |
| Pior troca de degrau, com queda | 179,1 | 172,7 | 156,3 | 341,3 |

Na Maratona vazia, DPR 1, sem queda, a seleção média de peças por janela caiu de **0,37 para 0,05 ms**, em 53 consultas de cada versão. [Medição da seleção](../camera/resultados/selecao.jsonl.gz)

Na Longa com 1.000 bolinhas, 3D, DPR 2 e sem queda, o p95 do zoom foi de **183,1 → 210,7 ms** e o pior quadro de **418,8 → 463,6 ms**. Com queda nas mesmas condições, o p95 foi de **403,7 → 387,2 ms** e o pior quadro de **554,3 → 564,3 ms**.

[Percentis, limites de 16,7 ms, início, meio e troca de nível](../camera/resultados/maratona.md) · [Quadros da rodada](../camera/resultados/foco.jsonl.gz) · [Perfil da sondagem](../camera/resultados/primeira.cpuprofile.gz)

A matriz completa tem **768 rodadas e 33.536 quadros**, com Maratona e Longa, 0 ou 1.000 bolinhas, 3D e simples, DPR 1 e 2, com e sem queda. Poses, passos e cortes coincidiram quadro a quadro nas quatro versões. [Todos os percentis e piores quadros](../camera/resultados/matriz.md) · [Dados da matriz ampliada](../camera/resultados/ampla.jsonl.gz)

O load de 1 min variou de 1,32 a 7,35 nas 384 rodadas em 3D. A carga chegou a 79,16 no modo simples em DPR 2 e ficou em pelo menos 20 em 70 das 192 rodadas desse recorte. [Verificação e faixas de load](../camera/resultados/verificacao-matriz.txt)

Nos casos em 3D, o p95 da candidata melhorou em 28 dos 48 roteiros sem queda e em 21 dos 48 roteiros com queda. Houve um empate em cada condição. Os demais tiveram p95 maior.
<!-- comparacao:fim -->

## Experimentos de agendamento

Maratona vazia, 3D, DPR 1, sem queda, com pan e roda.

- **Vizinhos na direção do movimento.** O p95 do desenho foi de 19,6 → 19,4 ms no pan e de 58,6 → 57,1 ms no zoom. Houve 0 diferenças em 164 quadros com a mesma pose. A prioridade pode mudar quais ladrilhos ficam disponíveis nos quadros seguintes. O ensaio cobre um percurso e essa prioridade continua experimental. [Medição e hashes](../camera/resultados/direcao.jsonl.gz)
- **Cota só por tempo. Muda o visual.** O pior zoom caiu de 172,5 para 106,0 ms. O RGBA divergiu em 33 de 164 quadros com a mesma pose e leituras de relógio. [Medição e hashes](../camera/resultados/tempo.jsonl.gz)

## Prova

<!-- prova:inicio -->
**RGBA.** Zero diferenças em **10.304 quadros**, incluindo os 192 roteiros da matriz. A verificação confirmou a mesma pose, passo, degrau de ladrilho e quantidade de blocos caídos em cada quadro. As duas versões receberam as mesmas leituras de relógio, incluindo passagens pelos limiares de 4 e 8 ms. [Primeira prova na Maratona](../camera/resultados/rgba-maratona.jsonl.gz) · [Prova das demais condições](../camera/resultados/rgba-ampla.jsonl.gz)

A primeira prova cobre Maratona, 1.000 bolinhas, 3D, DPR 1 e 2, com e sem queda acelerada. A prova ampliada cobre as outras 28 condições com os intervalos da M2. O hash `de19ef3` nos arquivos de prova tem a mesma árvore do commit final.

**Física.** O conferidor F21 deu `IGUAL` nos 42 casos das quatro referências, inclusive os 16 com queda. Os arquivos da física têm os mesmos hashes da v2.0. [Saída das quatro comparações](../camera/resultados/fisica.txt)
<!-- prova:fim -->

## Reversão e compatibilidade

Reverta o commit da candidata com `git revert`. A verificação local de merge das 15 branches encontrou conflitos em `desenho.js` com `pr/queda-ladrilhos` e `pr/queda-rampa`. `pr/queda-ladrilhos` já traz o índice e o recorte da rampa. Ao juntar os dois, aproveite o desenho da F23 e mantenha o cache de enquadramento de `externo.js`. A assinatura de `desenharRampa` também se sobrepõe à F24. [Refs e resultado de cada merge](../camera/resultados/merge-15.txt)

Mesclagem automática com `pr/codificar`, `pr/desenho-cache`, `pr/diagnostico-testar`, `pr/grade-fina`, `pr/ima-editor`, `pr/leituras-rapier`, `pr/montagem-editor`, `pr/pas-rapidas`, `pr/portais`, `pr/preparar-pista`, `pr/queda-sombra`, `pr/reuso-editor` e `pr/worker-testar`. O teste de merge confirma que o Git combina os patches.

## Como reproduzir

Use os comandos da [bancada](../camera/README.md) na branch `exp/camera`. Para conferir a física, a partir dessa branch exporte a árvore da candidata para uma pasta temporária e rode o conferidor com as quatro referências da v2.0.

```sh
git archive pr/camera-ladrilhos | tar -x -C DIRETORIO_DA_CANDIDATA
for ref in bancada/referencia-6e572f1{,-extra,-estresse,-queda}.json; do
  bancada/camera/carga.sh bancada/conferir.mjs comparar DIRETORIO_DA_CANDIDATA "$ref"
done
```
