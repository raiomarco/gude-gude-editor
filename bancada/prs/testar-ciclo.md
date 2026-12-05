# O Testar solta o desenho e cancela os quadros ao voltar

## Rascunho para o Felps

Branch local `pr/testar-ciclo`, commit `e09c23c6da2428e5d24ba4b1fb4f450d2d0d72b7`, filho direto de `0741412`. O commit é de Marco Antonio Leal Lobão.

Ao voltar do Testar, as duas sombras da Maratona ficavam com 18 milhões de pixels, além dos ladrilhos. O editor agora chama a mesma função que libera o desenho quando a corrida fecha a pista. O teste para de pedir quadros, solta o canvas da tela e cancela o relógio do aviso. Se abrir de novo antes dos 30 segundos, o aviso aparece pelo tempo que faltava.

Se voltar ao editor durante o primeiro download do Rapier, a abertura antiga deixa de inicializar a física ou montar um mundo. Se uma nova abertura estiver esperando pelo Rapier, ela usa o módulo que chegou. O navegador pode concluir o `import()` e uma instanciação que já começou. Em ambos os casos, a abertura antiga deixa de atualizar o teste ou de mostrar um erro depois de fechado.

## Bancada

A v2.7 de referência é `0741412`. A branch do spike parte de `40fba21` e conserva o cache 2D com reaproveitamento de montagem da versão otimizada. A comparação do rascunho usa a montagem e o desenho originais.

As medições usam 30 entradas e saídas por versão e pista, 200 bolinhas, vista inteira, 1280 × 720 e DPR 1. A Longa usa o campo público. Só na bancada, o campo do editor passa para 64.000 px para abrir a Maratona oficial inteira pelo botão Testar. A medição seleciona 3D em cada entrada para rearmar o aviso. A prova de reentrada rápida dispara Voltar e Testar na mesma tarefa do navegador.

O Chromium usa janela X11 via Xvfb, CPUs 28–31, ANGLE/Vulkan com a RTX 4090 Laptop e limite de 4 GiB conferido em `/proc` e no cgroup. O Node fica na CPU 21. As tomadas que coincidiram com a frente M3 foram descartadas. A bateria usada aqui começou após a liberação da GPU pela liderança. As provas de pixels usam Chromium headless, Canvas 2D em rasterização por software, semente fixa e relógio controlado, com a física parada no passo zero.

O heap de JS é lido pelo CDP depois de coletar lixo. RSS e PSS somam os processos do navegador enumerados pelo CDP. A contagem inclui canvases fora do DOM, sem segurar referências fortes. A área em pixels descreve as superfícies e o tamanho da memória linear do Rapier vem do seu `WebAssembly.Memory`.

## Memória e reentrada na v2.7

Amostras após sair do ciclo 30, com GC e dois quadros para voltar ao editor. A área de canvas é a soma das dimensões das superfícies vivas.

| Pista | Heap JS (MiB) | Canvases vivos/com área | Área de canvas (Mpx) | Sombras 3D (Mpx) | WASM (MiB) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Maratona | 48,56 → 15,32 | 62/60 → 19/18 | 28,67 → 5,90 | 18,00 → 0 | 5,94 → 5,94 |
| Longa | 49,55 → 18,28 | 36/34 → 17/16 | 26,10 → 3,10 | 18,00 → 0 | 10,50 → 10,50 |

Nas duas pistas, a v2.7 mantinha um timer do aviso ao sair. A candidata manteve zero. Os dois timers do recado do editor aparecem nos dois lados. Sair e entrar na mesma tarefa deixou dois callbacks do Testar executando no mesmo quadro e repetindo nos quadros seguintes. Na candidata, ficou um por quadro.

O RSS e o PSS variaram durante as rodadas. A tabela mostra dentro → fora no ciclo 30 de cada processo, em MiB.

| Pista | v2.7, RSS | Candidata, RSS | v2.7, PSS | Candidata, PSS |
| --- | ---: | ---: | ---: | ---: |
| Maratona | 751,25 → 748,35 | 852,17 → 777,75 | 323,47 → 320,02 | 354,41 → 280,01 |
| Longa | 584,07 → 566,57 | 680,37 → 625,32 | 266,73 → 249,21 | 402,50 → 347,39 |

O PSS caiu 74,40 MiB ao sair da Maratona na candidata e 55,11 MiB na Longa. Na v2.7, as quedas foram de 3,45 e 17,52 MiB. O PSS absoluto no fim da tomada da Longa foi maior na candidata, que também começou com PSS maior.

Tempos p50/p95 nos 29 ciclos seguintes ao primeiro, em ms. O tempo até o primeiro 3D inclui o clique, montagem, criação da simulação e desenho. A coluna do quadro mede o callback síncrono.

| Pista | Até o 3D, v2.7 → candidata | Callback do primeiro 3D, v2.7 → candidata | Clique Voltar, v2.7 → candidata |
| --- | ---: | ---: | ---: |
| Maratona | 10.079/12.469 → 9.503/11.656 | 418/542 → 362/522 | 4,1/5,8 → 4,8/8,4 |
| Longa | 8.891/11.135 → 6.801/9.330 | 590/725 → 450/588 | 5,2/8,9 → 5,2/8,1 |

As duas versões refazem o 3D ao entrar. Nesta tomada, o tempo de reentrada ficou menor nas duas pistas.

## No spike otimizado

Em `40fba21`, a reentrada rápida já executava um callback por quadro. O spike mantém um, cancela o timer do aviso e descarta o 3D. Em ambas as pistas, a memória linear ficou no mesmo patamar da v2.7. O cache de montagem e as camadas 2D reutilizadas pela I4 permanecem ativos.

| Pista | Heap JS fora no ciclo 30 (MiB) | Canvases com área fora | PSS ao sair no ciclo 30, I4 / spike (MiB) | Reentrada p50/p95 (ms) |
| --- | ---: | ---: | ---: | ---: |
| Maratona | 28,41 → 23,95 | 67 → 24 | 414,12 → 412,88 / 429,41 → 418,87 | 966/1.287 → 1.054/1.886 |
| Longa | 32,51 → 27,66 | 42 → 22 | 406,71 → 398,63 / 371,75 → 347,92 | 829/1.508 → 992/1.615 |

A rodada de 30 ciclos mostrou reentrada mais lenta sobre a I4. Em duas rodadas curtas da Maratona, com a ordem invertida na segunda, a mediana passou de 1.047 para 987 ms. Manter o canvas da tela alocado ou soltar só a referência ao desenho deu medianas de 962 e 938 ms, respectivamente. Na Longa, a repetição com ordem invertida passou de 918 para 826 ms de mediana. São 14 amostras aquecidas por variante. Os dois retestes inverteram a diferença observada na rodada de 30 ciclos.

## Saída durante a carga do Rapier

O servidor da bancada segurou a primeira resposta do módulo até depois de clicar em Voltar. A coluna de mundos conta quantas simulações foram montadas.

| Cenário | v2.7 | Candidata |
| --- | --- | --- |
| Voltar durante o download e ficar no editor | 1 inicialização, 0 mundos, 1,125 MiB lineares | 0 inicializações, 0 mundos, 0 MiB lineares |
| Voltar e abrir outro teste antes de baixar | 1 pedido, 1 inicialização e 2 mundos | 1 pedido, 1 inicialização e 1 mundo |
| Falha de rede depois de voltar | O callback antigo reabre o diagnóstico no painel fechado | O painel fechado fica sem diagnóstico pendente |
| Voltar com a instanciação já em andamento | 1 inicialização, 0 mundos | 1 inicialização, 0 mundos |

Na saída durante a instanciação, a memória linear ficou em 1,125 MiB nos dois casos. A próxima abertura reaproveitou o Rapier e montou um mundo.

## Provas

- **28 capturas exatas da v2.7.** São sete estados em cada pista e DPR 1 e 2. A sequência cobre física carregando, primeiro quadro 3D, 3D estabilizado, editor, primeiro quadro e 3D estabilizado na reentrada e uma nova reentrada depois de o aviso vencer. Cada par tem o mesmo PNG byte a byte.
- **Controle do Canvas acelerado em DPR 1.** Treze de catorze pares coincidiram. Após expirar o aviso, a Maratona gerou um resíduo de 104 pixels em uma região de 13 × 12 px. Duas cópias de `0741412` geraram exatamente o mesmo par de PNGs que a v2.7 e a candidata nessa captura. A repetição A/B gerou o mesmo par.
- **Cinco diagnósticos iguais** com o painel ativo, incluindo falta de WebAssembly, falha de rede, montagem, inicialização transitória com Recomeçar e erro ao desenhar o 3D. A mensagem, o modo e a volta ao editor coincidiram.
O rascunho e o spike otimizado reproduziram as 43 referências do conferidor da `bancada-2.7`. São oito casos oficiais, nove extras, dez de estresse e dezesseis com queda. Os resumos periódicos e as assinaturas finais coincidiram em todos os casos. O SHA-256 das 43 linhas de igualdade foi `d2bde6014996d916654c49eb80ffa493f9d6e693471781dd0ba81b98aa15f3ce` nas duas árvores.

A sonda isolada no Node abriu e liberou 30 mundos da Maratona e 30 da Longa, com 200 bolinhas por mundo. A memória linear ficou em 5,94 MiB na Maratona e 10,50 MiB na Longa, antes e depois de liberar, nas amostras 1, 10, 20 e 30. O dossiê mede separadamente a retenção do desenho e a memória dos processos do Chromium.

[Amostras, hashes e assinaturas das provas](testar-ciclo-resultados.json.gz)

## Combinação com as branches abertas

O ensaio reaplica cada branch local sobre `0741412` e compara sua árvore com a candidata usando `git merge-tree`. Quinze das vinte combinações locais ficaram limpas em Git, incluindo as três branches dos funis.

| Branch | Resultado |
| --- | --- |
| `pr/diagnostico-testar` | Conflito em `externo.js`. Retomar o tratamento de erros desse PR e usar o token também antes de inicializar o Rapier. |
| `pr/worker-testar` | Conflito em `externo.js`. O fechamento precisa continuar encerrando o Worker e invalidando o preparo no retorno. |
| `pr/reuso-editor` | Conflito em `externo.js`. Ao compor os dois, preservar o reaproveitamento da pista, como na branch do spike. |
| `pr/pas-rapidas` | Conflito em `fisica.js` ao reaplicar sobre a v2.7. |
| `pr/queda-ladrilhos` | Conflito em `desenho.js` ao reaplicar sobre a v2.7. |

## Reprodução

Rode na branch do spike com Chromium, Xvfb, Node e Playwright. Se o módulo estiver fora do caminho padrão do Node, exporte seu caminho absoluto em `PLAYWRIGHT_MODULE`.

```bash
ensaio=$(mktemp -d)
mkdir "$ensaio/v27" "$ensaio/rascunho" "$ensaio/i4"
git archive 0741412 | tar -x -C "$ensaio/v27"
git archive pr/testar-ciclo | tar -x -C "$ensaio/rascunho"
git archive 40fba21 | tar -x -C "$ensaio/i4"
bancada/testar-ciclo/carga.sh "$ensaio/v27" "$ensaio/rascunho"
bancada/testar-ciclo/carga.sh "$ensaio/i4" .
for dpr in 1 2; do
  bancada/testar-ciclo/carga.sh --pixels --dpr "$dpr" "$ensaio/v27" "$ensaio/rascunho"
  bancada/testar-ciclo/carga.sh --pixels --dpr "$dpr" "$ensaio/i4" .
done
# Controle acelerado: emite os hashes dos dois lados e sinaliza o resíduo da v2.7.
bancada/testar-ciclo/carga.sh --pixels --pixels-gpu --pistas maratona "$ensaio/v27" "$ensaio/v27"
bancada/testar-ciclo/carga.sh --pixels --pixels-canvas --pistas longa "$ensaio/i4" .
bancada/testar-ciclo/carga.sh --so-diagnostico "$ensaio/v27" "$ensaio/rascunho"
bancada/testar-ciclo/carga.sh --so-diagnostico "$ensaio/i4" .
for sufixo in '' -extra -estresse -queda; do
  bancada/testar-ciclo/carga.sh --node bancada/conferir.mjs comparar \
    "$ensaio/rascunho" "bancada/referencia-d2f2987${sufixo}.json"
done
bancada/testar-ciclo/carga.sh --node bancada/testar-ciclo/wasm.mjs "$ensaio/v27"
bancada/testar-ciclo/conflitos.sh
```
