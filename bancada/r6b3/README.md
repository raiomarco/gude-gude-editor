# R6b-3 · Cache de desenho, diagnóstico e Worker na v2.95

Base do Felps `b340a533a79563364de8735aaa85bf66395daf67`. Cada porte tem a base como primeiro pai. As refs publicadas estão no fork. [Refs conferidas](evidencias/refs.tsv) · [Diff stat](evidencias/diff-stat.txt) · [Sobreposição das fontes](evidencias/fontes-merge-tree.txt)

| PR | Ref | SHA | Porte |
| --- | --- | --- | --- |
| 13 | `v295/desenho-cache` | `ff749e5` | O PR vivo conflita em `desenho.js`. Os dois commits da v2.9 aplicaram limpo. O cache chama o pintor da v2.95 e inclui `jogo` na chave do cartão e da miniatura. |
| 16 | `v295/diagnostico-testar` | `ac0b1d2` | Cherry-pick limpo de `e3722c9`. Inclui os avisos, a recuperação de 3D em 2D e a invalidação de aberturas anteriores. |
| 17 | `v295/worker-testar-a4` | `6ff4580` | O PR vivo conflita em `externo.js`. A série até `6b9c0c9` aplicou limpa. O Worker recebe a pista montada com `jogo`. |

## Provas dirigidas

- Os motores síncrono e A4 repetiram 44/44 casos e 6/6 sondas cada. Os três portes têm blobs idênticos à base em física, montagem da pista e Rapier. A rodada síncrona executou uma vez o conjunto de blobs compartilhado. [Síncrono](evidencias/fisica13.log) · [Worker](evidencias/fisica-worker.log) · [Identidade dos blobs](evidencias/identidade-fisica.tsv)
- As seis bandeiras da Maratona e Tudo Caro repetiram as posições de largada e 300 passos por bandeira. A comparação usa `Object.is` em cada estado, com e sem Worker. [Síncrono](evidencias/checkpoint-sincrono.log) · [Worker](evidencias/checkpoint-worker.log)
- Na janela Xvfb, Chromium 159 confirmou Canvas 2D e raster acelerados em `ANGLE (NVIDIA, Vulkan …)` na RTX 4090 Laptop. O controle em software confirmou SwiftShader e raster de Canvas em CPU. [RTX](evidencias/gpu.log)
- O PR 13 produziu hashes iguais à base nos dois controles repetidos de cartão e miniatura para cada versão. A mesma lista de blocos passou pelo cache na ordem 2.9, 2.95, 2.9, 2.95. O comprimento até a linha azul mudou de 136,5 para 710 px e os hashes mudaram junto. [RTX](evidencias/miniaturas-rtx.log) · [Software](evidencias/miniaturas-software.log)
- O PR 16 passou nos 14 diagnósticos, repetidos na base para confirmar a diferença esperada. Recomeçar durante a carga montou um mundo na candidata e dois na base. O teste induziu, entre outras falhas, Canvas ausente, contexto perdido, indisponibilidade de Wasm, falha de rede e falha de 3D. [Diagnósticos](evidencias/diagnosticos.log)
- O PR 17 passou nos cinco cenários de prazo. O reinício esperou 21 s simulados na fila do mesmo Worker. O silêncio em passo ou largada expirou em 20 s, preservou o aviso ao trocar o modo e recuperou o motor síncrono com Recomeçar. Os dois limites durante a abertura foram 60 s sem confirmação de início e 20 s entre início e pronto. [Prazos](evidencias/prazos-worker.log)

## Worker, peças e cortes

O A4 escolhido removeu os cortes do protocolo do produto. O Worker monta os colisores da pista, inclusive cada segmento das paredes da v2.95. O retrato envia os números e estados que o desenho usa. O lado da página religa canhão, funil e as duas pontas do portal por índice na pista local. A porteira cruza a fronteira como booleano. Os corpos e handles ficam no Worker.

Nos seis cortes, a fita injeta a ação sintética no Worker do produto. Quando a previsão atravessa um corte, o roteiro volta ao passo do marco, recria o mundo e repete as ações na ordem original. Essa reconstrução usa a pista e as opções da rodada, inclusive a divisão de cada parede em `partes`. A sonda da parede força previsão à frente e verifica o estado das três cápsulas após o retorno e o corte. [Adaptador dos cortes](roteiros/cortes.mjs) · [Sondas de janela](roteiros/janela.mjs)

## Merge-tree

Dos 55 pares das onze `v295/*`, 53 combinaram diretamente. As duas sobreposições em `externo.js` envolvem `diagnostico-testar` com `reuso-editor` e `worker-testar-a4`. Para os ensaios com diagnóstico e Worker, uma árvore temporária resolve o agendamento dos quadros, o cancelamento por rodada, os avisos e o retorno a 2D. [Merge-tree](evidencias/merge-tree.txt) · [Resolução da árvore de prova](roteiros/unir-diagnostico.py)


## Fitas de janela

| PR | R5 | Seis cortes |
| --- | ---: | ---: |
| 13 · Cache de desenho | 6.976/6.976 | 3.008/3.008 |
| 16 · Diagnóstico | 6.272/6.272 | 3.008/3.008 |
| 17 · Worker A4 | 6.848/6.848 | 4.512/4.512 |
| Total | 20.096/20.096 | 10.528/10.528 |

A verificação final leu os 16 perfis da R5 e os 16 perfis dos seis cortes. Os 30.624 quadros coincidiram em RGBA, câmera efetiva e estado. [Verificação](evidencias/verificacao.json) · [Resumo por porte](evidencias/resumo.json) · [Registro das etapas](evidencias/etapas.tsv)

No recorte RTX com DPR 2, 9 ms e Worker, o bumper devolveu a velocidade horizontal de −13,69 m/s no primeiro passo, a bolinha atravessou do azul 3 ao rosa 4 no sexto passo e as três cápsulas da parede passaram de ligadas a desligadas no corte com recuo. [Sondas](evidencias/r5-rtx-dpr2-9ms-w1.log)

A R5 e a F85 comparam RGBA, câmera efetiva e estado nos dois rasters, DPR 1 e 2, 2 e 9 ms. A base roda o motor síncrono e cada candidata alterna entre o motor síncrono e o Worker conforme o perfil. A fita da reabertura passa uma cópia nova da definição. Os controles RTX repetem pelo menos cinco aberturas e aplicam o conjunto de hashes da base em cada quadro.

As cenas diretas de portal, funil e troca de arte pulavam a atribuição das skins do Testar. A primeira rodada com Worker encontrou 13 diferenças ligadas a essa diferença de entrada. As fitas agora atribuem as mesmas skins dos dois lados. O reteste confirmou 92 quadros idênticos, incluindo os que divergiam. [Reteste](evidencias/r5-reteste-cores.log)

A pista adicional do A4 tem 200 bolinhas, portal em S, bumper da v2.95 e uma reta de 900 px. O primeiro preflight pediu 1.000 lugares em uma pista com capacidade de 352 na sonda. Com 200, a fita igualou os 94 quadros que incluem os seis cortes, no SwiftShader, DPR 1 e 2 ms. Os perfis da Maratona e Tudo Caro usam 1.000. [Seis cortes na pista v2.95](evidencias/seis-preflight-v295.log)

## Ganho em janela

Cinco pares por recorte. Os valores Base e Porte são medianas das tomadas. A diferença é a mediana dos deltas por par. A/A é a mediana das diferenças absolutas entre duas tomadas da base. [RTX](evidencias/ganho-rtx.log) · [SwiftShader](evidencias/ganho-software.log)

| Porte e operação | Raster | Base | Porte | Diferença pareada | A/A | Pares acima do A/A |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| PR 13 · Miniatura quente | RTX | 14,10 ms | 1,00 ms | −92,9% | 4,3% | 5/5 |
| PR 13 · Miniatura quente | SwiftShader | 45,50 ms | 0,60 ms | −98,7% | 6,4% | 5/5 |
| PR 13 · Preparo do 3D | RTX | 30,90 ms | 24,50 ms | −20,7% | 9,4% | 5/5 |
| PR 13 · Preparo do 3D | SwiftShader | 33,80 ms | 30,00 ms | −8,7% | 8,7% | 1/5 |
| PR 13 · Abertura do cartão | RTX | 99,40 ms | 65,60 ms | −25,3% | 13,3% | 4/5 |
| PR 13 · Abertura do cartão | SwiftShader | 107,20 ms | 65,00 ms | −44,4% | 8,4% | 5/5 |
| PR 17 · Maratona, perfil A | RTX | 33,53 FPS | 60,00 FPS | +78,9% | 2,3% | 5/5 |
| PR 17 · Maratona, perfil B | SwiftShader | 17,78 FPS | 38,14 FPS | +99,3% | 8,2% | 5/5 |

O preparo do 3D em software ficou dentro da variação do A/A. A miniatura e a abertura do cartão incluem a leitura em CPU para sincronizar o desenho. A abertura do cartão inclui a montagem. Para o FPS, ambos os perfis usaram 1.000 bolinhas, modo Simples, DPR 1 e desaceleração de CPU 4× via CDP no renderizador.

## Reprodução

Os roteiros partem de um checkout do fork com a base, os três portes e os commits de referência. A pasta de trabalho começa com `/tmp/gude-r6b3-`. Cada unidade usa o lock em `~/liderancas/carga.tsv.lock`, verifica a carga e libera sua linha ao sair. As janelas Chromium abrem em um Xvfb próprio, com limite de 4 GiB.

```bash
r=/caminho/para/auditoria/bancada/r6b3/roteiros
pasta=/tmp/gude-r6b3-repro
bash "$r/preparar.sh" "$pasta"
systemd-run --user --unit=gude-r6b3-repro-fisica --collect --working-directory="$PWD" \
  bash "$r/carga.sh" repro-fisica bash "$r/fisica.sh" "$pasta" worker
# Depois que a unidade acima terminar:
systemd-run --user --unit=gude-r6b3-repro-imagem --collect --working-directory="$PWD" \
  bash "$r/carga.sh" repro-imagem bash "$r/navegador.sh" "$pasta" seis-cortes rtx 1 2 1
```

Na janela, os parâmetros depois de `$pasta` são a fita, o raster, o DPR, o custo interno e o sinal de Worker. Os braços com Worker dos PRs 13 e 16 usam as árvores temporárias listadas nas evidências. [Commits e árvores](evidencias/arvores-prova.tsv) · [Roteiros](roteiros/)

### Intervalo da R5 na RTX

A primeira passagem local antecipava a próxima captura 3D assim que a anterior retornava. Em RTX, DPR 2, a Maratona com A4 produziu no quadro 11 um hash diferente em todos os três braços. Os estados e a câmera coincidiram. O primeiro grupo de controles síncronos sem intervalo repetiu outro hash. [Capturas parciais](evidencias/r5-rtx-dpr2-2ms-w1-controles-parciais.log) · [Sonda nos três braços](evidencias/r5-sonda-rtx.log)

O roteiro de referência (bancada da v2.95, `6b8e269:bancada/rodada-v2.9/pixels.mjs`) usa 200 ms de intervalo real entre capturas F52 na RTX. Esse intervalo também mudou o hash que a própria base produziu no quadro 11. O PR 17 repetiu o novo hash da base e os outros 65 quadros nesse reteste. A matriz final reaplica o intervalo de referência e mantém os custos internos de 2 e 9 ms. Os registros da tentativa sem intervalo ficam como diagnóstico associado ao roteiro. [Reteste com o intervalo prescrito](evidencias/r5-sonda-rtx-intervalo.log)

A execução encerrou as unidades, liberou a carga e limpou os temporários. O checkout principal voltou ao branch de entrada. [Conferência da limpeza](evidencias/limpeza.txt)
