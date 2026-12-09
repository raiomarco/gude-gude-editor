# F86 — As leituras e os giros da física atravessam a ponte em lotes

O corte fica como protótipo. A Maratona ganha no Node e Tudo Caro com Worker ganha no p95 em SwiftShader. Na RTX, o p95 de Tudo Caro sem Worker ultrapassa o A/A na primeira série de três pares. O reteste e a série agregada colocam a alta dentro do A/A. A diferença sensível à série mantém a qualificação de desempenho em aberto.

| Revisão experimental | SHA | Base |
|---|---|---|
| `spike/f86-ponte-fisica` | `b47d3df` | `fbe8957` |
| `spike/f86-ponte-v29` | `1df7bee` | `a174470` |
| `spike/f86-ponte-pages` | `8e16ae4` | `6f3d86e` |

Três caminhos para continuar a investigação

- Repetir primeiro a janela da RTX com os mesmos passos e cortes, perfilando os quadros de cauda para atribuir o tempo ao pipeline físico, ao raster e à composição.
- Medir os lotes de leitura em separado no binário da Rapier distribuído com a v2.9. A triagem com extensão binária preservou as duas assinaturas e mostrou menor ganho na Maratona.
- Indexar as bolinhas por célula na varredura das pás, preservando a ordem das roletas e atualizando a célula a cada empurrão. Isso ataca as varreduras que restam depois da leitura em lote.

A rodada parte da otimizada `fbe8957`, da v2.9 `a174470` e da página `6f3d86e`. O código candidato tem 120 linhas alteradas em cada árvore. A página recebe os mesmos dois arquivos em `otimizado/`.

## Onde vai o tempo do passo

Nos perfis do Node, o pipeline da Rapier leva 71,7% do tempo amostrado dentro de `passo` na Maratona e 56,5% em Tudo Caro. Leituras e impulsos somam 4,9% e 5,0%, respectivamente. A varredura das pás soma mais 3,3% e 4,6%. O restante inclui o laço de regras em JS, a grade, a busca de paredes e o preparo dos contatos. A carga é o `conferir.mjs` com 1.000 bolinhas por 25 segundos simulados para cada pista.

Na RTX com CPU 4×, nas mesmas duas pistas em DPR 1, o pipeline ocupa 33,64 e 58,54 ms/quadro sem Worker. Com Worker, ocupa 15,97 e 37,10 ms/quadro, respectivamente. A amostra de Tudo Caro sem Worker também atribui 7,31 ms/quadro diretamente a `fisica.js::passo`. Os perfis ficam em [Node](evidencias/perfil-node.jsonl) e [Chromium](evidencias/perfil-navegador.json).

A otimizada já reaproveitava a leitura JS do Rapier e o resultado da consulta no portal. A v2.9 já reaproveitava as posições nas pás rápidas. A F86 lê as velocidades de entrada do passo em um lote e as posições, rotações e velocidades de saída em outro. Os giros passam em um lote na ordem da pista. O impulso principal e a leitura que o anti-travamento usa passam em uma chamada. O restante das regras segue em JS. A mesma área no Wasm serve aos lotes e a simulação reutiliza os vetores de saída. A pá atualiza o lote quando move uma bolinha e o pino mantém a leitura na hora quando pode ter mudado a velocidade.

O ensaio inicial compara a recompilação simples da Rapier, os lotes com e sem a chamada que combina impulso e velocidade, e uma extensão que reutiliza as funções do binário original. Todos produziram as mesmas duas assinaturas no recorte intercalado de 15 segundos. A combinação em Rust ficou com a menor média nas duas pistas. As tomadas isoladas tiveram flutuação do A/A de até 28%. [Triagem intercalada](evidencias/triagem-pareada.jsonl) · [Triagem isolada](evidencias/triagem.jsonl) · [Extensão binária](evidencias/triagem-original.jsonl)

## Medição

Os pares usam duas cópias idênticas de `fbe8957` e uma da candidata. O controle em cada rodada é a média das duas cópias. A magnitude do A/A é a diferença entre essas cópias dividida pelo mesmo controle. A régua de cada cenário é a mediana dos três A/A, comparada à mediana dos três deltas. Um delta positivo representa melhora.

No Node, cada tomada simula 25 segundos e alterna blocos de 12 passos entre os três mundos na CPU 18. A medição começa após os primeiros 120 passos de cada mundo. Na janela X11 do Chromium, cada rodada alterna a ordem dos controles ao redor da candidata. O perfil A usa RTX nas CPUs 4–11 e o B usa SwiftShader nas CPUs 20–27. Ambos aplicam CPU 4×. O Node que pilota o Chromium roda na CPU 28. As duas pistas usam 1.000 bolinhas, com Maratona sem queda em DPR 1 e Tudo Caro com cortes em DPR 2, cada uma nos dois modos do Worker.

| Pista | Tempo médio de A e B (ms) | Redução média / A/A | Redução p50 / A/A | Redução p95 / A/A |
|---|---:|---:|---:|---:|
| Maratona | 10,08 → 9,52 | 5,38% / 0,40% | 4,80% / 1,25% | 0,86% / 3,30% |
| Tudo Caro | 13,22 → 13,04 | 1,36% / 2,33% | 3,62% / 0,98% | −5,88% / 8,17% |

Todas as assinaturas dos três mundos coincidiram em cada tomada. [Pares Node](evidencias/ganho-node.jsonl) · [Cálculos](evidencias/resumo-node.jsonl)

### Janela do Chromium

Cada tomada tem 8,5 s de coleta e a janela com quedas aguarda pelo menos dois cortes. A duração efetiva, os passos concluídos e os cortes entram no registro bruto.

| Perfil | Pista | Worker | Aumento de FPS / A/A | Redução de p95 / A/A |
|---|---|---|---:|---:|
| RTX | Maratona | Desligado | −2,44% / 2,58% | −0,07% / 4,87% |
| RTX | Maratona | Ligado | +4,56% / 6,17% | +0,74% / 10,92% |
| RTX | Tudo Caro | Desligado | −12,72% / 13,75% | **−18,33% / 6,78%** |
| RTX | Tudo Caro | Ligado | −22,92% / 40,27% | −21,87% / 31,39% |
| SwiftShader | Maratona | Desligado | −3,50% / 4,70% | −12,29% / 24,67% |
| SwiftShader | Maratona | Ligado | +1,34% / 10,04% | +0,07% / 22,89% |
| SwiftShader | Tudo Caro | Desligado | −4,10% / 4,78% | −4,06% / 13,55% |
| SwiftShader | Tudo Caro | Ligado | +1,21% / 8,26% | **+15,98% / 4,07%** |

Em Tudo Caro na RTX sem Worker, os controles fizeram três ou quatro cortes na janela. Recortar todas as tomadas até o passo 62 preserva exatamente três cortes por tomada. Nesse recorte, o p95 aumenta 28,03% com A/A de 17,76%. [Tomadas RTX](evidencias/janela-a.jsonl.gz) · [Tomadas SwiftShader](evidencias/janela-b.jsonl.gz) · [Cálculos](evidencias/resumo-janela.jsonl) · [Recorte comum](evidencias/resumo-janela-comum.jsonl)

O reteste isolado de três pares mede p95 8,01% maior, com A/A de 11,34%. A fusão das duas séries de seis pares mede p95 8,69% maior, com A/A de 9,06%. Recortar os seis pares ao passo 62 mede p95 9,39% maior, com A/A de 14,51%. A carga de um minuto variou de 15,98 a 23,45 na primeira série e de 9,23 a 11,58 no reteste. A primeira série ultrapassa a régua e a medição adicional coloca a diferença dentro da variação observada. [Tomadas do reteste](evidencias/janela-a-reteste.jsonl.gz) · [Cálculos do reteste](evidencias/resumo-janela-a-reteste.jsonl) · [Seis pares](evidencias/resumo-janela-a-tudo-seis-pares.jsonl) · [Seis pares com o mesmo recorte](evidencias/resumo-janela-a-comum-seis-pares.jsonl)

## Física e imagem

A versão otimizada repete as 44 assinaturas e os resumos periódicos de `a174470` na CPU 18, com o conferidor no Node. O porte sobre a v2.9 repete as mesmas 44 referências quando o conferidor roda num Worker do Node. Nas tomadas do Testar com Worker no Chromium, a assinatura vem do próprio Worker do jogo. [Otimizada](evidencias/fisica-otimizada.log) · [Porte v2.9](evidencias/fisica-v29-worker.log) · [Hashes das referências](evidencias/referencias-a174470-sha256.txt)

A comparação contra a v2.9 passa em cada raster, na RTX e no SwiftShader. Nos seis cortes, são três cortes seguindo uma bolinha e três com câmera parada em cada pista e DPR. A conferência compara a posição e o zoom que chegaram a `desenharQuadro`, além das poses, das assinaturas e dos hashes RGBA. O teste revalida a candidata contra as tomadas de `a174470` da F85, cujos controles A/A já estão gravados. Nas aberturas da F73, cada hash pertence ao conjunto de variantes produzido pela v2.9. [Controles F85](evidencias/controles-f85-sha256.txt) · [Conferência de câmera](evidencias/conferencia-camera.jsonl) · [Conferência de fluxos](evidencias/conferencia-fluxos.jsonl)

| Fluxo | Quadros idênticos por raster, sem Worker | Quadros idênticos por raster, com Worker |
|---|---:|---:|
| F73 | 3.300 e 40 aberturas | 3.300 e 40 aberturas |
| Seis cortes, custos de 2 e 9 ms | 744 e 8 aberturas | 744 e 8 aberturas |
| Editor | 648 | 648 |
| R5 | 780 | 300 |
| Página lado a lado, custos de 2 e 9 ms | 512 | 512 |
| Recorte da página com câmera efetiva | 186 | |

A página `8e16ae4` recebe a alteração em `otimizado/` com `git apply -3 --directory=otimizado`. Os dois arquivos dessa pasta têm os mesmos blobs da otimizada `b47d3df`. As três revisões alteram 120 linhas de código cada. [Etapas](evidencias/etapas-provas.log) · [Contagem do diff](evidencias/linhas-alteradas.tsv)

## Recompilação do módulo

O [patch Rust](roteiros/rapier.patch) aplica à tag `v0.14.0` de `dimforge/rapier.js` (`112f688a019ba556f67b033e135153aabc10be06`). A rodada usa Rust 1.79.0, `wasm32-unknown-unknown`, as versões do `Cargo.lock`, `wasm-bindgen` 0.2.92 e Binaryen 112. O comando `npm run build-rust-2d` em `rapier-compat` roda o `wasm-opt -O4 --dce` da tag. [Hashes dos binários](evidencias/wasm-sha256.txt)

O [encaixe](roteiros/encaixar.mjs) confere os imports e exports do binário, troca o Wasm embutido no bundle ES existente e acrescenta a [ponte JS](roteiros/ponte.js). Ele recebe o bundle de origem, o arquivo Wasm, o bundle de destino e o arquivo da ponte, nessa ordem. Rode as cinco referências de `origin/bancada-2.9` com `conferir.mjs` após cada recompilação.

## Como repetir

A partir da raiz do fork, prepare a bancada e as árvores locais. Passe o SHA avaliado a cada roteiro.

```bash
export F86_TMP=$(mktemp -d /tmp/gude-f86.XXXXXX)
rot="$PWD/bancada/f86-ponte-fisica/roteiros"
cp "$rot/"*.sh "$rot/"*.mjs "$F86_TMP/"
mkdir -p "$F86_TMP"/{base,aa,finalista,arvore-v29,bancada-base,f79,f85}
for alvo in base aa; do git archive fbe8957 | tar -x -C "$F86_TMP/$alvo"; done
git archive b47d3df | tar -x -C "$F86_TMP/finalista"
git archive 1df7bee | tar -x -C "$F86_TMP/arvore-v29"
git archive origin/bancada-2.9 bancada | tar -x -C "$F86_TMP/bancada-base"
git archive origin/spike/f79-perfil-2.9:bancada/f79-perfil-2.9 -- '*.mjs' '*.sh' | tar -x -C "$F86_TMP/f79"
git archive origin/aud/f85-seis-cortes bancada/f85-seis-cortes/roteiros | tar -x -C "$F86_TMP/f85"
bash "$F86_TMP/f85/bancada/f85-seis-cortes/roteiros/preparar.sh" "$F86_TMP"
```

Rode as séries em sequência, uma por unidade. Passe `pares-node` com `bash "$F86_TMP/node-pares.sh" 25 3 finalista`, `pares-web` com `bash "$F86_TMP/ganho-web.sh" b47d3df` ou `provas` com `bash "$F86_TMP/provas.sh" b47d3df 8e16ae4` após o nome do roteiro da unidade. Guarde a saída de cada chamada.

```bash
systemd-run --user --unit=gude-f86-provas --collect \
  --working-directory="$PWD" --setenv="F86_TMP=$F86_TMP" \
  bash "$F86_TMP/unidade.sh" provas bash "$F86_TMP/provas.sh" b47d3df 8e16ae4
until ! systemctl --user is-active --quiet gude-f86-provas.service; do sleep 5; done
e="$F86_TMP/prova/f81/evidencias"
node "$F86_TMP/conferir-fluxos.mjs" "$e" "$F86_TMP/prova/f81" b47d3df 8e16ae4 "$F86_TMP/controles-seis"
node "$F86_TMP/conferir-camera.mjs" "$e" "$F86_TMP/controles-seis" --pagina
```
