# F88 — A v2.9 reaproveita a velocidade com o Rapier original

A variante combinada reduz o tempo médio do passo em 3,73% na Maratona da v2.9 pura, com A/A de 0,63%. Ela guarda a última leitura de velocidade da bolinha no chão para usar no início do passo seguinte. Saltos, bumpers e largada invalidam a leitura. Dentro do passo, a primeira consulta de velocidade para portais e canhões também atende aos testes seguintes até uma escrita. Os impulsos reaproveitam um vetor JS por simulação.

## O que a API 0.14 expõe

`forEachRigidBody` percorre o mapa de corpos em JS. `forEachActiveRigidBody` passa por um callback por corpo ativo e exclui os adormecidos. A simulação já dispõe da lista ordenada de bolinhas, e as duas iterações ainda exigiriam uma chamada por corpo e por componente consultado. `translation()` e `linvel()` criam vetores e ignoram um argumento de destino. O Wasm exporta a memória internamente. O bundle JS conserva essa instância em escopo privado, e `init()` não a retorna. Não há exportação de um lote de posições, rotações ou velocidades. [Sonda da API](roteiros/api.mjs) · [Resultado](evidencias/api.json)

## Triagem na v2.9 pura

Dois controles são cópias de `a174470`. Cada par alterna blocos de 12 passos entre cinco mundos na CPU 18. As duas pistas usam 1.000 bolinhas e 15 segundos simulados. Medimos 780 passos após descartar os primeiros 120. As cinco assinaturas finais coincidiram nas seis tomadas. Cada célula mostra a mediana do ganho e do A/A de três pares. O controle por par é a média das duas cópias da base. [Tomadas](evidencias/triagem.jsonl)

| Variante | Maratona, média de passo / A/A | Tudo Caro, média de passo / A/A |
|---|---:|---:|
| Velocidade entre passos | +2,66% / 0,63% | −0,75% / 3,77% |
| Leituras no mesmo passo e vetor de impulso | −0,03% / 0,63% | +0,81% / 3,77% |
| Combinação | **+3,73% / 0,63%** | +1,00% / 3,77% |

A combinação também reduz o tempo de CPU na Maratona e em Tudo Caro em 2,32% e 3,04%, com A/A de 1,56% e 2,66%. O p95 de `passo` fica dentro do A/A nas duas pistas. [Pares por variante](evidencias/resumo-triagem-combinada.jsonl)

## Revisões sob prova

| Árvore | Base | Revisão | Linhas alteradas |
|---|---|---|---:|
| `v29/fisica-leituras` | `a174470` | `253584f` | 44 |
| `fix/otimizado-2.9-fisica-leituras` | `fbe8957` | `d59465b` | 70 |
| `pages-2.9-fisica-leituras` | `6f3d86e` | `647f605` | 70 |

A candidata v2.9 muda somente `fisica.js`. A base otimizada tinha 29 linhas de JS adicionadas ao bundle, com o mesmo Wasm embutido. O porte e a página restauram o arquivo inteiro da v2.9 para cumprir a igualdade byte a byte. A página recebe o diff em `otimizado/` com `git apply -3 --directory=otimizado`. [SHAs completos](evidencias/revisoes.tsv) · [Contagem](evidencias/linhas-alteradas.tsv) · [SHA-256 do bundle](evidencias/wasm-origem.sha256)

## Física e contagem de chamadas

A v2.9 pura em Worker do Node e a otimizada em Node reproduzem 44/44 assinaturas e todos os resumos periódicos das cinco referências de `a174470`. Os logs usam os dois SHAs em teste. [v2.9](evidencias/fisica-v29-worker.log) · [Otimizada](evidencias/fisica-otimizada.log) · [Referências](evidencias/referencias-a174470.sha256)

Em 360 passos da Maratona, `linvel()` cai de 1.080.000 para 721.000 chamadas. Em Tudo Caro, cai de 1.090.421 para 731.517. As contagens de `translation()` e `rotation()` coincidem. Todas as bolinhas vivas estavam ativas nos quatro passos amostrados de cada pista. Por isso, a iteração de corpos ativos não oferece uma lista menor de bolinhas nessa carga. [Contagens e assinaturas](evidencias/chamadas-rapier.jsonl)

## Câmera na medição de navegador

Na série exploratória da RTX, a Maratona da v2.9 pura deu p95 50,07% maior, com A/A de 7,06%. O roteiro da F79 combinava o passo e o tempo absoluto do documento na fase do zoom. No primeiro par, as três cópias estavam no passo zero, com o mesmo centro de câmera. O zoom inicial era 0,427 e 0,371 nos controles e 0,682 na candidata.

O reteste usa só o número do passo para calcular a fase do zoom. Ele abre novas tomadas de A/A para o mesmo cenário. No reteste, a candidata ganha 6,22% em FPS, com A/A de 28,38%, e o p95 sobe 3,53%, com A/A de 21,71%. Os planos de câmera coincidem em todos os passos comparáveis. As tomadas A/A do SwiftShader já usam essa fase fixa desde o início. [Série exploratória v2.9 RTX](evidencias/resumo-v29-a.jsonl) · [Reteste RTX](evidencias/resumo-camera-v29-a-cima4-normal-dpr1-w0.jsonl)

Uma edição no roteiro de orquestração durante a execução interrompeu a consolidação automática do SwiftShader. As 36 tomadas da otimizada e as 18 da v2.9 pura estavam gravadas. Recalculei as métricas e conferi as câmeras sobre esses registros, com zero divergência de posição e zoom nos passos comparáveis de cada caso. [Log da etapa](evidencias/etapas-camera.log) · [Conferência](evidencias/conferencia-camera-web.jsonl)

## FPS e p95 no navegador

A série controlada no SwiftShader sinalizou dois casos na v2.9 pura. A Maratona perdeu 8,91% de FPS, com A/A de 3,95%, e Tudo Caro teve p95 12,80% maior, com A/A de 1,96%. Cada caso ganhou três pares adicionais com a mesma câmera e o mesmo roteiro. Nas duas séries de seis pares, os deltas ficam dentro do A/A. Os controles e a candidata mantêm posições e zoom iguais nos passos comparáveis. [Primeira série](evidencias/classificacao-web-inicial.jsonl) · [Reteste de Maratona](evidencias/resumo-camera-agregado-v29-b-cima4-normal-dpr1-w0.jsonl) · [Reteste de Tudo Caro](evidencias/resumo-camera-agregado-v29-b-tudo-caro-queda-dpr2-w0.jsonl) · [Câmera dos retestes](evidencias/conferencia-camera-reteste.jsonl)

Na matriz final, as 24 comparações de FPS e p95 ficam dentro da faixa A/A ou mostram ganho. Cada coluna traz a mediana da direção de melhora e do A/A. [Pares e medianas](evidencias/classificacao-web.jsonl)

| Árvore | Raster | Pista | Worker | Pares | Ganho de FPS / A/A | Redução de p95 / A/A |
|---|---|---|---|---:|---:|---:|
| Otimizada | RTX | Maratona | Desligado | 3 | −7,45% / 9,45% | +5,62% / 19,97% |
| Otimizada | RTX | Maratona | Ligado | 3 | −0,18% / 5,04% | −0,52% / 7,36% |
| Otimizada | RTX | Tudo Caro | Desligado | 3 | +4,31% / 4,17% | −16,32% / 21,72% |
| Otimizada | RTX | Tudo Caro | Ligado | 3 | +39,27% / 26,80% | +37,30% / 35,32% |
| Otimizada | SwiftShader | Maratona | Desligado | 3 | +2,93% / 8,51% | +13,12% / 8,29% |
| Otimizada | SwiftShader | Maratona | Ligado | 3 | +8,23% / 19,68% | +26,39% / 28,89% |
| Otimizada | SwiftShader | Tudo Caro | Desligado | 3 | −10,06% / 14,63% | −6,68% / 9,62% |
| Otimizada | SwiftShader | Tudo Caro | Ligado | 3 | −0,39% / 10,96% | +6,39% / 9,55% |
| v2.9 | RTX | Maratona | Desligado | 3 | +6,22% / 28,38% | −3,53% / 21,71% |
| v2.9 | RTX | Tudo Caro | Desligado | 3 | −8,68% / 11,59% | −3,18% / 36,69% |
| v2.9 | SwiftShader | Maratona | Desligado | 6 | −2,67% / 4,92% | +7,56% / 12,04% |
| v2.9 | SwiftShader | Tudo Caro | Desligado | 6 | +6,30% / 9,88% | +7,77% / 14,70% |

## Imagem

Os seis cortes passam com 1.488/1.488 quadros RGBA idênticos e 16/16 aberturas por raster, na RTX e no SwiftShader. Foram 744 quadros e oito aberturas por modo do Worker. Cada raster cobre os custos internos de 2 e 9 ms, nos dois DPRs, com a câmera efetiva, as poses e a sequência de cortes conferidas. [Câmeras e hashes](evidencias/conferencia-seis-cortes.jsonl) · [Tomadas](evidencias/imagem) · [Controles F85](evidencias/controles-seis.sha256)

A F73 passa com 3.300/3.300 quadros e 40/40 aberturas em cada combinação de raster e modo do Worker. Cada hash de abertura pertence às variantes que a v2.9 produziu nos controles. [RTX sem Worker](evidencias/imagem/f73-rtx-w0.jsonl.gz) · [RTX com Worker](evidencias/imagem/f73-rtx-w1.jsonl.gz) · [SwiftShader sem Worker](evidencias/imagem/f73-b-w0.jsonl.gz) · [SwiftShader com Worker](evidencias/imagem/f73-b-w1.jsonl.gz)

O editor passa com 1.296/1.296 quadros em cada raster, 648 por modo do Worker. O recorte da página em `otimizado/` passa com 186/186 quadros por raster, a 2 ms e sem Worker, com a câmera efetiva conferida. [Editor na RTX](evidencias/imagem/editor-f82-a.jsonl.gz) · [Editor no SwiftShader](evidencias/imagem/editor-f82-b.jsonl.gz) · [Câmera da página](evidencias/conferencia-camera.jsonl)

## Repetir

Prepare uma pasta nova em `/tmp` a partir da raiz do fork. O roteiro da F85 traz os controles de câmera e as referências dos fluxos de imagem. As medições de navegador usam a janela X11 do Chromium em escopo de 4 GiB, com CDP em CPU 4×. São três pares por cenário, janelas de pelo menos 4,5 s e dois cortes mínimos em Tudo Caro. Os perfis usam as CPUs 4–11 e 20–27, com a CPU 28 para o piloto. A v2.9 pura usa o Testar original sem Worker no navegador.

```bash
export F88_TMP=$(mktemp -d /tmp/gude-f88.XXXXXX)
bash bancada/f88-fisica-leituras/roteiros/preparar-bancada.sh
rot="$F88_TMP/roteiros"
systemd-run --user --unit=gude-f88-triagem --collect --setenv="F88_TMP=$F88_TMP" \
  --working-directory="$PWD" bash "$rot/unidade.sh" triagem bash "$rot/triagem.sh"
until ! systemctl --user is-active --quiet gude-f88-triagem.service; do sleep 5; done
bash "$rot/resumir-triagem.sh"
bash "$rot/preparar-revisoes.sh" combinada
systemd-run --user --unit=gude-f88-qualificar --collect --setenv="F88_TMP=$F88_TMP" --setenv=F88_PERFIS=a \
  --working-directory="$PWD" bash "$rot/unidade.sh" qualificar bash "$rot/qualificar.sh" combinada
until ! systemctl --user is-active --quiet gude-f88-qualificar.service; do sleep 5; done
systemd-run --user --unit=gude-f88-camera --collect --setenv="F88_TMP=$F88_TMP" \
  --working-directory="$PWD" bash "$rot/unidade.sh" camera bash "$rot/navegador-controlado.sh"
bash "$rot/seguir-reteste.sh" "$(date -d '+120 minutes' +%s)"
```

Se a série inicial já satisfizer o A/A, lance `lancar-imagem.sh` no lugar de `seguir-reteste.sh`.

Depois da imagem, confira a câmera efetiva e cruze os hashes com os controles.

```bash
e="$F88_TMP/prova/f81/evidencias"
ref="$F88_TMP/controles-seis"
read -r v29 otimizada pagina < "$F88_TMP/evidencias/revisoes.tsv"
node "$F88_TMP/conferir-fluxos.mjs" "$e" "$F88_TMP/prova/f81" "$otimizada" "$pagina" "$ref"
node "$F88_TMP/conferir-camera.mjs" "$e" "$ref" --pagina
```
