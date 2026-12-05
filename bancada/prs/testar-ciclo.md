# O Testar solta o desenho e cancela os quadros ao voltar

## Candidata sobre a v2.7

A criação de `pr/testar-ciclo` depende das medições de reentrada e da prova visual.

Ao voltar do Testar, as duas sombras da Maratona ficavam com 18 milhões de pixels, além dos ladrilhos. O editor agora chama a mesma função que libera o desenho quando a corrida fecha a pista. O teste para de pedir quadros, solta o canvas da tela e cancela o relógio do aviso. Se abrir de novo antes dos 30 segundos, o aviso aparece pelo tempo que faltava.

Se voltar ao editor durante o primeiro download do Rapier, a abertura antiga deixa de inicializar a física ou montar um mundo. Se uma nova abertura estiver esperando pelo Rapier, ela usa o módulo que chegou. O navegador pode concluir o `import()` e uma instanciação que já começou. Em ambos os casos, a abertura antiga deixa de atualizar o teste ou de mostrar um erro depois de fechado.

## Bancada

A v2.7 de referência é `0741412`. A branch do spike parte de `40fba21` e conserva o cache 2D com reaproveitamento de montagem da versão otimizada. A comparação do rascunho usa a montagem e o desenho originais.

As medições usam 30 entradas e saídas por versão e pista, 200 bolinhas, vista inteira, 1280 × 720 e DPR 1. A Longa usa o campo público. Só na bancada, o campo do editor passa para 64.000 px para abrir a Maratona oficial inteira pelo botão Testar. A medição seleciona 3D em cada entrada para rearmar o aviso. A prova de reentrada rápida dispara Voltar e Testar na mesma tarefa do navegador.

O Chromium usa janela X11 via Xvfb, CPUs 28–31, ANGLE/Vulkan com a RTX 4090 Laptop e limite de 4 GiB conferido em `/proc` e no cgroup. O Node fica na CPU 21. A bateria anterior nas CPUs 4–11 coincidiu com a frente M3 e foi descartada para medidas de desempenho. As provas de pixels usam headless e relógio controlado.

O heap de JS é lido pelo CDP depois de coletar lixo. RSS e PSS somam os processos do navegador enumerados pelo CDP. A contagem inclui canvases fora do DOM, sem segurar referências fortes. A área em pixels descreve as superfícies e o tamanho da memória linear do Rapier vem do seu `WebAssembly.Memory`.

## Provas

O rascunho e o spike otimizado reproduziram as 43 referências do conferidor da `bancada-2.7`. São oito casos oficiais, nove extras, dez de estresse e dezesseis com queda. Os resumos periódicos e as assinaturas finais coincidiram em todos os casos. O SHA-256 das 43 linhas de igualdade foi `d2bde6014996d916654c49eb80ffa493f9d6e693471781dd0ba81b98aa15f3ce` nas duas árvores.

A sonda isolada no Node abriu e liberou 30 mundos da Maratona e 30 da Longa, com 200 bolinhas por mundo. A memória linear ficou em 5,94 MiB na Maratona e 10,50 MiB na Longa, antes e depois de liberar, nas amostras 1, 10, 20 e 30. O dossiê mede separadamente a retenção do desenho e a memória dos processos do Chromium.

## Combinação com as branches abertas

O ensaio reaplica cada branch local sobre `0741412` e compara sua árvore com a candidata usando `git merge-tree`. Dezesseis combinações ficaram limpas em Git, incluindo as três branches dos funis.

| Branch | Resultado |
| --- | --- |
| `pr/diagnostico-testar` | Conflito em `externo.js`. Retomar o tratamento de erros desse PR e usar o token também antes de inicializar o Rapier. |
| `pr/worker-testar` | Conflito em `externo.js`. O fechamento precisa continuar encerrando o Worker e invalidando o preparo no retorno. |
| `pr/reuso-editor` | Conflito em `externo.js`. Ao compor os dois, preservar o reaproveitamento da pista, como na branch do spike. |
| `pr/pas-rapidas` | Conflito em `fisica.js` ao reaplicar sobre a v2.7. |
| `pr/queda-ladrilhos` | Conflito em `desenho.js` ao reaplicar sobre a v2.7. |

## Reprodução

Com a branch local da proposta disponível, rode na branch do spike com Chromium, Xvfb, Node e Playwright. Se o módulo estiver fora do caminho padrão do Node, exporte seu caminho absoluto em `PLAYWRIGHT_MODULE`.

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
bancada/testar-ciclo/carga.sh --so-diagnostico "$ensaio/v27" "$ensaio/rascunho"
bancada/testar-ciclo/carga.sh --so-diagnostico "$ensaio/i4" .
for sufixo in '' -extra -estresse -queda; do
  bancada/testar-ciclo/carga.sh --node bancada/conferir.mjs comparar \
    "$ensaio/rascunho" "bancada/referencia-d2f2987${sufixo}.json"
done
bancada/testar-ciclo/carga.sh --node bancada/testar-ciclo/wasm.mjs "$ensaio/v27"
bancada/testar-ciclo/conflitos.sh
```
