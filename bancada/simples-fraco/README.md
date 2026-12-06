# F69 · Recortar os turbos reduz o tempo de desenho no Simples

O recorte dos turbos reduziu **12,0% a 21,6%** do tempo de desenho na fita, acima do A/A nas oito séries de B e C. A candidata está em `fix/otimizado-simples`, commit local `b387c67`.

A base de desempenho é `b953bc6` com `?worker=1`. A referência de imagem e física é a v2.7 `0741412`. As superfícies de prova usam DPR 1 e 2. A medição em fita e janela usa DPR 1.

## Perfil B com 1.000 bolinhas

No surge em 06/12/2026, Chromium 159.0.8154.6 em X11, janela de 1.280 × 720 e DPR 1. O CDP aplica 4× ao renderizador da página. O Canvas 2D e a rasterização foram confirmados como `disabled_software`, com SwiftShader. A tomada dura cerca de 6,2 s depois do aquecimento.

As duas variantes de cada pista usam a semente `123456789`, bolinhas espalhadas e câmera enquadrando a pista inteira. A queda é agendada pela bancada e aplicada no Worker, na primeira fronteira de quadro que alcança cada passo previsto. O Simples mantém a geometria da pista da v2.7 e usa o estado físico pós-corte para as bolinhas e peças dinâmicas.

| Pista | Queda | FPS | ms/quadro | Pista | Bolinhas | Sombras das bolinhas | Placar | Câmera e bandeiras | Commit do renderizador | Composição + raster fora do commit |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Maratona | Sem | 23,5 | 42,5 | 5,4% | 4,3% | 0,0% | 0,4% | 0,3% | **78,3%** | 2,7% |
| Maratona | Com | 13,3 | 75,5 | 5,8% | 4,1% | 0,0% | 0,3% | 0,2% | **65,7%** | 2,5% |
| Tudo Caro | Sem | 12,9 | 77,3 | 6,7% | 2,7% | 0,1% | 0,2% | 0,2% | **79,5%** | 1,6% |
| Tudo Caro | Com | 5,7 | 178,6 | 6,3% | 2,7% | 0,1% | 0,2% | 0,2% | **51,9%** | 1,4% |

**Denominador.** As fatias são CPU rastreada na thread principal do renderizador, somada à composição e à rasterização em outras threads. Exclui o tempo ocioso e a CPU do Worker. As colunas de desenho por meio de marcas medem chamadas síncronas. `Commit` inclui replay do Canvas em software. O trace registra parte desse replay em Skia, sem atribuição direta ao comando JS que o enfileirou.

A composição (`Display::DrawAndSwap` e `ProxyImpl::ScheduledActionDraw`) ficou em **1,2% a 2,5%**. `RasterTask` fora do commit ficou em **0,1% a 0,2%**. O restante inclui ciclo de estilo/layout/paint (2,3% a 4,5%), cópia de retratos do Worker (1,1% a 2,1%), controle do quadro e demais tarefas. [Amostras do perfil](evidencias/perfil.jsonl.gz) · [Eventos rastreados usados no cálculo](evidencias/traces.tar.gz)

Com queda, a preparação do quadro no fluxo do Worker, da entrada no agendamento ao início da pintura, passou de **0,6 para 33,5 ms/quadro** na Maratona e de **1,4 para 102,1 ms/quadro** na Tudo Caro. Esse intervalo de parede inclui a espera por estados. O trabalho em paralelo do Worker somou 17,6 → 53,2 ms de CPU por quadro na Maratona e 40,6 → 152,5 ms na Tudo Caro.

### Chamadas síncronas

O quadro simples é montado por `desenharSimples` em [externo.js](../../externo.js). As funções de `desenho.js` reaproveitadas pelo Simples respondem por parte da coluna de pista. Os percentuais têm o mesmo denominador da tabela principal.

| Trecho | Maratona sem / com queda | Tudo Caro sem / com queda |
| --- | ---: | ---: |
| `desenharFunilSimples` | 2,0% / 2,6% | 1,5% / 1,6% |
| `desenharCanhaoSimples` do editor, incluindo `desenharCanhaoDeCima` e marca de pouso | 1,2% / 1,1% | 1,5% / 1,3% |
| Turbos, clip e emissão de setas em `desenharSimples` | 0,8% / 0,9% | 1,1% / 1,3% |
| `desenharSoltosSimples`, incluindo filtro das caixas | 0,0% / 0,0% | 0,5% / 0,4% |
| `desenharPortaisSimples` | 0,0% / 0,0% | 0,0% / 0,0% |
| Pedaços, rotores, fundo, chão, paredes e final, incluindo `desenharFaixasDaChegada` | 1,3% / 1,2% | 2,1% / 1,7% |
| Construção dos `Path2D` das bolinhas por cor | 3,5% / 3,4% | 2,1% / 2,0% |
| Preenchimento das bolinhas por cor e corpos no ar | 0,7% / 0,7% | 0,6% / 0,6% |

A sombra do Simples é o círculo das bolinhas em voo ou quique. A marca de pouso do canhão integra a chamada do canhão. `desenharBandeira` ficou fora da execução recorrente durante a corrida.

## Protótipo

**Primeira ideia testada.** Restringir o caminho de clip do turbo aos polígonos de piso cujas caixas alcançam a placa ou alguma posição das setas animadas, com três pixels físicos de folga. O caminho reaproveita os polígonos inteiros na ordem e orientação originais. Um piso cuja caixa fica fora da área expandida da placa e das setas tem contribuição nula para o preenchimento nessa área. O cache é por pista e faixa de zoom.

Na câmera da pista inteira, o clip passa de **712 para 21 polígonos** na Maratona, em DPR 1 e 2. Na Tudo Caro passa de **1.050 para 73** em DPR 1 e **54** em DPR 2. A redução explica a escolha do clip como experimento para o replay do Canvas. O A/B mede o efeito no tempo total de desenho e na cadência em janela.

Outras ideias consideradas foram manter `Path2D` separados para a geometria repetida de funis e canhões, e guardar a base opaca já rasterizada para câmera fixa. A primeira ataca emissões menores. A segunda exige provar novamente arredondamento de cor e antialiasing nos dois backends.

## Ganho nos cinco pares

Na fita, a candidata venceu os **40 pares** e superou o maior A/A nas oito séries. Em janela, o ganho de FPS passou do A/A em quatro das oito séries. Os destaques pedem ganho pareado acima do maior A/A e pelo menos quatro pares melhores. A mediana dos deltas pareados pode diferir da razão entre as medianas mostradas na tabela.

### Fita determinística

| Perfil | Pista | Queda | Base → candidata (ms/quadro) | Ganho pareado | A/A máximo | Pares melhores |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| B | Maratona | Sem | 69,4 → 59,9 | **+13,7%** | 3,4% | 5/5 |
| B | Maratona | Com | 66,3 → 57,9 | **+12,0%** | 4,9% | 5/5 |
| B | Tudo Caro | Sem | 57,9 → 45,1 | **+21,6%** | 1,8% | 5/5 |
| B | Tudo Caro | Com | 58,9 → 46,7 | **+21,0%** | 2,8% | 5/5 |
| C | Maratona | Sem | 128,5 → 111,1 | **+15,0%** | 5,5% | 5/5 |
| C | Maratona | Com | 107,6 → 92,3 | **+15,6%** | 3,9% | 5/5 |
| C | Tudo Caro | Sem | 92,8 → 76,3 | **+18,5%** | 3,2% | 5/5 |
| C | Tudo Caro | Com | 84,1 → 66,0 | **+21,6%** | 1,9% | 5/5 |

### Janela real

| Perfil | Pista | Queda | Base → candidata (FPS) | Ganho pareado | A/A máximo | Pares melhores |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| B | Maratona | Sem | 23,3 → 33,2 | **+34,1%** | 22,3% | 5/5 |
| B | Maratona | Com | 9,7 → 11,2 | +15,8% | 40,5% | 4/5 |
| B | Tudo Caro | Sem | 13,9 → 18,1 | +32,4% | 35,4% | 5/5 |
| B | Tudo Caro | Com | 5,2 → 5,3 | +9,4% | 20,5% | 5/5 |
| C | Maratona | Sem | 14,8 → 20,8 | **+37,9%** | 8,8% | 5/5 |
| C | Maratona | Com | 8,3 → 9,4 | **+46,5%** | 12,5% | 4/5 |
| C | Tudo Caro | Sem | 10,2 → 13,2 | **+29,3%** | 6,2% | 5/5 |
| C | Tudo Caro | Com | 5,1 → 5,8 | +5,7% | 13,8% | 4/5 |

No C sem queda, o p95 dos intervalos entre quadros baixou de **78,7 para 56,5 ms** na Maratona e de **110,3 para 86,0 ms** na Tudo Caro. Ambos passaram do A/A. Com queda, o p95 permaneceu dentro do A/A nas quatro séries. O p95 em janela inclui interrupções para os cortes reais no Worker.

[Amostras pareadas](evidencias/pares.jsonl.gz)

## Protocolo de prova e medição

A prova principal confirmou **zero diferenças de RGBA em 1.024 quadros** contra a v2.7, com 512 em software e 512 na RTX. As poses, assinaturas físicas, placares e cortes coincidiram. A prova usa o Testar de cada lado, com o Worker na base otimizada e na candidata. A cadência fixa cobre carregamento, porteira, corrida, roda, câmera próxima em posições fracionárias e aproximações de três turbos. Os casos com queda incluem três cortes. Compara SHA-256 do RGBA completo, SHA-256 das poses, assinatura física do motor a cada quadro, placar e cortes.

Na rechecagem da Maratona na RTX, as **cinco referências da v2.7 por caso** repetiram o mesmo RGBA no quadro de carregamento. Os outros 63 quadros também foram idênticos à candidata nas quatro combinações de DPR e queda.

A prova complementar em DPR 1 trocou o terceiro corte por um piso ocupado por bolinhas. Registrou **19 quedas na Maratona** e **67 na Tudo Caro**. Houve zero diferenças de RGBA ou de estado físico em **316 quadros adicionais**, em software e na RTX. A candidata da matriz principal (`305628a`) e o commit local (`b387c67`) têm a mesma árvore Git. [Hashes quadro a quadro](evidencias/provas.jsonl.gz)

O Worker descarta do retrato os registros de quique vencidos. A primeira coleta em software apontou diferença na contagem de registros da Tudo Caro, com RGBA, poses e assinatura iguais. A rechecagem contou apenas quiques que ainda entram no desenho, usando `alturaDoQuique`.

A fita reaproveita a F51 (`9be1e45`) sobre a bancada determinística da F40 (`ac7cfa8`). A F69 grava as poses com o Worker real da base, fora do cronômetro. A bancada alterna a ordem das duas bases e da candidata a cada pose e mede 24 quadros por rodada, com relógio fixo e sincronização do Canvas pela leitura de um pixel. A janela roda o Testar real com `?worker=1`, cinco rodadas em ordem alternada, sem leitura de pixel e por 6,2 s nominais de coleta. As tomadas com queda efetivaram seis cortes na Maratona e cinco ou seis na Tudo Caro.

Em ambos, B usa CDP 4× e C usa 6×, com Chromium nas CPUs 20–27 e a thread principal da fita fixada na CPU 24. O load1 das tomadas de desempenho variou de 3,07 a 11,58. As provas da RTX usam CPUs 4–11. Node usa CPU 28. Cada bancada roda em janela X11 por Xvfb, com escopo do navegador de 4 GiB. Os arquivos são servidos do Git local e o roteamento bloqueia acesso externo. O A/A é o maior desvio absoluto entre as duas bases, dividido pela média do par. O ganho é a mediana dos deltas pareados.

### Reprodução

A partir da raiz do fork, com o Chromium e o Playwright Core instalados e os commits locais disponíveis. Rode um comando por vez e aguarde a baixa da carga antes de iniciar o seguinte. Para reproduzir o perfil, use `modo_f69=perfil`, `perfil_f69=b` e passe `--setenv=F69_SKIA=1` a `systemd-run`.

```bash
pasta_f69=$(mktemp -d /tmp/gude-f69-repro.XXXXXXXX)
modo_f69=fita
perfil_f69=b
candidata_f69=b387c67
systemd-run --user --unit="gude-f69-repro-$modo_f69-$perfil_f69" --collect --wait \
  --working-directory="$PWD" \
  --property="StandardOutput=append:$pasta_f69/$modo_f69-$perfil_f69.jsonl" \
  "$PWD/bancada/simples-fraco/executar.sh" "$modo_f69" "$perfil_f69" "$pasta_f69" "$candidata_f69"
python3 -I bancada/simples-fraco/resumir.py tempo "$pasta_f69/$modo_f69-$perfil_f69.jsonl"
```

Para repetir a matriz, combine `fita` e `janela` com `b` e `c`, e `prova` com `b` e `rtx`. No perfil, omita o argumento da candidata e use `resumir.py perfil`.

Para reproduzir a prova com o piso ocupado, passe `--setenv=F69_PROVA_PISO_OCUPADO=1` e acrescente o filtro `queda-1$` após o SHA da candidata.
