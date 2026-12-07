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

| Variante | SHA | Quadros com RGBA diferente | Redução na fita B, dois pares |
| --- | --- | ---: | ---: |
| Recorte na cópia do ladrilho pelo alfa | `a64f462` | 39 | — |
| Recorte na cópia pela geometria | `4bc05c3` | 6 | 6,7% a 11,8% |
| Recorte da pintura no canvas de origem | `ed4172d` | 41 | −2,1% a 4,5% |
| Recorte por faixas na cópia da sombra | `d9b14b4` | 129 | 5,0% a 10,3% |
| Criação e cópia só dos ladrilhos com cobertura | `941700c` | 1 | −1,5% a 1,7% |
| Recorte da pintura mantendo a origem do canvas | `82c9224` | 17 | −0,3% a 1,7% |
| **Recorte da cópia mantendo a origem do canvas** | `9e6e6a4` | **0** | **3,5% a 11,7%** |

[Prova com alfa](evidencias/piloto-alfa.jsonl.gz) · [Primeira série de RGBA](evidencias/pilotos-prova.jsonl.gz) · [Segunda série de RGBA](evidencias/pilotos-2-prova.jsonl.gz) · [Primeira fita](evidencias/pilotos-fita-b-resumo.jsonl) · [Segunda fita](evidencias/pilotos-2-fita-b-resumo.jsonl)

A variante selecionada calcula os limites direito e inferior da geometria do ladrilho com folga para a amostragem. Aplica um recorte em pixels inteiros desde `(0, 0)` e conserva a transformação e o `drawImage` original, inclusive a borda que cobre as emendas. A revisão `d384fc1` remove o cálculo dos dois limites que essa cópia já dispensava.

A primeira matriz de `d384fc1` passou nos 3.300 quadros da RTX e em 3.299 dos 3.300 quadros em software. A diferença reapareceu no quadro 8 da Tudo Caro com cortes, em 1.920 × 1.080 CSS e DPR 2. O quadro ficou no passo 10, antes do primeiro corte no passo 13.

A v2.7 repetiu o RGBA em duas corridas novas. `3d3cd1d` coincidiu com as duas. Na candidata, um pixel em `(1971, 1270)` mudou de 97 para 98 no canal azul. O pixel ficou a 171 px ou mais dos limites verticais dos recortes e a 203 px ou mais dos horizontais. As assinaturas e as poses da física coincidiram. [Primeira matriz](evidencias/matriz-d384fc1-resumo.jsonl) · [Corridas de isolamento](evidencias/isola-quadro8.jsonl.gz) · [Pixel](evidencias/quadro-8-pixels.json)

A revisão `c7d8e5e` aplica o recorte somente em software com DPR 1. Todo ladrilho é pintado por inteiro. Assim, o cache também pode abastecer a cópia integral quando a janela muda de densidade.
