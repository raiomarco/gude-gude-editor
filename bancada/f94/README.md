# F94 · Ciclo do Testar, índice de pisos e integração

Execução de 10/12/2026 no surge. Os recibos acumulam conforme as provas fecham. A promoção depende da bateria completa.

| Ref | Base imediata | Commit | Diff sobre a base |
| --- | --- | --- | --- |
| `v29/testar-ciclo-2` | `7097c4f` | `2723077` | 3 arquivos, +15/−5 |
| `v29/avisos-indice-2` | `706a8ba` | `3764bc8` | 1 arquivo, +5/−1 |
| `fix/otimizado-avisos-indice-2` | `bcaaab6` | `dab653f` | 1 arquivo, +5/−1 |
| `fix/otimizado-2.9-f91-f92` | `fbe8957` | `5962194` | 3 arquivos, +69/−10 |

O push inicial das quatro refs novas foi atômico e o `ls-remote` retornou os quatro SHAs. O upstream do Felps foi tratado como somente leitura.

O Testar zera as superfícies temporárias da rampa e os canvases dos turbos antes de soltar as referências. A fábrica de camadas do Simples mantém uma instância independente por tela e o Testar libera somente a sua. A rampa recria suas superfícies sob demanda. A mudança dos avisos calcula os limites de cada piso antes de criar a grade e conserva a ordem dos polígonos por célula.

| Prova inicial | Resultado |
| --- | --- |
| RTX em janela Xvfb, leitura de pixel após um `fill()` | ANGLE NVIDIA Vulkan 1.4.357, Canvas 2D e raster habilitados, RGBA [170, 85, 0, 255] |
| Avisos em `3764bc8` contra `a174470` | 60/60, inclusive caixa gigante no último piso |
| Avisos em `dab653f` contra `fbe8957` | 60/60, inclusive caixa gigante no último piso |

As provas dos avisos usaram o conferidor de F92 em `d3f2e6d`, que verifica ordem, contornos, objetos e medidas via `Object.is`. Os registros brutos ficam em `evidencias/`.

## Física e fluxo do Testar

A física passou 44/44 em `a174470`, `2723077`, `3764bc8`, `fbe8957` e `5962194`, comparada com os cinco arquivos de referência de `240b787`. A prova da candidata integrada e da sua base usou os mesmos 44 cenários e assinaturas.

O fluxo da F90b compara `2723077` com `a174470`. A fita mantém a primeira carga pendente, entra no Testar, volta ao editor e reentra, inclusive depois do prazo do aviso de 3D. Inclui Botão e Porta, Maratona e Longa, com o relógio fixado nos casos de 2 e 9 ms. A concordância inclui câmera efetiva, pose, estado e RGBA. O A/A repetiu todos os quadros.

| Raster | DPR 1 | DPR 2 |
| --- | ---: | ---: |
| RTX | 158/158 | 158/158 |
| SwiftShader | 158/158 | 158/158 |

A bancada do fluxo veio de `631428a` e `445e912`. A prova ampliou o controle para conjuntos por quadro e salvou hashes e câmeras em cada tomada.

## Superfícies liberadas na saída

Uma sonda abriu Cima1 no editor, materializou as duas camadas do Testar em Simples, mudou para 3D e centralizou no turbo. Mediu os próprios canvases antes e logo depois de clicar em Voltar, mantendo referências apenas para aferir as dimensões nessa tomada. A contagem representa a área das superfícies, em pixels.

| Superfícies da rampa, turbos e Simples | DPR 1, antes → depois | DPR 2, antes → depois |
| --- | ---: | ---: |
| v2.9 `a174470`, duas tomadas iguais | 3.339.732 → 3.339.732 | 3.401.065 → 3.401.065 |
| F90 `7097c4f` | 3.339.732 → 3.339.732 | 3.401.065 → 3.401.065 |
| F90b `2723077` | 3.339.732 → 0 | 3.401.065 → 0 |

RTX e SwiftShader deram os mesmos totais. Os três canvases temporários da rampa, as fases presentes dos turbos e os dois canvases do Simples foram a zero na saída. As duas camadas do editor conservaram as dimensões, e o RGBA da miniatura foi idêntico antes e depois de sair, entre as três revisões, dentro de cada perfil e DPR. A medição de heap e PSS após 30 ciclos é outra rodada.

## Checkpoints da candidata integrada

Contra `fbe8957`, a revisão `5962194` repetiu 56/56 checkpoints com e sem Worker. Foram 300 passos por caso, com igualdade exata de posições iniciais, IDs, posições ao longo da corrida e assinaturas. A sonda do caminho alternativo para a parede próxima fora da célula passou 1/1. A prova reutiliza os roteiros de `c7fc845` para montar o catálogo e executar os módulos de física das duas árvores.

## Arrasto do editor

A fita de `d3f2e6d` move o canhão indicado em Canhões Cruzados e Canhões 16. Rodou em quatro combinações de DPR e custo para cada pista, com dois controles por caso. O estado da edição, os avisos pintados, a matriz da câmera e os hashes RGBA foram iguais dentro de cada comparação.

| Comparação | RTX DPR 1 | RTX DPR 2 | SwiftShader DPR 1 | SwiftShader DPR 2 |
| --- | ---: | ---: | ---: | ---: |
| `3764bc8` contra `a174470` | 64/64 | 64/64 | 64/64 | 64/64 |
| `5962194` contra `fbe8957` | 64/64 | 64/64 | 64/64 | 64/64 |

O arrasto roda no editor e cobre 2 e 9 ms por DPR. A candidata integrada e `dab653f` têm o mesmo blob de `editor.js` (`cce8972`). A primeira rodada em software foi interrompida ao carregar o módulo em uma tomada da base. A rodada completa em um novo processo passou sem erros, sem nova tentativa de carregar módulos e com A/A exato.

## Seis cortes da F90b, posição às 22h43

Na RTX sem Worker, `2723077` passou em 744/744 quadros e 48 cortes combinando Maratona e Tudo Caro, DPR 1 e 2, 2 e 9 ms. Câmera, poses e física coincidiram em todos os quadros, incluindo o A/A.

Para a variante com Worker, a árvore transitória `1d422a8` incorpora a correção de ciclo em `5595e94`, a base com suporte a cortes no Worker usada pela bancada anterior. A árvore mantém o Worker de `5595e94` e recebe o ciclo de vida da F90b nos arquivos da revisão. Essa árvore serve apenas à prova.

Na RTX com Worker a 2 ms, as três primeiras combinações passaram em 279/279 quadros. Em Tudo Caro no DPR 2, o terceiro quadro de porteira apresentou três hashes RGBA com a mesma câmera, poses e física. O A/A inicial da base produziu `7c31f999…` e `9fa9a48e…`. A árvore candidata produziu `de71e468…`. As primeiras 30 tomadas extras completas da base produziram `7c31f999…` em todas as repetições desse quadro. O recibo parcial inclui os hashes completos. A unidade continua a coleta de base até observar a variante ou concluir as 300 tomadas.

## Resultado das 300 tomadas na base antiga, 11/12 às 00h31

A fita completa de Tudo Caro teve duas tomadas iniciais da base `5595e94` e 300 complementares. No terceiro quadro da porteira, os hashes da base tiveram frequências de 299, 1, 1 e 1 em 302 tomadas. Nenhuma produziu o SHA-256 `de71e468a25ec026e15f09c761b59654951e4193e231f3cf0920129ab853c41c` da árvore `1d422a8`. Esse foi o único quadro da candidata fora do conjunto para a combinação. Câmera efetiva, estados e poses coincidiram. O índice 3 no resumo F85 conta a abertura como índice 0.

A coleta da base antiga foi encerrada. A rechecagem solicitada pela liderança usa o Worker atual `6b9c0c9` antes da conclusão da F90b. A promoção segue condicionada às provas completas.

## Rechecagem com o Worker atual, 11/12 às 00h36

A primeira prova com Worker usou `5595e94` porque a bateria F92 em `d3f2e6d` compara as árvores a partir dessa revisão. Ela traz a operação de corte no próprio Worker. A árvore `1d422a8` aplica a F90b sobre `5595e94`. O merge exige adaptação em `externo.js` para manter a suspensão do quadro e o fechamento do motor com Worker. Os dois módulos do Worker têm os mesmos blobs de `5595e94` antes e depois da aplicação da F90b.

A revisão atual do PR do Worker é `6b9c0c9`. A árvore transitória `1dc6d50` aplica a mesma F90b sobre ela. A fita da rechecagem serve os módulos dos dois lados com o mesmo acionador de cortes da F89, na adaptação A4 de `e6f7f4b`. Os módulos do Worker de `6b9c0c9` são idênticos aos da árvore `1dc6d50` no Git.

Na RTX com Worker a 2 ms, a rechecagem fechou **372/372 quadros e 24 cortes** em Maratona e Tudo Caro, DPR 1 e 2. O A/A foi exato, e a candidata repetiu integralmente a base. No caso de Tudo Caro em DPR 2, os 93 quadros passaram. O terceiro quadro da porteira teve o hash `7c31f999fc3bbebfba56ab484ebda49378233ddcb1b74c6b482416adf81808e8` nas duas tomadas da base e na candidata.

Para a branch `v29/testar-ciclo-2`, a prova direta é contra `a174470` no motor síncrono da v2.9. As árvores transitórias medem a compatibilidade com o Worker das respectivas revisões. A divergência observada pertence à integração com o Worker antigo. A rechecagem mede separadamente a integração com o Worker atual.

## Seis cortes da F90b concluídos na v2.9 e no Worker atual

A rodada que já estava em execução terminou em 11/12 às 00h55, depois da interrupção do turno. Os seis cortes da Maratona e de Tudo Caro passaram em DPR 1 e 2, a 2 e 9 ms, com A/A exato em todos os perfis da tabela. As tomadas do motor síncrono comparam `2723077` a `a174470`. As tomadas com Worker comparam `1dc6d50` a `6b9c0c9`, adicionando o mesmo acionador F89 a ambos os lados no servidor de teste.

| Raster | Motor síncrono | Worker atual |
| --- | ---: | ---: |
| RTX | 744/744 | 744/744 |
| Software | 744/744 | 744/744 |

A verificação das dimensões dos canvases está concluída. A rodada de heap e PSS após 30 ciclos, a bateria de cortes da F92b e a matriz integrada de imagem, R5 e seis cortes continuam pendentes. Em consequência, os backups da promoção ainda não foram criados e as refs públicas continuaram nos SHAs iniciais. Nenhuma versão nova foi conferida no Pages.

## Memória após 30 ciclos na RTX, 11/12

A medição fez 540 ciclos em 18 tomadas isoladas. São três rodadas por pista e revisão, com ordem rotativa, Chromium em janela Xvfb e Canvas 2D acelerado. Cada tomada usou um processo de Chromium novo. O PSS soma os processos do navegador. O heap e o PSS foram coletados antes e depois de Voltar no ciclo 30 após coleta de lixo pelo CDP. Medianas em MiB, com A/A expresso como a mediana e o máximo das diferenças absolutas entre tomadas da mesma revisão.

| Pista e medida | v2.9 a174470 | F90 7097c4f | F90b 2723077 | A/A v2.9 med./máx. | A/A F90 med./máx. |
| --- | ---: | ---: | ---: | ---: | ---: |
| Maratona, heap após sair | 49,11 | 17,37 | 17,31 | 3,22 / 4,63 | 0,11 / 0,11 |
| Maratona, PSS após sair | 623,24 | 538,33 | 539,06 | 126,02 / 130,15 | 51,23 / 59,49 |
| Maratona, PSS liberado ao sair | 12,01 | 92,92 | 86,74 | 5,42 / 10,65 | 7,32 / 8,72 |
| Longa, heap após sair | 44,65 | 13,22 | 13,22 | 6,88 / 6,95 | 6,94 / 6,94 |
| Longa, PSS após sair | 570,36 | 516,58 | 510,00 | 10,29 / 12,61 | 9,94 / 10,31 |
| Longa, PSS liberado ao sair | 6,45 | 54,29 | 52,32 | 3,79 / 4,18 | 2,80 / 5,59 |

Após sair, a mediana de área retida em canvases passou de 28.667.563 na v2.9 e 5.896.816 na F90 para 5.085.616 na F90b na Maratona. Na Longa, foram 24.535.861, 1.538.328 e 997.528 pixels. Contra a F90, as diferenças de heap e PSS ficaram dentro da variação A/A. Contra a v2.9, o heap após sair caiu nas duas pistas. Na Longa, a redução de PSS após sair superou a variação A/A da v2.9. Na Maratona, a diferença ficou dentro dessa variação. O PSS liberado dentro do mesmo processo foi maior nas duas pistas. Os dados brutos e o resumo incluem as medições dentro do Testar no ciclo 30 e todas as diferenças pareadas.

## Seis cortes da F92b na v2.9

A branch `3764bc8` passou 2.976/2.976 quadros e 192 cortes na Maratona e em Tudo Caro. A fita cobriu RTX e software, DPR 1 e 2, custo de 2 e 9 ms, com e sem Worker. A prova síncrona usou `a174470`. A prova com Worker partiu de `6b9c0c9`, comparando com a árvore transitória `bb2102e` (merge limpo com a F92b) e o mesmo acionador de cortes da F89 nos dois lados. Câmera efetiva, poses e física coincidiram em todos os quadros. A RTX sem Worker a 2 ms teve três quadros variáveis no A/A. A candidata reproduziu um hash observado na base em cada quadro.

## Seis cortes da F92b na otimizada

A branch `dab653f` contra `fbe8957` passou 2.976/2.976 quadros e 192 cortes na Maratona e em Tudo Caro, com RTX e software, DPR 1 e 2, custo de 2 e 9 ms, com e sem Worker. No caso Maratona com Worker, RTX DPR 2 e 2 ms, houve 30 tomadas extras completas da base. Cada hash da candidata apareceu no conjunto da base. Os JSONL arquivados preservam os hashes, as frequências, as câmeras e as assinaturas.

## Início da matriz integrada contra fbe8957

Na RTX, sem Worker e a 2 ms, a F73 passou as 40 aberturas e 3.300/3.300 quadros dos cinco tamanhos, com Maratona e Tudo Caro, com e sem cortes. As duas tomadas da base e a candidata apresentaram a mesma câmera efetiva, física e imagem por quadro. A R5 em DPR 1 passou 370/370 quadros nos 15 casos. O DPR 2 e os demais perfis seguem em execução. A candidata é `5962194`.

A série integrada na RTX sem Worker fechou 40 aberturas e 3.300/3.300 quadros para cada custo. A R5 fechou 370/370 quadros em cada combinação de DPR e custo. O caso F52 na Maratona em DPR 2 a 2 ms exigiu 30 tomadas extras da base e confirmou os hashes da candidata no conjunto.

A F73 em RTX fechou 160 aberturas e 13.200/13.200 quadros com a candidata integrada. São 40 aberturas e 3.300 quadros por combinação de Worker e custo, somando cinco tamanhos em DPR 1 e 2. A R5 com Worker confirmou o caso F52 da Maratona a 2 ms em DPR 2 no conjunto da base, com 30 tomadas extras. A última série R5 da RTX e as séries de software seguem na unidade de imagem.

A R5 terminou na RTX com 2.960/2.960 quadros nas oito combinações de Worker, DPR e custo. Em software, a primeira série da F73 sem Worker a 2 ms passou 40 aberturas e 3.300/3.300 quadros. Todos os estados, câmeras e hashes das tomadas desse perfil foram idênticos.

Em software sem Worker a 2 ms, a R5 fechou 740/740 quadros nos dois DPRs. A tentativa inicial do DPR 2 chegou à sonda antes de o módulo do Testar montar `window.f46`. O roteiro passou a aguardar o módulo, com uma nova tentativa limitada à navegação. A fita completa passou em seguida. A retomada pulou a F73 e a R5 DPR 1 já confirmadas para esse perfil.

Sem Worker, o software fechou as duas séries integradas. A F73 passou 80 aberturas e 6.600/6.600 quadros e a R5 passou 1.480/1.480 quadros nos dois DPRs e nos dois custos. Todos os A/A foram exatos nesse subconjunto.

Em software com Worker a 2 ms, a F73 passou 40 aberturas e 3.300/3.300 quadros e a R5 passou 740/740 quadros nos dois DPRs. O A/A foi exato. A última série de software com Worker a 9 ms está em execução.

## F73 e R5 da candidata integrada concluídas

A F73 teve 320 aberturas e 26.400/26.400 quadros com câmera efetiva, estado e RGBA conferidos para `5962194` contra `fbe8957`. Cada uma das oito combinações de raster, Worker e custo passou 40 aberturas e 3.300 quadros, cobrindo cinco tamanhos, Maratona e Tudo Caro, com e sem cortes e DPR 1 e 2. A grade de casos e as contagens batem com as referências de `c31d9cb`.

A R5 passou 5.920/5.920 quadros. Cada uma das 16 combinações de raster, Worker, custo e DPR passou 370 quadros em 15 casos. Os controles RTX para F52 que precisaram de 30 tomadas extras constam nos JSONL e nos resumos por perfil. Todo o software ficou com A/A exato.

## Seis cortes da candidata integrada

A fita F85 passou 2.976/2.976 quadros e 192 cortes em `5962194` contra `fbe8957`, cobrindo os dois rasters, DPR 1 e 2, com e sem Worker, a 2 e 9 ms. Foram 30 tomadas extras de base no caso variável em RTX. A candidata repetiu um hash da base em todo quadro.

## Checkpoints visuais e fechamento da matriz integrada

A fita visual de checkpoint passou 1.856/1.856 quadros em 64 casos. Foram 32 casos e 928 quadros em cada raster, cobrindo Circuito Espacial, Maratona e Tudo Caro em DPR 1 e 2, com e sem Worker, a 2 e 9 ms. Câmera efetiva, poses e estado coincidiram. Em dois quadros na RTX, a candidata reproduziu um dos hashes das duas tomadas iniciais da base. A fita complementa os 56/56 checkpoints de física e os 300 passos por caso já assinados nos dois motores.

As provas com as mesmas revisões preservadas das etapas anteriores são física 44/44, arrasto 256/256 na candidata integrada e os 56 checkpoints de física com e sem Worker. A matriz F73, R5, cortes e checkpoints visuais está concluída.

## Promoção e publicação, 11/12 às 07h12

| Ref | SHA confirmado no fork |
| --- | --- |
| `otimizado-2.9-antes-f91f92` | `fbe895713ca1d4327ae7a0debdc2e9db6a1837b2` |
| `pages-2.9-antes-f91f92` | `a2ce0a85fc45f4f53d82c5c91149bb680553a528` |
| `otimizado-2.9` | `5962194110a50d59a8161118c8683b69fc7222bc` |
| `pages-2.9` | `760717b9694c11b7b8f00cbdf0aa2b7c4cb1dba1` |

Os backups foram publicados e conferidos antes das duas atualizações por fast-forward. A atualização do Pages é filha direta de `a2ce0a8`. O diff altera quatro arquivos, com +71/−11, e mantém os ganchos da demo. O README publicado cita `5962194`.

O GitHub registrou o build de `760717b` como concluído às 07h11min38s. Em seguida, a raiz do site, o README e os três scripts atualizados foram baixados da origem pública. Os cinco arquivos eram idênticos, byte a byte, ao commit publicado. Os SHA-256 ficam em `evidencias/pages-http.tsv`. [Pages](https://raiomarco.github.io/gude-gude-editor/) · [Deploy](https://github.com/raiomarco/gude-gude-editor/actions/runs/48761225521)
