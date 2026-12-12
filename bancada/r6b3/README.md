# R6b-3 · Cache de desenho, diagnóstico e Worker na v2.95

Base do Felps `b340a533a79563364de8735aaa85bf66395daf67`. Cada porte tem a base como primeiro pai. As refs publicadas estão no fork. [Refs conferidas](evidencias/refs.tsv) · [Diff stat](evidencias/diff-stat.txt) · [Sobreposição das fontes](evidencias/fontes-merge-tree.txt)

| PR | Ref | SHA | Porte |
| --- | --- | --- | --- |
| 13 | `v295/desenho-cache` | `ff749e5` | O PR vivo conflita em `desenho.js`. Os dois commits da v2.9 aplicaram limpo. O cache chama o pintor da v2.95 e inclui `jogo` na chave do cartão e da miniatura. |
| 16 | `v295/diagnostico-testar` | `ac0b1d2` | Cherry-pick limpo de `e3722c9`. Inclui os avisos, a recuperação de 3D em 2D e a invalidação de aberturas anteriores. |
| 17 | `v295/worker-testar-a4` | `6ff4580` | O PR vivo conflita em `externo.js`. A série até `6b9c0c9` aplicou limpa. O Worker recebe a pista montada com `jogo`. |

## Provas dirigidas

- O motor síncrono repetiu os 44 casos e as seis sondas. Os três portes têm blobs idênticos à base em física, montagem da pista e Rapier. A rodada síncrona executou uma vez o conjunto de blobs compartilhado. [Física](evidencias/fisica13.log) · [Identidade dos blobs](evidencias/identidade-fisica.tsv)
- Na janela Xvfb, Chromium 159 confirmou Canvas 2D e raster acelerados em `ANGLE (NVIDIA, Vulkan …)` na RTX 4090 Laptop. O controle em software confirmou SwiftShader e raster de Canvas em CPU. [RTX](evidencias/gpu.log)
- O PR 13 produziu hashes iguais à base nos dois controles repetidos de cartão e miniatura para cada versão. A mesma lista de blocos passou pelo cache na ordem 2.9, 2.95, 2.9, 2.95. O comprimento até a linha azul mudou de 136,5 para 710 px e os hashes mudaram junto. [RTX](evidencias/miniaturas-rtx.log) · [Software](evidencias/miniaturas-software.log)
- O PR 16 passou nos 14 diagnósticos, repetidos na base para confirmar a diferença esperada. Recomeçar durante a carga montou um mundo na candidata e dois na base. O teste induziu, entre outras falhas, Canvas ausente, contexto perdido, indisponibilidade de Wasm, falha de rede e falha de 3D. [Diagnósticos](evidencias/diagnosticos.log)
- O PR 17 passou nos cinco cenários de prazo. O reinício esperou 21 s simulados na fila do mesmo Worker. O silêncio em passo ou largada expirou em 20 s, preservou o aviso ao trocar o modo e recuperou o motor síncrono com Recomeçar. Os dois limites durante a abertura foram 60 s sem confirmação de início e 20 s entre início e pronto. [Prazos](evidencias/prazos-worker.log)

## Worker, peças e cortes

O A4 escolhido removeu os cortes do protocolo do produto. O Worker monta os colisores da pista, inclusive cada segmento das paredes da v2.95. O retrato envia os números e estados que o desenho usa. O lado da página religa canhão, funil e as duas pontas do portal por índice na pista local. A porteira cruza a fronteira como booleano. Os corpos e handles ficam no Worker.

Nos seis cortes, a fita injeta a ação sintética no Worker do produto. Quando a previsão atravessa um corte, o roteiro volta ao passo do marco, recria o mundo e repete as ações na ordem original. Essa reconstrução usa a pista e as opções da rodada, inclusive a divisão de cada parede em `partes`. A sonda da parede força previsão à frente e verifica o estado das três cápsulas após o retorno e o corte. [Adaptador dos cortes](roteiros/cortes.mjs) · [Sondas de janela](roteiros/janela.mjs)

## Merge-tree

Dos 55 pares das onze `v295/*`, 53 combinaram diretamente. As duas sobreposições em `externo.js` envolvem `diagnostico-testar` com `reuso-editor` e `worker-testar-a4`. Para os ensaios com diagnóstico e Worker, uma árvore temporária resolve o agendamento dos quadros, o cancelamento por rodada, os avisos e o retorno a 2D. [Merge-tree](evidencias/merge-tree.txt) · [Resolução da árvore de prova](roteiros/unir-diagnostico.py)
