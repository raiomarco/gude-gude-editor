# F42 · Descartar conexões invisíveis reduz em 27–28% o desenho da câmera

Medição de 05/12/2026 no surge. O perfil parte da `otimizado-2.7` `96ccda2`. A referência de imagem e a base dos rascunhos são a v2.7 `0741412`. O spike parte da `bancada-2.7` `d7d9966`.

Na fita determinística da v2.7 com 500 peças, a câmera de perto ganhou 28,4% no B e 26,9% no C. O índice de seleção ficou dentro do A/A da v2.7. No arrasto de peça com 200 peças, a cadência medida no B ficou perto de 23 FPS com o protótipo de conexões.

## Perfil B da otimizada

As colunas de JS distribuem amostras do V8 atribuídas a módulos do app pela função mais interna registrada. As colunas de desenho distribuem o tempo de CPU da thread do renderizador entre a primeira marca do piso e o fim do Canvas. As colunas do Chromium mostram a proporção da janela de cada gesto ocupada pelos intervalos do trace, com sobreposições eliminadas dentro de cada grupo. Cada grupo usa o seu denominador.

| Gesto | Peças | JS do app | Trechos do Canvas | Compositor / raster / DOM |
| --- | ---: | --- | --- | --- |
| Arrastar peça com Shift | 200 | `editor.js` 56%, `blocos.js` 43%. `quadro` 23%, `montarPista` 14%, `mostrar` do painel 6%, `imaPara` 5% | Conexões 46%, piso 25% | 2,78% / 0,08% / 1,41% |
| Arrastar peça com Shift | 500 | `editor.js` 55%, `blocos.js` 45%. `quadro` 20%, `porPiso` 13%, `montarPista` 12%, `geometriaDoBloco` e `imaPara` 5–6% cada | Conexões 43%, piso 41% | 1,51% / 0,04% / 0,66% |
| Arrastar câmera | 200 | `editor.js` 97%, `desenho.js` 2,5%. `quadro` 92%, `desenharFaixasDaChegada` 1,2% | Conexões 75%, peças especiais e chegada 9% | 3,72% / <0,01% / 0,46% |
| Arrastar câmera | 500 | `editor.js` 99%, `desenho.js` 1,5%. `quadro` 94%, `desenharFaixasDaChegada` 0,5% | Conexões 87% | 2,44% / <0,01% / 0,35% |
| Zoom com a roda | 200 | `editor.js` 99%. `quadro` 72%, `fazer` em `fazerCamadas` 19%, `desenharFaixasDaChegada` 0,5% | Conexões 52%, piso 33% | 3,21% / <0,01% / 0,43% |
| Zoom com a roda | 500 | `editor.js` 100% (arredondado). `quadro` 78%, `fazer` 16%, `desenharFaixasDaChegada` 0,3% | Conexões 61%, piso 27% | 2,21% / <0,01% / 0,27% |
| Seleção com retângulo | 200 | `editor.js` 98%, `desenho.js` 1,5%. `infoDe` e seu predicado 15%, `destacar` 7% | Conexões 47%, seleção e setas 28%, destaques 11% | 2,70% / <0,01% / 0,63% |
| Seleção com retângulo | 500 | `editor.js` 99%. `infoDe` e seu predicado 35%, `destacar` 8% | Seleção e setas 41%, conexões 40%, destaques 11% | 1,77% / <0,01% / 0,31% |
| Gerar código | 200 | `codigo.js` 53%, `blocos.js` 22%, `externo.js` 13%, `editor.js` 11%. `pedirNomes` e `ordemDosBlocos` 7% cada | Dois cliques, 21,7 ms para pedir os nomes e 170,9 ms para confirmar | 2,88% / 1,75% / 7,87% |
| Gerar código | 500 | `editor.js` 45%, `externo.js` 40%. `pedirNomes` 31%, `quadro` 30% | Pede nomes em 22,4 ms, confirma e exibe o limite em 3,0 ms | 2,59% / 1,49% / 8,30% |
| Colar e abrir código | 200 | `blocos.js` 45%, `editor.js` 38%, `codigo.js` 12%. `ajustarTela` 11%, `quadro` 10%, `montarPista` 9% | 76,5 ms no clique, 93,1 ms até o primeiro desenho | <0,01% / 0,59% / 9,99% |
| Desfazer com Ctrl+Z | 200 | `editor.js` 50%, `blocos.js` 47%. `quadro` 10%, `montarPista` 8%, `posicionarOpcoesAoLado` 7% | 55,8 ms no handler, 72,8 ms até o desenho | 1,77% / 0,93% / 4,69% |
| Desfazer com Ctrl+Z | 500 | `blocos.js` 54%, `editor.js` 42%. `montarPista` 15%, `quadro` 11%, `porPiso` 8% | 94,3 ms no handler, 127,2 ms até o desenho | 0,29% / 0,56% / 3,96% |

Em 500 peças, o formato público trava na verificação de `MAXIMO_DE_BLOCOS = 200`. O ensaio de colar aciona o botão **Abrir** do editor com o código inserido no campo. O decodificador aceita até o mesmo limite. A tomada de 500 peças mede a recusa real do gerador.

Os intervalos de composição medidos incluem `Display::DrawAndSwap` e o renderer de software. O raster identifica `RasterTask` e seu wrapper. O DOM usa `UpdateLayoutTree`, `Layout`, `PrePaint` e `Paint`. Parte da execução síncrona de Canvas/Skia aparece atribuída a `quadro` no V8 e nas marcas da thread que emite os comandos. Os 0–4% do compositor cobrem apenas os estágios rastreados na janela de cada gesto.

### Maratona no Testar

A F34 registrou que a Maratona inteira excede o campo do editor. A F42 abriu as 276 peças com 200 bolinhas pelo callback `aoTestar` do site. O modo Simples levou 1,87 s até ficar pronto. A abertura concentrou 46% das amostras atribuídas a JS em `fisica.js`, 16% em `blocos.js`, 16% em `externo.js` e 13% no módulo Rapier.

| Gesto no Testar pausado | JS do app | Quadro síncrono | Compositor / raster / DOM |
| --- | --- | ---: | --- |
| Arrastar câmera | `externo.js` 55%, `desenho.js` 35%, `editor.js` 10%. `caminhoDaBoca` 15%, `desenharFunilSimples` 8%, `desenharCanhaoDeCima` 7% | 3,65 ms | 2,47% / 0,28% / 4,14% |
| Zoom com a roda | `externo.js` 80%, `desenho.js` 20%. `caminhoDaBoca` 7%, `desenharFunilSimples` 6%, `desenharCanhaoDeCima` 4% | 3,95 ms | 2,28% / 0,42% / 3,77% |

[Perfil por gesto e funções do V8](perfis.jsonl.gz)

### Alvos

1. **Conexões.** Preparar as marcas por análise e excluir as que ficam inteiramente fora do canvas, com margem para o traço e o antialiasing. Preservar a ordem dos pontos e das setas visíveis e chamar os mesmos comandos do Canvas.
2. **Busca de peças selecionadas.** Indexar por ID a lista da análise e reaproveitar o índice para a caixa do grupo, as alças e os destaques. Preservar a primeira ocorrência que a busca linear devolveria.
3. **Piso durante a movimentação de peças.** Investigar reutilização dos caminhos dos trechos imóveis e recomposição ordenada do `Path2D`. O alvo é o desenho do piso, medido em 41% do CPU do trecho aos 500 blocos. Testar primeiro as emendas, os pisos sobrepostos e os contornos sob zoom fracionário.
4. **Camadas no zoom.** Medir quantas vezes `fazerCamadas` recria a mesma escala na ida e volta da roda. Um cache de duas escalas para a mesma análise, tema e DPR pode evitar as recriações preservando o bitmap e o filtro originais.
5. **Alocações da montagem.** Medir o achatamento de pontos só para obter a caixa geral e a produção dos contornos de rampa na análise rápida. As caixas por peça e as paredes cortadas já existem quando a caixa global é montada.

Os dois primeiros protótipos trabalham com o resultado da montagem. `pr/ima-editor`, `pr/montagem-editor`, `pr/reuso-editor`, `pr/codificar`, `pr/grade-fina` e `pr/editor-setas` foram conferidos pelas refs locais. O índice de seleção consulta o bloco já montado, e as marcas de conexão representam as bocas de entrada e saída.

## Bancada

- Chromium 159.0.8154.6, Node 26.13.1, viewport 1280 × 720. Os ensaios de janela usam X11 no Xvfb. A prova usa headless e também repete os casos mistos em DPR 2.
- Chromium nos núcleos E 20–27, escopo do systemd com `MemoryMax=4294967296`. Node e Xvfb na CPU 28. `SystemInfo.getInfo` confirmou Canvas 2D e rasterização como `disabled_software` em cada bateria. B aplica CPU 4× por CDP. C aplica 6×.
- A pista sintética de 200 peças usa uma malha com retas, um começo, um final e grupos de retas encaixadas. A de 500 usa a mesma receita com uma malha mais densa. O roteiro adicional de imagem mistura retas giradas, curvas, canhões, portais, roletas e outras peças. O zoom de perto usa 0,19 e a câmera percorre as bordas dos caminhos em coordenadas fracionárias.
- O roteiro despacha eventos nos listeners públicos. O canvas da bancada recebe eventos sintéticos sem captura nativa de ponteiro. Gerar usa os dois cliques reais dos botões do DOM. Colar prepara o valor do campo e aciona o clique em Abrir. O perfil e os pares mantêm RAF e relógio nativos.
- A prova avança o RAF a 60 Hz com timestamp comum. Lê o canvas como RGBA em cada passo, incluindo início, movimento, soltura e cauda do zoom. Compara SHA-256 do buffer bruto e, separadamente, do estado de edição e da câmera. Isso mantém a mesma fase nos efeitos animados e no zoom suave. O harness e as rotas locais são comuns aos dois lados.
- Nos pares, cada rodada reabre um contexto por tomada e mede A1–B–A2, invertendo A2/A1 na rodada seguinte. Para cada cenário e perfil, o controle da rodada é a média das duas medianas A. A/A mede a diferença absoluta entre os controles dividida pela média deles. A agregação usa a mediana dos ganhos pareados e registra quantas rodadas melhoraram. O evento até o fim do desenho inclui a espera até o RAF. O tempo síncrono de quadro começa em `quadro`, incluindo a remontagem pendente, e termina depois dos comandos do canvas.
- O servidor lê apenas snapshots locais de `git archive`, com os ganchos da bancada aplicados em memória. As requisições da página que saem de localhost são abortadas. As tomadas gravam o load average do surge e os tempos no JSONL assim que acabam. O registro de carga usa a trava compartilhada.

### Reproduzir

Crie uma pasta temporária própria, passe seu caminho em `F42_TEMP` e rode da raiz do fork. `executar.sh` controla Xvfb, afinidade, escopo do Chromium e registro de carga. Use `F42_CHROMIUM` ou `PLAYWRIGHT_CORE` para apontar a outra instalação local, se necessário.

```bash
systemd-run --user --unit=gude-f42-perfil --collect \
  --working-directory="$PWD" --setenv=F42_TEMP="$F42_TEMP" \
  bancada/editor-fraco/executar.sh perfil "$F42_TEMP/perfil.jsonl"

systemd-run --user --unit=gude-f42-pares --collect \
  --working-directory="$PWD" --setenv=F42_TEMP="$F42_TEMP" \
  --setenv=F42_GESTOS=peca,camera,zoom,selecionar --setenv=F42_PLANO=editor \
  bancada/editor-fraco/executar.sh pares "$F42_TEMP/pares.jsonl" conexoes-otimizado selecao-otimizado

systemd-run --user --unit=gude-f42-prova --collect \
  --working-directory="$PWD" --setenv=F42_TEMP="$F42_TEMP" \
  bancada/editor-fraco/executar.sh prova "$F42_TEMP/prova.jsonl" conexoes-original selecao-original

systemd-run --user --unit=gude-f42-fita --collect \
  --working-directory="$PWD" --setenv=F42_TEMP="$F42_TEMP" \
  bancada/editor-fraco/executar.sh fita "$F42_TEMP/fita.jsonl" \
  conexoes-otimizado selecao-otimizado conexoes-original selecao-original
```

`F42_PLANO=rascunho` e `F42_BASE=0741412` selecionam as tomadas focais sobre a v2.7. `F42_CADENCIA=1` ativa o fluxo de movimentos a cada 20 ms por uma janela nominal de 1,5 s. Use-o com `F42_GESTOS=peca` ou `F42_GESTOS=camera`. `resumir.py` aceita os JSONL das tomadas e os arquivos gzip.

## Ganho sobre a otimizada

Os números são a redução mediana por par. Entre parênteses vem o p80 do A/A na mesma métrica, seguido da contagem de pares com ganho. Cada cenário tem cinco pares por perfil. Valores positivos indicam menos tempo. As medianas dos tempos e os cinco contrastes podem ser recalculados com `resumir.py`.

| Protótipo e gesto | CPU 4× B · quadro síncrono | CPU 6× C · quadro síncrono | B / C · evento→quadro |
| --- | ---: | ---: | --- |
| Conexões · câmera perto, 500 | 77,1% (13,2%, 5/5) | 76,2% (11,0%, 5/5) | 22,1% (15,1%, 5/5) / 26,8% (12,7%, 5/5) |
| Conexões · câmera perto, 200 | 73,4% (12,6%, 5/5) | 74,9% (20,7%, 5/5) | 8,0% (11,5%, 5/5) / 7,5% (25,9%, 3/5) |
| Conexões · câmera longe, 500 | 56,7% (29,1%, 5/5) | 49,1% (34,6%, 5/5) | 14,2% (17,7%, 5/5) / 6,8% (21,3%, 3/5) |
| Conexões · câmera longe, 200 | 60,6% (14,1%, 5/5) | 53,3% (35,7%, 5/5) | 6,7% (20,5%, 4/5) / 0,1% (33,2%, 3/5) |
| Conexões · zoom perto, 500 | 73,5% (23,9%, 5/5) | 76,8% (37,7%, 5/5) | 18,7% (32,1%, 5/5) / 27,0% (36,3%, 5/5) |
| Índice · seleção, 500 | 36,7% (13,5%, 5/5) | 37,1% (39,4%, 5/5) | 9,1% (11,6%, 5/5) / 11,1% (39,8%, 5/5) |
| Índice · seleção, 200 | 28,7% (14,3%, 5/5) | 27,5% (5,4%, 5/5) | 13,4% (14,7%, 4/5) / 8,7% (11,5%, 3/5) |

A melhora mais clara no tempo total é a câmera de perto com 500 peças. A mediana do controle e da variante ficou em 22,45 → 18,35 ms no B e 38,88 → 28,80 ms no C. O índice melhorou o quadro síncrono em todos os pares de seleção. Aos 500 no C, os 37,1% ficaram dentro do p80 de 39,4% do A/A. Latência de seleção ficou dentro do p80 de A/A nas quatro combinações.

No arrasto de peça a grande variação do A/A deixa os ganhos de latência inconclusivos. Com 200 peças e o protótipo de conexões, o ganho pareado foi de 5,2% no B e 6,2% no C, com três pares melhores em cada. Com 500 e o índice de seleção, houve 3,7% de aumento no B e 9,2% de redução no C. O p80 de A/A nesses casos variou de 13,6% a 58,4%.

### Confirmação em janela sobre a v2.7

| Gesto com 500 peças | B · quadro síncrono | C · quadro síncrono | B / C · evento→quadro |
| --- | ---: | ---: | --- |
| Conexões · câmera perto | 7,25 → 1,15 ms, ganho de 81,7% (A/A p80 de 42,8%, 5/5) | 10,62 → 1,80 ms, 82,3% (32,7%, 5/5) | 21,9% (42,2%, 5/5) / 43,8% (40,3%, 4/5) |
| Índice · seleção | 17,33 → 13,40 ms, ganho de 28,1% (A/A p80 de 31,1%, 5/5) | 26,30 → 15,95 ms, 43,5% (27,9%, 5/5) | −5,9% (32,2%, 2/5) / 20,8% (30,6%, 4/5) |

**Cadência do arrasto de peça com Shift, 200 peças.** Na otimizada e no protótipo de conexões, as medianas das tomadas foram 24,6 → 23,0 FPS no B e 13,2 → 11,6 FPS no C. O protótipo ficou à frente em três de cinco pares de cada perfil. O pior A/A foi 68,3% no B e 50,4% no C. A série fica abaixo da meta de 60 FPS no B e o ganho de cadência ficou inconclusivo. A afinidade e o arranjo dos encaixes desta pista são diferentes dos da F34.

### Fita determinística da F40 aplicada ao editor

A decisão usa a fita da F40 (`ac7cfa8`) adaptada para despachar os eventos do editor. Cada cenário abre três iframes da mesma origem, duas cópias do controle e uma do protótipo. O roteiro usa o mesmo timestamp sintético e o mesmo evento em cada posição. A ordem das instâncias gira por posição e se inverte a cada outra posição. A thread principal de cada renderizador fica na CPU 20, dentro do conjunto 20–27. O navegador continua em janela no Xvfb e em Canvas software.

Cada par tem três replays aquecidos por variante. O roteiro mede a emissão de comandos do editor, desde a entrada em `quadro`, e depois copia e lê um pixel central para sincronizar o Canvas como na F40. O cronômetro cobre emissão e leitura na mesma chamada. As tomadas de janela complementam a fita com a cadência e a espera até o RAF. Calculamos a mediana das três repetições para cada posição e comparamos com a média das duas instâncias A na mesma posição. Depois calculamos a mediana dos deltas da rodada. Para aprovar, a mediana do ganho precisa superar o maior desvio A/A das cinco rodadas e a variante precisa vencer pelo menos quatro delas.

| Base | Protótipo e gesto | B | C |
| --- | --- | --- | --- |
| `0741412` | Câmera perto, 500 peças | 16,35 → 11,45 ms · +28,4% (A/A 9,9%, 5/5) | 27,22 → 18,90 ms · +26,9% (A/A 10,3%, 5/5) |
| `0741412` | Zoom perto, 500 peças | 14,90 → 11,85 ms · +23,0% (A/A 11,3%, 5/5) | 28,30 → 20,65 ms · +24,0% (A/A 9,1%, 5/5) |
| `0741412` | Arrasto de peça, 200 peças | 71,72 → 71,45 ms · +2,8% (A/A 7,1%, 4/5) | 130,40 → 125,60 ms · +3,3% (A/A 9,3%, 5/5) |
| `0741412` | Seleção em grupo, 200 peças | 35,35 → 34,90 ms · +2,5% (A/A 5,0%, 3/5) | 50,60 → 50,15 ms · +0,8% (A/A 3,8%, 4/5) |
| `0741412` | Seleção em grupo, 500 peças | 42,05 → 42,00 ms · +3,0% (A/A 6,1%, 5/5) | 69,52 → 67,90 ms · +2,7% (A/A 4,2%, 5/5) |
| `96ccda2` | Câmera perto, 500 peças | 14,82 → 10,50 ms · +23,1% (A/A 10,6%, 5/5) | 23,93 → 17,05 ms · +26,7% (A/A 15,0%, 5/5) |
| `96ccda2` | Zoom perto, 500 peças | 17,20 → 13,05 ms · +21,2% (A/A 13,1%, 5/5) | 40,25 → 30,10 ms · +24,9% (A/A 12,5%, 5/5) |
| `96ccda2` | Arrasto de peça, 200 peças | 29,12 → 28,30 ms · +3,6% (A/A 8,2%, 5/5) | 51,88 → 49,45 ms · +5,6% (A/A 8,2%, 5/5) |
| `96ccda2` | Seleção em grupo, 200 peças | 31,60 → 32,05 ms · +1,3% (A/A 8,6%, 3/5) | 49,13 → 46,90 ms · +2,6% (A/A 7,3%, 5/5) |
| `96ccda2` | Seleção em grupo, 500 peças | 39,50 → 38,65 ms · +4,7% (A/A 3,7%, 4/5) | 72,17 → 70,50 ms · +5,2% (A/A 4,0%, 5/5) |

Foram 20 séries de cinco pares com 16 posições medidas por par, somando 1.600 posições comparadas. A mediana é calculada sobre três repetições por posição. O A/A da tabela é o pior entre as cinco medianas das diferenças absolutas por posição. A fita oscilou de 3,7% a 15,0% no pior A/A conforme a variante, o perfil e o cenário. Os tempos da tabela são medianas marginais. O percentual é a mediana pareada e pode divergir da divisão direta desses dois tempos.

**Conexões passam.** Na v2.7, a câmera perto com 500 peças ganhou 28,4% no B e 26,9% no C. O zoom ganhou 23,0% e 24,0%. Os dois gestos ganharam os cinco pares em ambos os perfis, acima do A/A. O rascunho local `pr/editor-conexoes-visiveis` tem SHA `9183ca27cd01b761fa84d75e1abc4d620f91e130`, filho de `0741412`, com autor e committer Marco Antonio Leal Lobão.

**Índice fica no spike.** Com 500 peças, a otimizada ganhou 4,7% no B e 5,2% no C acima do A/A. Na v2.7, 3,0% e 2,7% ficaram dentro do A/A de 6,1% e 4,2%. Medindo só a emissão, a v2.7 ganhou 11,5% no B e 19,9% no C. A leitura de pixel fez parte da métrica de decisão, como na F40.

[Medições da fita](fita.jsonl.gz) · [Pares da otimizada em janela](pares-otimizado.jsonl.gz) · [Pares sobre a v2.7 em janela](pares-v27.jsonl.gz) · [Cadência do arrasto](cadencia.jsonl.gz)

## Igualdade com a v2.7

Cada protótipo teve **zero divergências de RGBA e de estado em 925 quadros**, em 33 cenários sobre `0741412`. A amostra inclui os quadros de dentro dos gestos, a soltura e a cauda animada da roda. As pistas mistas exercitam também DPR 2, peças animadas, portais e Setas do Sentido da Pista. As pistas sintéticas em DPR 1 cobrem enquadramentos perto e longe, gerar e abrir código, a recusa com 500 peças e desfazer.

[Hashes por quadro e por estado](prova-rgba.jsonl.gz)

`conferir.mjs` também encontrou os mesmos estados amostrados e assinaturas físicas nas duas variantes. Foram 200 bolinhas por caso, com semente `123456789`. Cima1 e Maratona rodaram seis segundos, com leitura a cada passo. Portal e Encontro rodou 25 segundos, com leitura a cada seis passos. As assinaturas foram `e919f151`, `a9ebf988` e `e8d73264` nos três casos.

[Referência física comparada nas duas variantes](fisica-v27.json.gz)
