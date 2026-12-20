# F119 · Recorte das sombras do piso na v2.97

**Recomendação para a liderança — arquivar o spike.** A guarda conservadora preserva a grade de amostragem, mas nunca abre nas três pistas. Um recorte mais abrangente falhou na RTX mesmo mantendo a mesma transformação matemática e deixando folga para o filtro. Nenhuma das duas opções justifica uma proposta ao upstream.

## O que o editor copia

Na base d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b, `camada` (desenho.js, 602) expande a caixa da pista em 1.400 unidades por lado. Em `preparar` (642) ela recebe as sombras do piso, das paredes, das pedras e dos pinos, já recortadas pelo contorno e borradas. O fator de pintura é `min(0,6, √(9.000.000/(w·h)))`. Cada dimensão física W e H é arredondada separadamente, com mínimo de um pixel. Portanto o retorno ao mundo usa w/W e h/H, que podem diferir entre si e do inverso daquele fator.

Em `desenharPlataforma` (1528), o retângulo de origem é o canvas inteiro. O destino em unidades da pista começa em (x0, y0) e mede w × h. É uma composição source-over, com suavização ligada, qualidade low e sem novo blur. O piso restante ou a foto de um bloco podem impor um clip. A sombra da plataforma sobre o cenário é outra imagem.

Em `pintarLadrilho` (1626), S = 2ᵏ e a matriz é [S, 0, 0, S, 4 − 512i, 4 − 512j]. O destino físico mede 520 × 520, incluindo quatro pixels de borda de cada lado. O zoom da câmera vezes o DPR influencia o nível k, inclusive os níveis substitutos. A cópia não usa diretamente o zoom CSS. No eixo horizontal, o ponto u da origem vai para

    X = 4 − 512i + S·x0 + u·S·w/W

Vale o análogo em Y. A janela contém toda a borda. O desenho direto passa janela nula e a foto de queda usa outra transformação e define soBloco. Ambos mantêm a chamada original.

| Pista | Camada W × H | w/W | h/H |
| --- | ---: | ---: | ---: |
| Tudo Caro | 3305 × 2723 | 10,470413 | 10,470070 |
| 198 canhões | 3000 × 3000 | 10,983333 | 10,983333 |
| Cima4 | 2571 × 3501 | 15,635376 | 15,638286 |

## Protótipos

A candidata 5cd839268c857e7e5d4b192a0b56a9d4b436ea9e exige S·w = W, S·h = H e translações inteiras. Os limites em 2²⁴ mantêm os extremos representáveis em precisão simples. A escala é uma potência de dois, portanto as divisões para voltar ao mundo são exatas. Subtrair a origem física da sombra dos limites do ladrilho dá uma janela inteira na fonte. Expandir dois pixels e limitar ao canvas preserva o suporte da filtragem local. Cada centro de pixel continua sobre o mesmo centro da origem. Sem interseção, source-over sem filtro não altera o destino. A guarda usa as invariantes do único chamador com janela e sem soBloco. Se outro chamador introduzir rotação, cisalhamento, filtros ou uma janela parcial, será necessário rever a guarda.

O experimento anterior, registrado em `fracionario.patch`, fixa a origem e divide as dimensões da fonte e do destino pela mesma potência de dois em cada eixo. Só corta extremos exatos em float32 e mantém folga de dois pixels da fonte mais dois do destino. Isso mantém a equação ideal, inclusive com largura ímpar dividida ao meio. A equivalência numérica do rasterizador não decorre dessa equação. O Chromium pode processar um sub-retângulo e a imagem completa por caminhos diferentes. Não foi isolado qual estágio interno causou o desvio.

## Protocolo

O roteiro deriva da F117b em 921b6424 e da F109b em cc29dde0, com Chromium 159.0.8154.6 verificado, Xvfb, ANGLE/Vulkan na RTX 4090 Laptop ou SwiftShader com canvas e raster em software. Cada navegador tem limite de 4 GiB. Duas páginas da base e uma da candidata avançam juntas, com relógio e semente fixos. Um servidor WebSocket local recebe os bytes RGBA integrais das três páginas, valida comprimento e SHA-256 e compara os buffers em pares antes de soltar a barreira de cada quadro. A prova exige o mesmo estado, incluindo câmera entregue ao desenho, passos, fração, poses e física. Em caso de variação A/A entram mais três bases. O acervo mantém a primeira divergência de cada trio em RGBA sem perda e as demais em registros com o primeiro pixel e as contagens.

Cada caso usa 1280 × 720 CSS e DPR 1 ou 2. Há 200 bolinhas em 198 canhões e 1.000 nas demais. O índice 0 é a abertura simples, excluída da contagem 3D. Os índices 1 a 3 são a porteira, 4 a 13 são o zoom de 0,49 a 1,6 e de volta a 0,04 com disparo, 14 é a aproximação, 15 a 23 cobrem o tremor e 24 a 28 a queda. O spike usa o primeiro corte seguindo uma bolinha, sem Worker. A bateria completa de seis cortes e a integração com Worker ficam fora desta triagem. A experiência fracionária usa custo interno de 2 ms, e a candidata usa 2 e 9 ms. A reprovação da experiência foi mantida. Não se tentou descartá-la por precedente nem obter 300 controles adicionais para revertê-la.

## Experiência fracionária rejeitada

Foram 336 comparações 3D a 2 ms. No SwiftShader as 168 coincidiram. Na RTX 80 das 168 ficaram fora das variantes observadas da base. Em cada DPR foram 27 quadros em 198 canhões e 13 na Tudo Caro. A guarda experimental entrou em 320 das 676 chamadas monitoradas nas três pistas e nos dois rasters. Em Cima4 ela nunca entrou. Os valores abaixo são o primeiro pixel diferente do primeiro quadro 3D, em coordenadas físicas a partir de zero. As duas bases coincidiram em todos esses pontos.

| RTX | DPR | (x, y) | Base RGBA | Experiência RGBA | Pixels diferentes |
| --- | ---: | --- | --- | --- | ---: |
| Tudo Caro | 1 | (392, 184) | 69, 90, 124, 255 | 69, 90, 125, 255 | 5 |
| Tudo Caro | 2 | (637, 217) | 74, 102, 144, 255 | 74, 102, 143, 255 | 851 |
| 198 canhões | 1 | (915, 91) | 81, 136, 202, 255 | 81, 136, 201, 255 | 157 |
| 198 canhões | 2 | (666, 1373) | 92, 111, 140, 255 | 93, 111, 140, 255 | 4 |

Em Cima4, RTX DPR 2, índice 6, o pixel (1874, 889) variou entre (101, 120, 152, 255) e (87, 106, 138, 255) nas duas bases. A experiência coincidiu byte a byte com a segunda. Foram cinco controles nesse caso. A ficha de cada quadro está nos registros `bytes`, com `aa`, `ac` e `bc` para os pares base/base, primeira base/candidata e segunda base/candidata.

## Resultado da candidata 1:1

As 672 comparações 3D passaram com A/A estável e zero diferença de bytes. Foram 24 casos, totalizando 6.193.152.000 bytes de RGBA por versão, além das 24 aberturas simples também idênticas. A candidata registrou 1.082 chamadas, todas com suavização ligada em low, **zero recortes**. Essa igualdade testa o retorno ao caminho original nas pistas e não demonstra ganho.

Para acionar o ramo novo, o roteiro usa uma camada de 3000 × 3000 com alfa variável e alto contraste, em uma caixa de 6000 × 6000 e S = 0,5. É uma geometria compatível com o limite de nove milhões de pixels. Em cada uma das oito configurações do navegador, comparou os bytes dos dois ladrilhos completos de 520 × 520 em seis posições. Foram 40 cópias recortadas e oito omissões fora da camada, todas idênticas à cópia inteira. O controle chama a função extraída do commit. Não simula uma quarta corrida nem garante outros navegadores.

## Dimensionamento, sem conclusão de velocidade

Tudo Caro, SwiftShader, DPR 1, Xvfb e janela 1280 × 720. Uma tomada por variante e por condição, sem mediana. A entrada da A23 usa 200 bolinhas, 30 passos e câmera da pista inteira. A limitação CDP 4× começa após a preparação da física. O intervalo do quadro cobre a chamada síncrona a `desenharQuadro`, sem forçar leitura de volta. O gancho cronometra cada `drawImage` dessa camada. A tabela mostra load1 e média dos MHz das CPUs 16 a 23 em torno da avaliação. Os valores individuais constam nos logs.

| Preparação | Versão | Quadro (ms) | Primeira cópia (ms) | load1 início → fim | MHz início → fim |
| --- | --- | ---: | ---: | --- | --- |
| Mesma tarefa JS | Base | 15.202,2 | 11.514,0 | 39,14 → 37,22 | 3.311 → 3.376 |
| Mesma tarefa JS | Fracionária | 18.499,1 | 14.510,7 | 36,41 → 36,22 | 3.268 → 2.999 |
| Mesma tarefa JS | 1:1 | 26.090,2 | 20.775,2 | 35,72 → 35,70 | 3.000 → 2.000 |
| Tarefa anterior | Base | 2.954,9 | 0,0 | 47,46 → 46,30 | 2.900 → 3.176 |
| Tarefa anterior | Fracionária | 2.946,0 | 0,0 | 44,98 → 45,06 | 3.230 → 2.950 |
| Tarefa anterior | 1:1 | 2.609,1 | 0,1 | 41,60 → 41,60 | 3.468 → 3.220 |

Em `junto.log`, criar o desenho e mostrar o primeiro quadro ocorrem na mesma avaliação, como na A23. A primeira chamada concentra o custo. As três seguintes levaram no máximo 0,1 ms cada. A experiência fracionária pede só metade da largura na primeira cópia, mas ela continua cara. A candidata 1:1 executa as mesmas quatro cópias integrais que a base. A frequência caiu até 2 GHz. Estes dados não permitem atribuir regressão ou ganho ao patch.

Em `tempo.log`, a preparação do desenho ocorre na tarefa anterior, antes da limitação 4×. O tempo pode migrar para fora do intervalo medido. Os valores 0,0 estão abaixo da resolução do relógio. A diferença é compatível com trabalho pendente de produção das sombras cobrado no primeiro uso. Para separar custos, o próximo teste seria medir a criação, a primeira leitura e a apresentação em conjunto, sob a mesma limitação, alternando apenas o ponto de sincronização.

## Reprodução local

Na raiz de aud/f119, `node bancada/f119/conferir.mjs` reconstrói os arquivos de diferenças da F117b, valida os SHA-256 e os primeiros pixels arquivados, cruza as fitas, os estados e os registros por quadro e produz o conteúdo de `dados/resumo.json`. A chave `arvores.cores` identifica a candidata efetiva no roteiro herdado. O campo legado `candidata` é apenas um argumento posicional. A experiência de SHA 99fe79f2 foi substituída no desenvolvimento. O patch reproduz sua árvore e o roteiro confere o identificador da árvore.

Para coletar outra vez no surge, use uma cópia descartável desta auditoria com o histórico completo e sem a pasta de resultados. Reserve os caminhos temporários abaixo. O ambiente precisa de Playwright Core do Codex, Node 26, Vulkan NVIDIA, Xvfb, Python 3, jq e systemd de usuário. Execute cada linha de unidade após o OK em `/tmp/gude-f119-dados/<etapa>.log`. O nome do serviço é `gude-f119-<etapa>`. O perfil usa as CPUs 16 a 23. As variantes da RTX podem mudar em nova coleta.

```bash
git worktree add --detach /tmp/gude-f119-base d0b95ec
git worktree add --detach /tmp/gude-f119-cand 5cd83926
bash bancada/f119/unidade.sh preparar
bash bancada/f119/unidade.sh geometria
bash bancada/f119/unidade.sh imagem
bash bancada/f119/unidade.sh final
bash bancada/f119/unidade.sh tempo
bash bancada/f119/unidade.sh junto
bash bancada/f119/unidade.sh arquivar
```
