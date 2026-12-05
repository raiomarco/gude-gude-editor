# F44 · A RTX repete os quadros da v2.7 e expõe diferenças que o software não vê

A referência é `0741412`. Em duas execuções de cada um dos Chromium 157 e 159 no surge, a RTX repetiu os 126 quadros por DPR em todas as comparações. A auditoria usa tolerância zero no mesmo perfil.

## Regra de identidade na GPU

1. Fixar Chromium, driver, ANGLE, backend do Canvas 2D, DPR, resolução, modo de janela, tema, assets, pose, relógio e sequência de câmera. Validar pelo CDP a RTX e os estados de Canvas e raster.
2. Repetir A/A dentro da execução e em processos independentes. Se A/A falhar, investigar o readback, o relógio, a inicialização dos assets e o backend antes de interpretar A/B. Usar camadas e perfis alternativos para localizar a origem.
3. Comparar A/B dentro do mesmo perfil, em todas as fases. Qualquer diferença em R, G, B ou A reprova aquele quadro. Comparar software separadamente e conferir os checkpoints da física em simulações independentes.
4. Copiar o quadro para uma superfície de leitura em CPU em escala 1:1. Assim a prova evita leituras sucessivas do próprio contexto acelerado, que podem provocar fallback no Chromium. [Implementação do Chromium](https://chromium.googlesource.com/chromium/src/%2B/165d81dca6b980999d31b857be758373ed79a071/third_party/blink/renderer/modules/canvas/canvas2d/base_rendering_context_2d.cc).

A campanha usou RTX 4090 Laptop, driver NVIDIA 620.70.6, ANGLE Vulkan 1.4.357, Xvfb e Chromium com janela. O controle cobriu Tudo Caro inteiro sem queda, com queda e com zoom e arrasto. Cada célula comparou oito replays por DPR, quatro originais e quatro A/A. Os 126 quadros incluem o aquecimento e as poses desenhadas nas três fitas.

| Controle na RTX | DPR 1 | DPR 2 |
|---|---:|---:|
| Chromium 159.0.8154.6, A/A em cada uma das duas execuções | 0/252 | 0/252 |
| Chromium 157.0.8103.38, A/A em cada uma das duas execuções | 0/252 | 0/252 |
| Entre processos de cada Chromium, somando as duas versões | 0/252 | 0/252 |
| Chromium 157 × 159, tomando o original de cada execução em pares | 0/252 | 0/252 |

A comparação entre versões de Chromium foi um controle adicional. A garantia de identidade vale para cada perfil validado e para a cobertura descrita abaixo.

## Bisseção de `59fd0f2`

A bancada reaplica os trechos do diff de `desenho.js` sobre a v2.7. O conjunto de todos os trechos recompõe byte a byte o arquivo integrado. Os testes usam a mesma fita física, então uma troca de pixel identifica o desenho. Os trechos sem desenho direto foram exercitados também pelos caminhos do editor e do Testar quando aplicável.

- **Ladrilho na CPU.** `getContext("2d", { willReadFrequently: true })` troca a rasterização do ladrilho intermediário. Isoladamente, mudou 20/20 quadros de Tudo Caro, 28/28 do Apocalipse e 28/28 da Cima4 na RTX em DPR 1. O contexto da tela continuava acelerado. [HTML Standard](https://html.spec.whatwg.org/multipage/canvas.html).
- **Rampa na CPU.** As telas intermediárias da rampa também foram forçadas para software. Na mesma matriz RTX/DPR 1, a rampa integrada isolada divergiu nos três roteiros inteiros. Reativar a aceleração zerou Tudo Caro e deixou diferenças na composição da rampa em Apocalipse e Cima4.
- **Topos de postes.** O descarte abaixo de um pixel supunha que, sem um centro de pixel dentro do retângulo, o `drawImage` não deixaria cor. A RTX mudou 20/20 quadros de Tudo Caro inteiro só com essa mudança. Emitir o `drawImage` desses postes restaurou 0/20. O recorte de postes fora do viewport foi preservado.
- **Sombra da plataforma.** O `clip` de um retângulo antes do blur com `destination-out` alterou o recorte do borrado na RTX. Isolado, divergiu em 17/28 quadros no Apocalipse a partir do primeiro corte. A volta ao caminho de blur da v2.7 restaurou 0/28.
- **Composição da rampa acelerada.** A seleção por retângulo das pontas mudou 12/28 quadros no Apocalipse e 3/28 na Cima4 em DPR 1. Em DPR 2, mudou também 18/20 em Tudo Caro parado. Trocar `Path2D` por comandos imediatos, tirar o cache de gradientes ou mudar só a forma da chamada a `drawImage` deixou diferenças em pelo menos um roteiro. Tirar o teste do retângulo e compor a ponta inteira zerou as sondas curtas. Na fita maior da Cima4 em DPR 2, manter o cache de pixels ainda deixou 4/45 quadros diferentes. A correção reaproveita a seleção das paredes e volta a compor as camadas inteiras na ordem da v2.7.
- **Atlas durante zoom.** A mudança posterior `da90056` passou a preencher apenas as células em uso. Em software no Apocalipse a F43 mediu 12/360 e 9/360 quadros diferentes. A pintura completa, em ordem de skin e ângulo, restaura o atlas da referência. [F43](../repasse-deterministico/README.md#o-atlas-parcial-muda-quadros-da-otimizada-no-zoom-em-software).

`5a789e8` voltou a usar contextos padrão para ladrilhos e rampa. Postes, sombra e composição da rampa permaneceram no resultado. Desligar apenas a rasterização de páginas pelo sinalizador `--disable-gpu-rasterization` deixou o Canvas 2D acelerado e repetiu as divergências acima nas sondas. São mudanças nos pixels emitidos pela aplicação nesse pipeline.

Na fita longa da Cima4, o cache de pixels da rampa passou de 4/45 para 0/45 ao recompor o ladrilho inteiro quando o cache mudava. Desligar o cache de pixels também deu 0/45. Isso localiza os quatro quadros na recomposição parcial, depois de restaurar a camada inteira das pontas.

### Worker do Testar

Com o retrato atualizado e a fração de referência em 0,375, a implementação original desenhava com fração 0. A comparação em poses iguais confirmou as mesmas posições, rotações e bolinhas visíveis. O atraso extra vinha de `motor.fracao`, que subtraía um passo.

O primeiro ajuste restaurou a igualdade com o retrato já entregue. Ao emitir um quadro antes da resposta, a simulação desenhada continuou um passo atrás e 16/16 quadros divergiram em cada perfil. O Testar chama o Worker e desenha no mesmo RAF. Essa condição existe no fluxo normal da opção experimental.

As branches de paridade usam o Testar síncrono inclusive com `?worker=1`. Os commits intermediários preservam a prova do ajuste de interpolação e as revisões originais continuam disponíveis para investigar a entrega do retrato antes do desenho.

### Outras superfícies da otimizada

No Testar 2D, `bddecb1` passou a remover as peças caídas da geometria enviada ao Canvas. A versão do Felps mantém as peças nessa vista. A prova com um corte induzido mudou 7/16 quadros e a correção volta a desenhar a mesma geometria da v2.7. O rascunho `pr/caminhos-simples-queda` tem a mesma mudança visual.

No Editor, gerar código refaz a análise. O reaproveitamento da geometria saltava o período em que a v2.7 volta a desenhar direto antes de rasterizar a camada do editor. O código gerado e o estado coincidiam, mas 4/5 quadros mudaram nas sondas RTX. A correção identifica a camada do editor pela análise e preserva o reaproveitamento da geometria.

## Cobertura dos PRs

As fitas 3D foram reproduzidas com a física do controle. A prova à parte roda a física da revisão candidata. As séries de telas passam também pelo Editor e pelo Testar. Os PRs de v2.5 que foram aplicados à v2.7 usam a árvore gerada por `git merge-tree`. `pr/pas-rapidas` e `pr/queda-ladrilhos` têm conflito com v2.7 e foram aferidos contra a v2.0, `6e572f1`.

Nos portes de v2.5, os únicos arquivos diferentes do head original são `editor.js`, `externo.js` e `versao.js`. Os módulos importados pela fita 3D são idênticos aos da branch do PR. As provas pelo app e os checkpoints de física usam os próprios heads e suas bases.

As fitas curtas têm 24 quadros com câmera parada, zoom, arrasto e cortes. As fitas 3D ampliadas têm 132 por perfil. Quando há prova de uma superfície do app, a tabela soma os quadros desse roteiro. Os testes de Worker incluem o retrato atualizado e a resposta ainda pendente. As duas branches em conflito preservam a base histórica na tabela.

Em `pr/queda-ladrilhos`, voltar aos contextos acelerados reduziu 24/24 para 10/24 em DPR 1 e 16/24 em DPR 2 na RTX. Compor a camada inteira das pontas, sem o recorte, zerou ambas as células de 24. A correção mantém o índice da plataforma e as telas separadas para os ladrilhos e a foto do bloco.

<!-- matriz:inicio -->
| Branch | SHA | Base e escopo | RTX DPR 1 | RTX DPR 2 | Software DPR 1 | Software DPR 2 |
|---|---|---|---:|---:|---:|---:|
| `pr/queda-ladrilhos` **aberto** | `48597e8` | base histórica, conflito com v2.7 | **24/24** | **24/24** | 0/24 | 0/24 |
| `pr/queda-rampa` **aberto** | `47051c9` | aplicado em v2.7 | **23/132** | **63/132** | 0/132 | 0/132 |
| `pr/queda-sombra` **aberto** | `7051bde` | aplicado em v2.7 | **34/132** | **34/132** | 0/132 | 0/132 |
| `pr/worker-testar` **aberto** | `1edac0c` | aplicado em v2.7 + telas | **56/96** | **56/96** | **56/96** | **56/96** |
| `pr/codificar` | `163a3d0` | aplicado em v2.7 + telas | 0/32 | 0/32 | 0/32 | 0/32 |
| `pr/desenho-cache` | `0ec5ed5` | v2.7 + telas | 0/150 | 0/150 | 0/150 | 0/150 |
| `pr/diagnostico-testar` | `7e14183` | aplicado em v2.7 + telas | 0/48 | 0/48 | 0/48 | 0/48 |
| `pr/grade-fina` | `df90801` | aplicado em v2.7 | 0/24 | 0/24 | 0/24 | 0/24 |
| `pr/ima-editor` | `d099734` | aplicado em v2.7 + telas | 0/44 | 0/44 | 0/44 | 0/44 |
| `pr/leituras-rapier` | `3e90883` | aplicado em v2.7 | 0/24 | 0/24 | 0/24 | 0/24 |
| `pr/montagem-editor` | `a422b5f` | aplicado em v2.7 + telas | 0/49 | 0/49 | 0/49 | 0/49 |
| `pr/pas-rapidas` | `e1b018c` | base histórica, conflito com v2.7 | 0/24 | 0/24 | 0/24 | 0/24 |
| `pr/portais` | `966c28f` | aplicado em v2.7 | 0/24 | 0/24 | 0/24 | 0/24 |
| `pr/preparar-pista` | `73bbd85` | aplicado em v2.7 | 0/24 | 0/24 | 0/24 | 0/24 |
| `pr/reuso-editor` | `93faaa5` | aplicado em v2.7 + telas | 0/65 | 0/65 | 0/65 | 0/65 |
| `pr/caminhos-simples-queda` | `b9a55de` | v2.7 + telas | **7/40** | **7/40** | **7/40** | **7/40** |
| `pr/canhoes-fora` | `fb3eb13` | v2.7 | 0/132 | 0/132 | 0/132 | 0/132 |
| `pr/editor-conexoes-visiveis` | `9183ca2` | v2.7 + telas | 0/133 | 0/133 | 0/133 | 0/133 |
| `pr/editor-setas` | `12f8857` | v2.7 + telas | 0/153 | 0/153 | 0/153 | 0/153 |
| `pr/fases-dos-turbos` | `5334890` | v2.7 | 0/132 | 0/132 | 0/132 | 0/132 |
| `pr/funis-js` | `3cdfa50` | v2.7 | 0/24 | 0/24 | 0/24 | 0/24 |
| `pr/indice-selecao-editor` | `230f10b` | v2.7 + telas | 0/44 | 0/44 | 0/44 | 0/44 |
| `pr/queda-piso` | `94d51fd` | v2.7 | 0/132 | 0/132 | 0/132 | 0/132 |
| `pr/testar-ciclo` | `e09c23c` | v2.7 + telas | 0/32 | 0/32 | 0/32 | 0/32 |
<!-- matriz:fim -->

## Correções e custo

A fita de 654 quadros por perfil compara cada revisão com a v2.7. A coluna original vem dos controles da F43, recontados a partir dos hashes por quadro. A correção foi rodada de novo na F44 com as mesmas cenas.

| Canvas | DPR | Otimizada original | Corrigida |
|---|---:|---:|---:|
| RTX | 1 | 350/654 | 0/654 |
| RTX | 2 | 378/654 | 0/654 |
| Software | 1 | 12/654 | 0/654 |
| Software | 2 | 9/654 | 0/654 |

<!-- correcoes:inicio -->
| Branch local | Head | Prova por perfil |
|---|---|---|
| `fix/otimizado-imagem` | `823448d` | 0/204 nas telas do Editor e Testar, mais 0/32 na execução com `?worker=1` |
| `fix/pr-queda-sombra-imagem` | `2e54cea` | 0/132 na fita 3D |
| `fix/pr-queda-rampa-imagem` | `c29188f` | 0/132 na fita 3D |
| `fix/pr-queda-ladrilhos-imagem` | `a074f1c` | 0/24 na fita 3D contra v2.0 |
| `fix/pr-worker-testar-imagem` | `eab9e85` | 0/72 pelo Testar com `?worker=1` |

As 29 comparações de física passaram em 110 casos. O conferidor usou assinaturas finais, checkpoints de 30 passos, posições, velocidades e eventos. A fita 3D da correção integrada usa `1677e30`, com o mesmo `desenho.js` e as mesmas dependências do desenho em `823448d`. Os dois commits posteriores mudam as superfícies do app e foram testados nelas.

O custo foi medido na RTX, em DPR 1 e 2, contra duas cópias independentes de `96ccda2`. Cada cena tem uma rodada de aquecimento e cinco rodadas medidas. Tudo Caro usa 12 quadros medidos, e Cima4 e Apocalipse usam 24 cada. A rodada intercala as instâncias no mesmo quadro e cronometra a chamada de desenho mais a leitura síncrona de um pixel.

O delta é a mediana entre as rodadas, usando a média dos controles de cada rodada. A coluna A/A mostra a maior mediana, entre as rodadas, do desvio relativo entre os controles por quadro. O custo isolado do atlas usa o commit `5d33b31`. O cronômetro mede a fita de desenho 3D, e a espera de transporte do Worker fica nas provas do Testar.

<!-- custo:inicio -->
| Canvas | DPR | Cena | Variante | Base (ms/quadro) | Variante (ms/quadro) | Delta | A/A | Mais lento em |
|---|---:|---|---|---:|---:|---:|---:|---:|
| RTX | 1 | tudo-caro · toda | `fix-otimizado` | 32.12 | 34.25 | +14.1% | 19.1% | 5/5 rodadas |
| RTX | 1 | cima4 · toda | `fix-otimizado` | 20.26 | 29.13 | +46.1% | 9.8% | 5/5 rodadas |
| RTX | 1 | apocalipse · zoom-arrasto | `fix-otimizado` | 10.06 | 11.07 | +11.3% | 8.8% | 5/5 rodadas |
| RTX | 1 | apocalipse · zoom-arrasto | `so-atlas` | 10.06 | 9.98 | +2.3% | 8.8% | 3/5 rodadas |
| RTX | 2 | tudo-caro · toda | `fix-otimizado` | 70.46 | 74.52 | +5.3% | 23.6% | 5/5 rodadas |
| RTX | 2 | cima4 · toda | `fix-otimizado` | 57.92 | 64.91 | +15.3% | 12.2% | 5/5 rodadas |
| RTX | 2 | apocalipse · zoom-arrasto | `fix-otimizado` | 18.07 | 18.90 | +4.0% | 7.9% | 5/5 rodadas |
| RTX | 2 | apocalipse · zoom-arrasto | `so-atlas` | 18.07 | 18.18 | +1.3% | 7.9% | 4/5 rodadas |

Na Cima4, o custo da paridade foi **+46,1% em DPR 1 e +15,3% em DPR 2**, acima do A/A nos dois perfis. No Apocalipse com zoom e arrasto, o delta foi +11,3% em DPR 1 e +4,0% em DPR 2, com o primeiro acima do A/A. O atlas isolado ficou dentro do A/A nos dois DPRs.
<!-- custo:fim -->
<!-- correcoes:fim -->

## Reprodução

A [evidência da F44](evidencias.tar.gz) reúne hashes por quadro, checkpoints, árvores comparadas, sondas e amostras de tempo. A bisseção retomou as tomadas após corrigir duas dependências entre trechos e reduzir o lote de variantes por página quando o Chromium encerrou a sessão em DPR 2. As provas concluídas foram preservadas. A fita final em software DPR 2 foi concluída na sua própria unidade.

Use os objetos Git locais e um Chromium com janela. O launcher usa CPUs 4–11 para o navegador, CPU 2 para o Node e um escopo de 4 GiB por navegador. Cada tomada concluída fica em JSONL. Ao repetir a mesma série e destino, o launcher retoma as comparações que faltam.

```bash
systemd-run --user --unit=gude-f44-matriz --collect --working-directory="$PWD" \
  --setenv=F44_TEMP=/tmp/gude-f44-local "$PWD/bancada/imagem-gpu/executar.sh" \
  matriz /tmp/gude-f44-matriz.jsonl a-1 a-2 b-1 b-2
```

Repita com os modos `bissecao`, `otimizada`, `validar`, `validar-pr`, `telas` e `tempo`. `F44_ALVOS` recebe nomes separados por vírgula para recortar a série. O perfil `ar` conserva o Canvas 2D acelerado e desliga a rasterização de páginas na GPU. `F34_CHROMIUM` e `PLAYWRIGHT_CORE` permitem indicar os executáveis locais.

`sanidade.sh` usa a [bancada F40](../desenho-deterministico/README.md) com `F40_SO_AA=1`, cena `a8`, 30 quadros medidos e as vistas `toda-normal`, `zoom-arrasto` e `toda` em Tudo Caro, mil bolinhas, dois processos por binário e DPR. A [evidência da F43](../repasse-deterministico/evidencias.tar.gz) serviu de referência para as fitas.
