# F130 · O contorno da máscara do chão na RTX

**Reprodução exata da F123 na v2.97 com uma intervenção de diagnóstico.** Em Cima4, separar o preenchimento do contorno da máscara preta do chão basta para obter os três quadros históricos. O caso mínimo também reproduz os dois hashes da máscara mudando só o momento do contorno. Ainda falta identificar o que provocou essa separação espontaneamente no Chromium.

## Onde nasce a diferença

Na v2.97 d0b95ec, desenho.js, desenharRampa cria uma máscara de 520 × 520 em camadaDoChao (linhas 372–377). encherPiso (581–585) fecha 492 polígonos, pinta preto e contorna o mesmo caminho com junção e ponta redondas. A matriz do ladrilho −8|−1|0 é (1/256, 0, 0, 1/256, 516, 4). A linha de 24 unidades mede apenas 0,09375 pixel. A rampa recebe a máscara por destination-in. A seguir o ladrilho recebe a rampa por multiply. As sombras das pedras já entraram na operação 44, antes da cópia da rampa na 45.

Na [sexta captura](dados/captura-6.jsonl) da série que reteve as três superfícies, a F123 com 13 fatias reproduziu os três quadros exclusivos. A sonda guardou os canvases depois do uso e leu os bytes só depois dos três quadros. Os outros três ladrilhos e a camada das pontas coincidiram. Ao repintar o mesmo ladrilho na mesma página com o mesmo desenho, voltaram os três hashes comuns de máscara, rampa e ladrilho. A [sonda anterior](dados/foto.jsonl) já havia reproduzido a ocorrência sem reter as superfícies. A F128 conferiu as duas sombras nessa mesma variante.

| Superfície | Comum | F123 | Pixels RGBA diferentes | Máximo por canal |
|---|---|---|---:|---:|
| Máscara | 7f4c6c30 | 7785af5d | 1.046 | 64 |
| Rampa | 75ab02d3 | 0547033e | 1.046 | 64 |
| Pontas | bcb77f8b | bcb77f8b | 0 | 0 |
| Ladrilho | 02caf931 | 17075dac | 1.005 | 36 |
| Quadro 1 | e1706a8f | a9888de7 | 19.166 | 18 |
| Quadro 2 | d0b0e615 | 20e05bc0 | 19.166 | 18 |
| Quadro 3 | b4f72f69 | a6b9cf80 | 19.166 | 18 |

Nas séries [máscara](dados/mascara.jsonl) e [geometria](dados/geometria.jsonl), todas as páginas usaram d0b95ec. Em ambos os grupos criei um destino descartável igual. No tratamento, entre fill e stroke, fiz nele drawImage da máscara original. Esse destino nunca entra na imagem. Todas as três intervenções deram os três hashes exclusivos, até no ID base. Os seis controles deram os comuns. A abertura, as câmeras efetivas e o estado conferiram. A prova compara os SHA-256 completos. Essa intervenção força o navegador a disponibilizar o preenchimento isolado. Não é uma tomada válida para o conjunto de aprovação.

## Redução a dois comandos

[minimo.mjs](minimo.mjs) usa apenas os [polígonos](pisos.json.gz), a transformação, o preenchimento e o traço. Não há Rapier, atlas, sombras, filtros, texturas ou cópia final para a tela. Em [30 repetições por condição](dados/minimo.jsonl), houve um único resultado por condição.

| Entre o preenchimento e o traço, salvo indicação | Máscara |
|---|---|
| Nada, microtarefa resolvida, criar outro contexto vazio | 7f4c6c30 |
| Copiar antes do par ou depois do par, inverter os dois comandos | 7f4c6c30 |
| Copiar no meio, ler um pixel, criar padrão a partir da máscara | 7785af5d |
| Passar para outra tarefa ou para requestAnimationFrame | 7785af5d |
| Contexto da máscara com willReadFrequently desde a criação | 3d9a3353 |
| Apenas preenchimento | 48aa8013 |

A divergência da máscara está toda no alfa. O comum só usa 0, 32, 64, 96, 127, 159, 191, 223 e 255. O alternativo contém, por exemplo, 60, 88 e 143. Isso é compatível com resolver a cobertura de oito amostras antes de compor a segunda operação. Dois traços com cobertura de 1/8 sobre as mesmas amostras podem cobrir juntos 1/8. Se a primeira cobertura já virou um alfa uniforme, a composição dá 1 − (7/8)², perto de 60/255. A quantização é evidência indireta. O CDP não expõe as amostras daquele passe.

A [varredura](dados/varrer.jsonl) de uma leitura após cada uma das 827 chamadas de pintura ou recorte **do próprio ladrilho** não encontrou 17075dac. O ponto sensível fica em outro contexto. A leitura também perturba a medição. Uma segunda leitura integral do alvo comum chegou a 44e6a82f com 48 pixels diferentes. A [cópia entre canvases](dados/foto.jsonl) depois da operação 769, antes do topo das paredes, reproduziu b46cf929 da [quinta captura da base](dados/captura-5.jsonl). A mesma técnica separa outras variantes e não se deve atribuir toda divergência à máscara.

## Ambiente

Chrome for Testing 159.0.8154.6 em Xvfb, sem headless, RTX 4090 Laptop, NVIDIA 620.85.2.0, ANGLE Vulkan 1.4.357. SystemInfo.getInfo confirmou GaneshVulkan, skia_graphite disabled_off, 2d_canvas e rasterization enabled. Os registros gpu e ambiente guardam o estado. Cima4 com 1.000 bolinhas, 1280 × 720, DPR 1, custo interno 9 ms, sem Worker. O relógio fixo cobre a porteira. Física e código do editor permaneceram intactos no Git.

Veja [reprodução e interpretação dos registros](REPRODUZIR.md) e [conferidor](conferir.mjs).

## Prova da composição

Pintei [só o preenchimento](dados/so-fill.gz) e [só o contorno](dados/so-stroke.gz) em canvases transparentes independentes. Chame seus alfas de F e S, de 0 a 255. Em cada pixel preto, calculei `round(F + S × (1 − F/255))`. **Os 270.400 pixels resultantes formam exatamente o SHA-256 7785af5d da máscara da F123.** O conferidor refaz a conta e verifica o hash. Nos 109 pixels em que F = S = 32 e o comum era 32, o resultado passou a 60. Em outros 66, F = S = 32 e o comum era 64. Eles também passaram a 60. A resolução separada perde a informação de quais amostras eram comuns aos dois comandos.

Nos [ensaios complementares](dados/alfas.jsonl), esperar 15 ms sem sair da execução síncrona manteve 7f4c6c30 em 10/10. Usar Path2D manteve o resultado comum quando síncrono e deu 7785af5d ao trocar de tarefa. createImageBitmap da máscara no intervalo também deu a variante em 10/10. Assim, o tempo decorrido sozinho não explica o efeito. O par de comandos da F123 é síncrono. Não foi demonstrado qual decisão interna do Ganesh ou do Chromium produziu o mesmo resultado espontaneamente. Para investigar isso, o próximo teste seria traçar a emissão dos comandos de raster e as resoluções de MSAA entre os dois desenhos da máscara, correlacionando cada tomada com os hashes.

## Regra de imagem

[300 tomadas adicionais](dados/base.jsonl) da v2.97 no mesmo caso, em 100 trios com contextos novos, no mesmo navegador. Variei a espera real de 0 a 300 ms antes de iniciar a avaliação da porteira. Não alterei o corpo de desenho além da instrumentação usual da bancada. Li os ladrilhos após o terceiro quadro. Abertura 7c8db75f e assinatura do estado com câmera 0dfd57b7 em todas as tomadas.

| Ladrilho | Quadro 1 | Quadro 2 | Quadro 3 | Tomadas |
|---|---|---|---|---:|
| 02caf931 | e1706a8f | d0b0e615 | b4f72f69 | 298 |
| 82378042 | 8c83381d | 3e58a63c | d746e854 | 2 |
| 17075dac | a9888de7 | 20e05bc0 | a6b9cf80 | 0 |

As duas ocorrências raras vieram com espera de 25 ms, nos índices 81 e 201. A série não separa espera, posição no trio e carga concorrente. A base já tinha mostrado essa variante na F128. A F123 continua reprovada, com 0/302 históricos e 0/300 aqui. Recomendo guardar tempo de preparação e posição no trio nas próximas provas e variar o início das páginas. Uma intervenção no meio do desenho não deve ampliar o conjunto aceito.

## É possível estabilizar?

**Existe uma recuperação específica para o caso medido.** Em [recuperar.js](recuperar.js), antes de aplicar a máscara à rampa, copiei a máscara para um auxiliar de leitura em CPU e contei os alfas fora dos nove níveis. Em caso suspeito, limpei a máscara acelerada e repeti uma vez o mesmo preenchimento e contorno sem a interrupção artificial. Na variante, 1.018 pixels saíam dos níveis. Nos outros 28 pixels diferentes, o alfa ainda pertencia ao conjunto comum. A repintura recuperou o hash integral, incluindo esses 28.

Nos seis trios recuperar-base e recuperar-fatias houve 12 controles e seis separações forçadas, das quais uma na própria F123 com 13 fatias. Todas as 18 páginas terminaram com os hashes comuns da máscara, rampa, ladrilho e três quadros. Isso é uma prova de conceito com falha injetada. Não mede a taxa de sucesso de uma repetição após falha espontânea.

**Recomendo manter a detecção na bancada.** A leitura de 1.081.600 bytes por máscara, duas vezes se houver repetição, pode sincronizar CPU e GPU. O tempo dessa operação não foi medido. Os níveis dependem de contexto, backend, escala e caminho. Outra falha pode ficar dentro dos nove níveis. A página não tem uma API Canvas 2D que obrigue a resolver os dois desenhos juntos nesse Chrome. beginLayer não estava exposto. Nenhuma flag controlável pela página foi demonstrada. O contexto em software para a máscara mudou 2.228 pixels do ladrilho na [sonda de fontes](dados/fontes.jsonl).

Para retomar a F123, testaria primeiro finalizar o trabalho adiantado antes do quadro e preparar a máscara numa tarefa dedicada com os dois comandos contíguos, medindo a necessidade de recuperação e o custo em todos os perfis. A contiguidade sozinha já falhou no código atual. Só uma nova bateria integral pode liberar a candidata.

## Limites para a F121 e o desenho tardio

A [sonda da F121](dados/f121.jsonl) usou a v2.97, Cima4 1920 × 1080, DPR 2, 2 ms, sem Worker. O delta histórico ocupa x = 2087…2645 e y = 177…1445 na tela física de 3840 × 2160, compatível com −6|0|0. Testei separações somente nesse ladrilho.

| Corte diagnóstico | Ladrilho | Primeiro quadro | Tomadas |
|---|---|---|---:|
| Nenhum | f076b86f | db9ffca15567 | 2 |
| Máscara entre fill e stroke | e17edd76 | cce6a99e99a0 | 2 |
| Antes do topo das paredes | 29996d07 | 4a85ca1e52de | 1 |
| Antes do traço de acabamento | f906b25e | 71abc9959ff1 | 1 |

Nenhum corte reproduziu os hashes 1d6af7dbb45b, bcd6f21d2357 e 2540bd95817d. O recorte da F121 segue bloqueado. Restam também os outros dez desvios, inclusive seis de Recomeçar em software que a F121 reproduziu no Worker sem recorte. Para esse ladrilho, o próximo teste é reter a máscara e a rampa da ocorrência e comparar o alfa antes de escolher os cortes. A Tudo Caro da revisão de desenho tardio tem outro perfil e diferenças em quadros distintos. Não testei aquela pista nem atribuo a ela o mecanismo da Cima4.
