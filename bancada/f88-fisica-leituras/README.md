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
| v2.9 pura | `a174470` | `253584f` | 44 |
| Otimizada | `fbe8957` | `d59465b` | 70 |
| Página | `6f3d86e` | `647f605` | 70 |

A candidata v2.9 muda somente `fisica.js`. A base otimizada tinha 29 linhas de JS adicionadas ao bundle, com o mesmo Wasm embutido. O porte e a página restauram o arquivo inteiro da v2.9 para cumprir a igualdade byte a byte. A página recebe o diff em `otimizado/` com `git apply -3 --directory=otimizado`. [SHAs completos](evidencias/revisoes.tsv) · [Contagem](evidencias/linhas-alteradas.tsv) · [SHA-256 do bundle](evidencias/wasm-origem.sha256)
