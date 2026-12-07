# F75 · Ladrilhos custam de 36,5% a 39,3% no Testar 3D

Bancada de 07/12/2026 no surge. A versão medida foi `3d3cd1d` (`otimizado-2.7`), com `?worker=1`, 1.000 bolinhas, câmera seguindo a frente da corrida, DPR 1 e 1.280 × 720 CSS. O controle visual e físico foi a v2.7 (`0741412`).

## Perfil B

| Custo retirado por sonda | Maratona | Maratona com queda | Tudo Caro | Tudo Caro com queda |
| --- | ---: | ---: | ---: | ---: |
| Ladrilhos principais | **39,3%** | **36,5%** | **37,6%** | **36,6%** |
| Só a cópia dos ladrilhos | 29,3% | 28,0% | 29,1% | 28,2% |
| Textura do cenário | 28,2% | 26,3% | 23,7% | 21,4% |
| Cópia da sombra da plataforma | 22,9% | 28,4% | 20,2% | 23,1% |
| Rampa junto das paredes | 5,8% | 7,4% | 4,7% | 6,6% |
| Montagem do atlas parcial | 0,7% | 2,7% | 3,0% | 4,1% |
| A/A máximo | 2,9% | 1,9% | 3,3% | 4,3% |
| Base, ms por quadro | 68,9 | 76,3 | 100,3 | 98,2 |

[Tomadas dos três pares](evidencias/sondas-b-principais.jsonl.gz) · [Resumo das sondas](evidencias/sondas-b-principais-resumo.jsonl)

## Como os custos foram atribuídos

A fita reaplica a física gravada pelo Worker. Cada par roda a mesma sequência de 24 quadros medidos, com um intervalo de 100 ms no relógio do desenho. A câmera projeta as bolinhas no caminho da pista, acompanha a mais adiantada e passa por vários zooms. As cenas com queda aplicam cortes pelo Worker.

Cada sonda remove um grupo de comandos. O percentual é a mediana da economia relativa à média das duas tomadas de controle de cada par. O A/A máximo é a maior diferença relativa entre esses dois controles. A leitura de um pixel força o Canvas a terminar a pintura. Uma cópia pode pagar pela pintura pendente na tela de origem. Por isso, os percentuais se sobrepõem.

A parte cronometrada do perfil B usa CDP a 4×. A montagem e a liberação dos grupos ocorrem com taxa 1×. O Node fica na CPU 28. O Chromium em janela X11 roda no Xvfb, com 4 GiB de limite, CPUs 20–27 em software e CPUs 4–11 na RTX.

## Protótipos

As três ideias foram recortar a cópia pelo alfa lido do ladrilho, delimitar o ladrilho pela geometria e recortar a cópia da sombra por faixas. Todos os caminhos de produção experimentais usaram a sonda `usaRasterDeCobertura` para restringir a mudança ao raster de software conhecido.

O primeiro piloto comparou cada variante com a v2.7 em 330 quadros, sempre a 1.280 × 720 CSS. Usou DPR 1 sem queda e DPR 2 com queda nas duas pistas. As assinaturas e poses da física e as aberturas coincidiram em todas as variantes.

| Variante | SHA | Quadros com RGBA diferente |
| --- | --- | ---: |
| Recorte na cópia do ladrilho pelo alfa | `a64f462` | 39 |
| Recorte na cópia pela geometria | `4bc05c3` | 6 |
| Recorte da pintura no canvas de origem | `ed4172d` | 41 |
| Recorte por faixas na cópia da sombra | `d9b14b4` | 129 |

[Prova com alfa](evidencias/piloto-alfa.jsonl.gz) · [Prova dos outros recortes](evidencias/pilotos-prova.jsonl.gz)
