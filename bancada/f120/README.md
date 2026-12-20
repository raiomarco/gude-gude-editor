# F120 · Produção das sombras do piso na v2.97

**Recomendação para a liderança.** Prosseguir com o recorte só à direita como candidato de investigação. A pista com 198 canhões separa dois custos. Mesmo com uma camada de nove milhões de pixels, a primeira cópia do piso custou 338 ms sem pedras, contra 15,84 s com 162 pedras na Tudo Caro. Tirar as pedras em controle e limitar o filtro por pedra na mesma pista confirmam a atribuição. A maior parte dessa espera pode ser evitada em princípio, mas o caminho mais agressivo erra a imagem.

| Prioridade | Caminho | Ganho e risco |
| --- | --- | --- |
| 1 | Cortar só à direita de cada pedra | Reduz o trabalho de rasterização, com sinal favorável do clique à leitura. Risco de diferenças de cobertura em outros rasters ou geometrias. Conservar a prova da camada inteira. |
| 2 | Em paralelo com a física, se o modo já for 3D | Janela grande no perfil testado. Ganho limitado à sobreposição real. Maior risco de integração, de mudança de raster e de efeitos de ciclo de vida. Sem protótipo nesta frente. |
| 3 | Reutilizar entre aberturas iguais | Ganho só em repetição. Já há reuso entre ladrilhos e ao recomeçar. Invalidação e retenção de memória desaconselham na abertura fria. |
| Descartar | Caixa local, agrupamento de contornos, reduzir a fonte | Os dois primeiros alteraram bytes da camada. A F119 já mostrou diferenças em tela na RTX ao recortar a cópia. |
| Descartar | Apenas antecipar no mesmo thread ou forçar leitura | Desloca a espera e pode piorar a abertura simples. |

## Onde se gasta o tempo

Base d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b. Em `desenho.js:602–662`, a caixa da pista ganha 1.400 unidades por lado e a escala do piso é `s = min(0,6, √(9.000.000/(w·h)))`. W e H são arredondados separadamente. Os dois canvases grandes têm as mesmas dimensões nestas pistas porque até a plataforma, limitada a 0,35, esbarra no teto de área. Cada um ocupa aproximadamente 36 MB de RGBA, antes de superfícies temporárias. A resolução dessas camadas é independente do DPR.

| Pista | W × H | Pisos / vértices | Segmentos de parede | Pedras / vértices | Pinos |
| --- | ---: | ---: | ---: | ---: | ---: |
| Tudo Caro | 3305 × 2723 | 1.050 / 17.124 | 24.909 | 162 / 7.776 | 2.070 |
| 198 canhões | 3000 × 3000 | 994 / 8.352 | 8.777 | 0 / 0 | 0 |
| Cima4 | 2571 × 3501 | 712 / 10.260 | 13.986 | 91 / 4.312 | 2.065 |

1. A sombra **da plataforma no cenário** tem um preenchimento e um contorno grosso, ambos borrados. A primeira cópia vai à tela em `desenho.js:853`.
2. Para a sombra **no piso**, o JS orienta os polígonos, constrói um caminho e recorta o canvas. Desenha todas as paredes de uma vez com pontas redondas, largura 24 e blur de 6s. Desloca meio vetor de sombra e traça todas outra vez com largura 10,6 e blur de 3s. Seguem um preenchimento independente por pedra e um único caminho de arcos para todos os pinos, ainda com blur de 3s. Em 198 canhões o último caminho é vazio. Os raios CSS do filtro são arredondados a duas casas em pixels da camada. Na Tudo Caro são 0,57 e 0,29 px.
3. O JS já enviou esses comandos quando `criarDesenho` retorna. No Chromium em software ainda há trabalho de rasterização e composição pendente. Consumir o canvas pela primeira vez em `desenho.js:1528` exige a fonte pronta. As cópias seguintes usam a mesma imagem. Não se pode atribuir todo o intervalo a uma função interna específica do Skia apenas com estes relógios.
4. Cada ladrilho tem 512 × 512 px úteis mais borda de quatro pixels por lado, total de 520 × 520. O limite de dois novos no nível desejado e a janela de 8 ms não incluem toda a cobertura substituta. O primeiro quadro de pista inteira da sonda de tempo usou quatro cópias do piso por pista, DPR 1. A fita de imagem controla o relógio e usa o enquadramento do Testar, que pode produzir outra contagem.

### Localização do trabalho adiado

Em `medir.log`, a sonda `operacoes` copia um pixel da fonte para um canvas auxiliar após cada comando. Os campos são índice da camada (0 plataforma, 1 piso), comando, filtro, ms da chamada e ms da cópia de sincronização. A leitura indireta força o trabalho acumulado e pode aumentar o custo, inclusive por manter uma referência ao resultado anterior. Não somar estas parcelas como se fossem o custo natural do quadro.

| SwiftShader 4×, ms | Plataforma fill / stroke | Clip | Paredes 1 / 2 | Pedras somadas | Pinos |
| --- | ---: | ---: | ---: | ---: | ---: |
| Tudo Caro | 1.238,7 / 1.436,9 | 0,1 | 564,1 / 459,4 | 23.899,4 | 173,0 |
| 198 canhões | 637,1 / 686,7 | 0,1 | 255,8 / 135,5 | 0 | 0,1 |
| Cima4 | 614,4 / 722,4 | 0,2 | 353,5 / 176,8 | 12.461,6 | 192,4 |

O `clip` sem desenho não mede o custo de aplicar a máscara. O caso das pedras concentra o tempo mesmo com poucos vértices por contorno. A prova de custo sem sincronizar a cada comando é a medição agrupada abaixo.

## Primeiro protótipo, descartado

`v297/sombras-limite` em 14ac380ee5a15abc890d9abae495fef2f3d9c9ba, filho direto da v2.97, 19 inserções e cinco exclusões. Antecipa o cálculo das caixas que já serviam aos ladrilhos. Para cada pedra, salva o estado e intersecta o recorte do piso com a caixa da pedra deslocada pela luz, ampliada 18 unidades mais quatro pixels em cada lado. Pinta a pedra e restaura o estado. Mantém coordenadas, ordem, transparência, filtros, dimensões, amostragem na cópia e sobreposição de sombras. A folga cobre seis desvios nominais do filtro mais a reserva para arredondamento e antialiasing. Não é uma garantia normativa sobre o suporte do filtro ou a precisão de cada backend. A prova verifica também os bytes da camada antes do zoom.

### Mesmo trabalho, outra tarefa

Sonda baseada na A23/F119 em Xvfb, Chrome for Testing 159.0.8154.6, SwiftShader com Canvas 2D e raster em software, 1280 × 720 CSS, DPR 1, câmera da pista inteira, 200 bolinhas na porteira. CPU CDP 4× antes de importar Rapier e durante **toda** a avaliação, inclusive o intervalo entre tarefas. A montagem da pista foi aquecida duas vezes. Sem os 30 passos de largada da F119 para observar a porteira. Um `getImageData` de um pixel da tela após o desenho força a conclusão da pintura. Esta leitura existe apenas na sonda de tempo. O total vai do começo de `criarDesenho` até essa leitura, sem incluir a física, e contém criação, intervalo, quadro e leitura. As cópias já estão dentro do quadro.

| Pista / condição | Criar | Intervalo | 1ª cópia piso | Demais | Total ms | load1 / MHz início → fim |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Tudo Caro / junto | 385,1 | 0,2 | 15.840,1 | 1,1 | 22.305,4 | 22,82 / 2995 → 18,69 / 2500 |
| Tudo Caro / anterior | 417,6 | 19.588,3 | 0 | 1,4 | 23.350,5 | 18,69 / 2500 → 18,48 / 3265 |
| 198 canhões / junto | 263,3 | 0,1 | 338,0 | 0,1 | 10.682,9 | 15,92 / 2900 → 16,16 / 2699 |
| 198 canhões / anterior | 275,1 | 1.605,8 | 0 | 0,7 | 10.763,4 | 16,16 / 2600 → 14,57 / 2700 |
| Cima4 / junto | 248,6 | 0,1 | 9.899,5 | 0,8 | 13.940,9 | 12,93 / 2466 → 12,36 / 2600 |
| Cima4 / anterior | 261,5 | 11.142,4 | 0,6 | 2,5 | 14.025,6 | 12,97 / 2700 → 14,08 / 2400 |

O intervalo é o tempo entre devolver o desenho pronto ao JS e entrar novamente por CDP, com o navegador livre para executar trabalho pendente. Contém também o custo da passagem por CDP. Com as duas etapas na mesma tarefa, a primeira cópia da **plataforma** consumiu outros 1.288,6 / 1.301,0 / 1.287,4 ms nas três pistas, respectivamente. Mudar a fronteira da tarefa deslocou a espera. Uma tomada por condição sob frequências diferentes não mede regressão ou ganho.

### O que a camada inteira revelou

Sonda independente, sem física e sem limitação CDP, em página nova por pista e perfil. Duas bases e um protótipo desenham na mesma página. Cada desenho novo é lido uma vez por inteiro por `getImageData`, sem `willReadFrequently`. Comparação direta dos quatro canais de todos os pixels e registro de SHA-256. A leitura é posterior ao envio dos comandos e inclui materialização e cópia para RAM. Uma quarta execução omite só a lista de pedras antes de preparar a camada. É um controle de atribuição, com imagem deliberadamente incompleta. O tempo de criação está separado nos logs.

| Camada / perfil | A / A (ms) | Caixa local (ms) | Sem pedras (ms) | Pixels fora de A | load1 / MHz início → fim |
| --- | ---: | ---: | ---: | ---: | --- |
| Tudo Caro SW | 6.984 / 6.426 | 425 | 528 | 7 | 20,08 / 2000 → 22,55 / 2200 |
| Cima4 SW | 3.827 / 4.014 | 243 | 268 | 9 | 24,35 / 2100 → 25,21 / 2699 |
| 198 canhões SW | 131 / 147 | 162 | — | 0 | 24,16 / 2600 → 24,16 / 2599 |
| Tudo Caro RTX | 665 / 597 | 225 | 75 | 0 | 23,90 / 2250 → 23,90 / 2100 |
| Cima4 RTX | 451 / 394 | 149 | 86 | 0 | 25,27 / 2000 → 25,81 / 2000 |
| 198 canhões RTX | 145 / 96 | 82 | — | 0 | 27,03 / 2000 → 27,03 / 2000 |

Na Tudo Caro o primeiro desvio da camada foi em (2670, 740), alfa 52 → 53. Na Cima4 foi em (1743, 561), 53 → 54. Os controles A/A coincidiram. Só inspecionar os quadros da fita pode deixar escapar erros esparsos, atenuados pela redução ou ocultos pelo restante do desenho. Por isso descarto a caixa local.

Em `origem.log` e `bordas.log`, intervenções só no laboratório variam o retângulo do filtro antes do preenchimento. A tabela mostra pixels diferentes na camada de software. Na última linha, o roteiro injeta no lugar do recorte um único caminho por sequência de caixas disjuntas com folga, preservando a ordem e iniciando nova sequência diante de possível sobreposição.

| Sonda | Tudo Caro | Cima4 |
| --- | ---: | ---: |
| Arredondar para fora a pixels inteiros ou iniciar em múltiplos de 64, 256 ou 512 | 7 | 9 |
| Preservar esquerda e topo, cortar direita e fundo | 0 | 3 |
| Faixa horizontal, largura inteira | 0 | 9 |
| Faixa vertical, altura inteira | 7 | 9 |
| Cortar só embaixo | 0 | 3 |
| Cortar só à direita | 0 | 0 |
| Agrupar contornos disjuntos | 1.661 | 600 |

A equivalência geométrica não bastou para reproduzir a cobertura do rasterizador. Não atribuo a divergência a um detalhe específico da implementação. A origem e a dimensão vertical apareceram como variáveis relevantes.

### Segundo protótipo

`v297/sombras-direita`, 217e8843b86090269f930c20d17d7315f36babda, também 19 inserções e cinco exclusões diretamente na v2.97. Limita só o extremo direito da saída de cada filtro ao inteiro superior de (x máximo deslocado + 18 unidades − origem) × s, mais quatro pixels. As outras bordas ficam um pixel fora do canvas. Mantém todo o contexto do piso na esquerda, topo e fundo. Em cada iteração `save` e `restore` isolam o recorte adicional. O filtro dos pinos continua sob o recorte original do piso. A área evitada depende da posição das pedras. Uma pedra à direita quase não economiza.

| Camada / perfil | A / A (ms) | Só à direita (ms) | Sem pedras (ms) | Pixels fora de A | load1 / MHz início → fim |
| --- | ---: | ---: | ---: | ---: | --- |
| Tudo Caro SW | 5.365 / 8.498 | 5.175 | 481 | 0 | 22,91 / 2600 → 26,55 / 2400 |
| Cima4 SW | 5.197 / 4.461 | 2.251 | 230 | 0 | 25,15 / 2200 → 27,88 / 2700 |
| 198 canhões SW | 164 / 162 | 154 | — | 0 | 27,88 / 2600 → 27,17 / 2400 |
| Tudo Caro RTX | 704 / 599 | 380 | 74 | 0 | 26,60 / 2000 → 26,60 / 2300 |
| Cima4 RTX | 463 / 366 | 259 | 90 | 0 | 29,75 / 2000 → 33,22 / 2100 |
| 198 canhões RTX | 137 / 97 | 68 | — | 0 | 32,40 / 2100 → 32,40 / 2000 |

Na sonda 4× de quadro inteiro, a caixa local reduziu a primeira cópia do piso para 1.626,3 ms na Tudo Caro e 807,2 ms na Cima4. Incluindo preparação e leitura, foram 8.682,6 e 5.562,1 ms, respectivamente. Em 198 canhões foram 685,5 e 15.770,2 ms. Os valores de load1 e MHz para essas três tomadas constam em `limite.log`. Essa sonda e a comparação da camada inteira usam janelas de tempo diferentes.

O controle sem pedras estima a ordem de grandeza do custo restante de paredes, pinos, preparação do bitmap e leitura. Não constitui limite teórico. Em 198 canhões o laço alterado não executa, portanto a variação ali não é ganho do patch. Frequências, carga e ordem de aquecimento variam. Comparar cada protótipo com seus próprios controles na mesma série.

## O que esconder e quando

`editor.js:477–496` reanalisa e copia a definição. `externo.js:203–226` a monta e inicia `recomecar`. Há um `await` para buscar/inicializar Rapier na primeira carga. Com Rapier pronto, `montarSimulacaoDoTeste` chama `criarSimulacao` de forma síncrona. Enquanto falta a simulação, o rAF desenha a pista simples. O primeiro rAF com simulação só chama `criarDesenho` se o modo for 3D. O modo inicial é simples e o modo persiste ao sair. Recomeçar normalmente já preserva o desenho. Sair descarta a pista e o desenho. Uma geração da arte pode provocar nova preparação.

* Chamar `criarDesenho` logo no clique, em uma microtarefa, em outro rAF ou em `setTimeout` no mesmo thread não cria paralelismo com a montagem síncrona da física. A passagem de tarefa medida acima torna barata a cópia seguinte, mas o clique continua pagando a produção. Na primeira carga, em tese dá para sobrepor parte da transferência de Rapier se ela começar antes. Pode atrasar o aviso de carregamento e o acesso ao botão Voltar. Com Rapier quente não há essa janela de rede. Antecipar incondicionalmente ainda cobraria o custo de quem só usa 2D.
* Um Worker dedicado depois de `montarPista` pode receber os vetores estáticos, preparar um `OffscreenCanvas`, transferir um `ImageBitmap` e deixar o thread principal criar a simulação. A economia ideal para a camada é no máximo `min(tempo da camada, trabalho independente até o primeiro 3D)`, descontando inicialização, cópia de geometria, transferência, sincronização e contenção. Precisaria decidir o que fazer se a resposta chegar tarde sem mudar a abertura, descartar respostas de outro teste, invalidar por arte, visual e perda de contexto, liberar o bitmap e manter alternativa sem Worker. O raster e a amostragem do bitmap precisam de validação própria na RTX. Outra via seria o Worker da **física** e a mesma camada DOM no thread principal. Ele não faz parte desta base. Ambas merecem investigação separada. Não há aceleração de Worker medida aqui.
* O contexto de `camada` pede apenas `getContext("2d")`. A leitura de cor média em `desenho.js:415` usa outra textura. A de `guardarPistaToda` em 2015 força um pixel no pré-carregamento de ladrilhos de outro fluxo. O Testar não chama essa função. O contexto de leitura frequente da prova só recebe a cópia de conferência da tela. Não há leitura do piso no caminho a remover. Forçar uma tenderia a mover a espera e arriscaria mudar o backend.
* Um canvas só da região da câmera mudaria a origem ou a escala e exigiria cobrir a próxima câmera, o zoom, os ladrilhos substitutos e fotos de queda. Até recortar somente a fonte da cópia falhou na RTX na F119. O desenho estático já é compartilhado pelos ladrilhos, e as cópias posteriores custaram pouco. Cache entre testes exigiria identificar geometria e visual equivalentes e pagar memória enquanto o editor fica aberto. Não ajuda o primeiro uso frio.

### Clique até o primeiro quadro 3D

`clique.log` usa a interface da v2.97 em página nova. Abre Tudo Caro no editor por `abrirDefinicao`, seleciona 3D como num retorno do teste, fixa 200 bolinhas e a semente, espera o editor pintar e aciona `ed-testar.click()`. Carregamento de Rapier local e frio. Chrome em Xvfb, SwiftShader, DPR 1, CDP 4× ligado antes do clique. Instrumentação de parede em `externo.js`, relógio real, mesma câmera verificada. Uma leitura de um pixel da tela após as bandeiras garante que o quadro foi produzido. O próximo rAF é registrado à parte. A medida não inclui apresentação física no monitor nem tempo para uma pessoa selecionar 3D.

| Ordem | Clique até pista montada | Criar simulação | Preparar e pintar 3D até leitura | Clique até leitura | load1 / MHz início → fim |
| --- | ---: | ---: | ---: | ---: | --- |
| A base | 1,39 s | 30,54 s | 23,96 s | 57,54 s | 31,53 / 2200 → 28,39 / 2800 |
| B direita | 1,12 s | 26,50 s | 16,87 s | 45,68 s | 26,68 / 2700 → 22,04 / 3275 |
| B direita | 0,97 s | 29,31 s | 18,46 s | 49,68 s | 20,86 / 2800 → 24,26 / 3168 |
| A base | 1,29 s | 28,13 s | 32,18 s | 63,06 s | 23,76 / 2599 → 23,50 / 2799 |

O total também inclui carregamento, preparação da tela e agendamento. A redução apareceu no trecho de desenho e no total nas duas tomadas B. O sinal é promissor, mas não se deve atribuir toda a diferença ao patch. A variação entre os dois controles e as frequências são grandes. A física em si variou sem qualquer mudança no código dela. Em todas as tomadas a criação da simulação ocupou mais tempo que a primeira cópia do piso da sonda A23 na base. Existe janela potencial para um Worker, sem prova de que ele consiga aproveitá-la integralmente. Se a pessoa ficar no modo simples, o desenho 3D sequer entra no tempo do primeiro quadro.

## Prova de imagem

O roteiro reaproveita F119 em 4cac4e83 e F117b em 921b6424, incluindo a injeção determinística de disparo do canhão. A base é sempre d0b95eca e a candidata efetiva vem de `arvores.cores` no JSON inicial. Em cada caso, duas bases e a variante avançam em barreira. O servidor recebe RGBA integral por WebSocket, confere tamanho e SHA-256 e compara os três pares de buffers por igualdade de bytes. Cada registro `bytes` informa a diferença ou `null` para igualdade. A prova exige o mesmo estado, incluindo a câmera efetiva entregue a `desenharQuadro`, as poses, a física, os passos e a fração. O verificador cruza ainda as cópias registradas por quadro. Câmera e configurações são fixas por caso, incluindo relógio interno de 2 ou 9 ms para o orçamento dos ladrilhos.

São três pistas, 1280 × 720 CSS, DPR 1 e 2, SwiftShader em software e ANGLE/Vulkan na RTX 4090 Laptop com Canvas 2D e raster acelerados, janela Xvfb, Chrome 159.0.8154.6. 200 bolinhas em 198 canhões e 1.000 nas demais. Índice 0 em simples durante o carregamento, 1–3 na porteira 3D, 4–13 no zoom de 0,49 até 1,6 e de volta a 0,04 com disparo, 14 aproximação, 15–23 tremor e 24–28 queda. Primeiro corte seguindo uma bolinha, sem Worker. É triagem de investigação, sem a bateria completa de seis cortes com e sem Worker exigida antes de entrega externa.

As duas bases do recorte local coincidiram e a variante igualou ambas nos 336 quadros 3D e 12 aberturas a 2 ms. As diferenças na camada em software justificaram interromper a qualificação dessa variante. Não há pretensão de aceitar os desvios por precedente.

**Resultado do recorte só à direita.** Os 672 quadros 3D passaram por igualdade integral com pelo menos uma das bases, além das 24 aberturas simples. Foram 6.193.152.000 bytes de RGBA 3D por versão, 1.082 usos da camada no desenho da candidata e zero hashes exclusivos. Houve três quadros com variação A/A, todos no caso detalhado abaixo. Os demais coincidiram nas duas bases e na candidata. Não foi necessário recorrer à bateria de 300 controles.

| Ladrilhos pintados no primeiro 3D | 2 ms DPR 1 | 2 ms DPR 2 | 9 ms DPR 1 | 9 ms DPR 2 |
| --- | ---: | ---: | ---: | ---: |
| Tudo Caro | 4 | 6 | 4 | 4 |
| 198 canhões | 5 | 5 | 4 | 4 |
| Cima4 | 5 | 6 | 4 | 4 |

Contagem pelo ponto de uso da camada no primeiro quadro sem queda, nos dois rasters, com a mesma câmera e a mesma sequência de escalas por versão. Inclui os níveis substitutos.

Na RTX da variante direita a 2 ms, DPR 2, Tudo Caro, os índices 1, 2 e 3 já divergiram entre as duas bases em 39 pixels por quadro. O primeiro foi (1374, 621), de (66, 95, 142, 255) para (66, 95, 141, 255). A variante coincidiu com a segunda base em todos os bytes. Entraram mais três tomadas integrais da base. A distribuição dos hashes foi 3/1/1, 3/1/1 e 4/1. A variante usou o hash de frequência 1 da segunda tomada em cada um. A tabela completa de frequências por quadro e o hash da candidata estão em `dados/resumo.json`. O acervo de divergências guarda a primeira de cada trio sem perda.

## Reprodução

Ponto de partida para nova coleta no surge com Git completo e sem outra coleta desta frente em andamento. Os caminhos temporários devem estar livres. A auditoria contém os scripts da F119. A imagem usa o conteúdo Git dos commits e as sondas diretas usam worktrees limpas dos mesmos commits. Requer Node 26 com o Playwright Core do ambiente Codex, Python 3, jq, Xvfb, Vulkan NVIDIA e systemd de usuário. O instalador confere a versão e o SHA-256 do Chrome. O navegador roda em escopo de 4 GiB. A unidade confere load1 antes de iniciar e os lotes aguardam se a carga superar 60. Registro e remoção em carga.tsv sob flock. As sondas de bordas, de camada da direita e de clique usaram CPUs 24–27, as demais 16–23. Os MHz das tabelas são médias das CPUs da respectiva sonda. Os logs trazem os valores individuais. Houve simultaneidade entre a coleta de imagem e sondas em CPUs disjuntas.

Na cópia de `aud/f120`, executar uma etapa de cada vez, aguardando o OK no log de mesmo nome em `/tmp/gude-f120-dados`. Não misturar dados de outra rodada ao arquivar.

```bash
git worktree add --detach /tmp/gude-f120-base d0b95ec
git worktree add --detach /tmp/gude-f120-cand 14ac380e
git worktree add --detach /tmp/gude-f120-direita 217e8843
bash bancada/f120/unidade.sh preparar
bash bancada/f120/unidade.sh contar
bash bancada/f120/unidade.sh medir
bash bancada/f120/unidade.sh limite
bash bancada/f120/unidade.sh camada
bash bancada/f120/unidade.sh origem
bash bancada/f120/unidade.sh bordas
bash bancada/f120/unidade.sh direita
bash bancada/f120/unidade.sh clique
bash bancada/f120/unidade.sh imagem 2
bash bancada/f120/unidade.sh imagem-direita
bash bancada/f120/unidade.sh arquivar
```

Para conferir a rodada arquivada, `node bancada/f120/conferir.mjs` reconstrói a síntese. `python3 -I bancada/f120/tempos.py` extrai as medições. A captura é ao vivo. Os arquivos preservam os hashes e as diferenças, sem duplicar os gigabytes de quadros iguais.

Nota de coleta. Durante a primeira matriz, editei o lançador enquanto uma unidade o executava. O shell registrou um erro de fim de arquivo ao voltar da etapa `imagem`, depois de os quatro perfis terem gravado os respectivos marcadores de conclusão. O encerramento liberou a linha de carga. Reexecutei a etapa com conferência dos marcadores, SHA, três provas e 87 registros primários de bytes por arquivo. O log preserva o erro e a revalidação. A auditoria final faz a conferência independente por quadro.
