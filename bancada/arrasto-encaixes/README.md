# F56 · Encaixes e cruzamentos durante o arrasto

Perfil B no surge em 06/12/2026, com CPU 4× e Canvas 2D em software. A referência integrada foi `otimizado-2.7` em `316d0cf`, com 200 peças nas duas pistas. Cada coluna soma 48 movimentos. O denominador é a análise rápida do editor, da montagem até o fim dos avisos.

| Etapa | Retas e terminais | Pista mista |
| --- | ---: | ---: |
| Pontas e encaixes | 2,72 ms · 24,0% | 4,17 ms · 11,1% |
| Cruzamentos e erros de sobreposição | 2,21 ms · 19,5% | 13,26 ms · 35,4% |
| Encontros e recortes | 0,43 ms · 3,8% | 0,00 ms · 0,0% |
| Choques no ar | 0,01 ms · 0,1% | 4,15 ms · 11,1% |
| **Análise rápida** | **11,32 ms** | **37,47 ms** |

O perfil usa o relógio real da aplicação e inclui movimentos que reaproveitam o aviso de choque anterior. A pista mista acionou o atalho do recorte. Na v2.7, a última medição dos **encontros** decide se o recorte roda durante o gesto, com limiar de 8 ms. O intervalo de 120 ms pertence ao **aviso de choques no ar**. As duas decisões continuam no editor.

## O que uma peça movida fazia recalcular

- **Encaixes.** As pontas no mundo já eram reaproveitadas pela F49. A montagem validava os parâmetros, recriava a grade de entradas e procurava candidatos de todas as saídas. A geometria da disputa entre peças paradas é repetida. A ocupação precisa seguir a ordem original porque uma saída movida pode roubar a vaga de outra e alterar as escolhas seguintes.
- **Cruzamentos.** A montagem recriava a grade de caixas, buscava e ordenava vizinhos e descartava pares de duas peças de pista. Para os pares restantes que passavam pelos filtros, encolhia zonas, testava polígonos e podia refazer contornos convexos. Pares com as duas geometrias intactas repetiam a mesma interseção. A largura de entrada de uma peça parada pode mudar ao encaixar, e o ímã duplo pode esticar uma reta parada.
- **Encontros.** Quando executados, recriam a grade de pisos, examinam as paredes e propagam o recorte pelas pontas soltas. Um piso deslocado altera o que conta como chão dos dois lados de uma parede de outra peça. A F56 manteve esse percurso da v2.7.

## Ideias testadas

1. **Reaproveitar o resultado dos pares de cruzamento** (`5dfb085`). É a primeira hipótese testada. A primeira zona no mundo identifica a forma preparada, que muda quando muda a posição, qualquer parâmetro relevante ou a largura recebida. As chaves são fracas e o resultado guarda inclusive os pares sem contato. A montagem segue refazendo os filtros de encaixe e a ordem dos erros. Na sonda exploratória com dois pares no B, o ganho de ponta a ponta foi −0,8% nas retas e +5,5% na mista, com A/A de até 28,7% e 26,5%. A sonda usou a fita mista original da F49, com 195 peças após consolidar portais repetidos.
2. **Indexar as entradas pela coordenada horizontal** (`ad3208c` e `1b70052`). Ordena as entradas por x, usa busca binária para a faixa da saída e filtra y. A função `conectados` continua sendo a decisão de distância e ângulo. Entre as entradas elegíveis, vence a primeira na ordem de montagem. O oráculo local exercitou 1.500 arranjos sintéticos com disputas, coordenadas extremas e casos nos limites da tolerância e das células.
3. **Consultar só os tipos que podem gerar erro** (`7db9d3c`). A grade para peças de pista contém só as especiais, como a largada e a roleta. Da última especial em diante, uma peça de pista já sabe que o laço só descartaria pares. A lista de erros continua seguindo a ordem original dos blocos. Esta triagem reaproveita uma ideia do rascunho `pr/editor-setas`.

As três mudanças compõem a candidata `1b70052a432450abad6b37683a0b27e98efa4b67`. A prova fixa somente os relógios da bancada. O código do editor, o intervalo dos choques, o limiar dos encontros e o código da física seguem na implementação da base.

## Fita determinística e controle A/A

Cada perfil, B com CPU 4× e C com CPU 6×, usa cinco rodadas por pista. A1, A2 e candidata rodam em três iframes, na mesma posição da fita e com a ordem alternada a cada evento. Cada rodada tem três repetições e usa a mediana de cada uma das 16 posições. O controle por posição é a média de A1 e A2. O resumo usa a mediana dos ganhos entre as cinco rodadas e o maior delta A/A dessas rodadas. A duração de ponta a ponta vai do evento ao Canvas sincronizado por leitura de um pixel. O quadro síncrono mede o callback do RAF que também refaz a análise pendente. A aplicação segue o relógio da fita, e o cronômetro da latência usa o relógio real.

| Pista e perfil | Evento → Canvas sincronizado | Ganho · pior A/A · pares melhores | Ganho do quadro síncrono · pior A/A |
| --- | ---: | ---: | ---: |
| Retas, B | 36,77 → 36,40 ms | 1,3% · 6,1% · 5/5 | 6,0% · 12,4% |
| Retas, C | 45,68 → 44,55 ms | 1,2% · 6,1% · 5/5 | 7,3% · 10,9% |
| Mista, B | 83,35 → 77,35 ms | 9,6% · 6,3% · 5/5 | 15,3% · 9,2% |
| Mista, C | 92,30 → 83,20 ms | 9,5% · 9,4% · 5/5 | 16,4% · 16,4% |

Na mista B, os cinco ganhos de ponta a ponta passaram do maior A/A da série. Na mista C, a mediana passou o controle por 0,09 ponto percentual. Nas retas, as duas métricas ficaram dentro do A/A. A carga de um minuto esteve entre 6,3 e 13,8 nas tomadas da fita oficial. A sonda isolada do cache pegou concorrência maior em CPU e ficou dentro do A/A.

[Tempos por etapa](perfil.jsonl.gz) · [Sonda isolada](sonda-pares.jsonl.gz) · [Cinco pares por pista e perfil](pares.jsonl.gz)

## Igualdade no arrasto e no Testar

Cada comparação usa 20 quadros por cenário, da abertura até dois quadros de soltura, com checagem de todo o estado a cada evento. O `assert.deepEqual` cobre rascunho, análise, avisos, erros, encaixes, câmera, seleção, código gerado ou erro de codificação e textos dos painéis. A imagem é lida como RGBA bruto e comparada por SHA-256. O relógio do RAF também fixa o instante dos choques no ar.

| Configuração | Candidata × v2.7 | Integrada × v2.7 | A/A v2.7 |
| --- | ---: | ---: | ---: |
| DPR 1, 2 ms | 140/140 | 140/140 | 140/140 |
| DPR 1, 9 ms | 140/140 | 140/140 | 140/140 |
| DPR 2, 2 ms | 140/140 | 140/140 | 140/140 |
| DPR 2, 9 ms | 140/140 | 140/140 | 140/140 |

As sete pistas cobrem retas, mista com portais e setas, recorte de paredes, choques de canhão, campo, mudança de largura e erros de sobreposição. No recorte, o gesto produziu trechos cortados a 2 ms e ficou com zero cortes durante o movimento a 9 ms. O aviso de choque alternou entre zero e um. No caso de sobreposição, a referência começou com os erros dos pares 51–52 e 53–54, depois manteve só 53–54. Os mesmos eventos geraram os mesmos erros e pixels na candidata.

A prova de física abre **Testar** após o arrasto de retas e aciona **Largar**. As 200 bolinhas coincidiram na v2.7, na integrada e na candidata, em 361 estados, incluindo o inicial. A assinatura no passo 360 foi `9a30f086` e o SHA-256 das posições, velocidades, rotações e assinaturas foi `458291094942800393f869843413a4d686c959b7f113de4c7db983f0279b096e`.

A unidade da matriz retornou 127 após gravar os 84 registros. A conferência dos arquivos confirmou todos os hashes e o serviço finalizou sem deixar Chromium, Xvfb ou linha de carga ativos. A reexecução do cenário de recorte com o launcher final encerrou com sucesso e conferiu outros 80 quadros nos dois DPRs e nos dois custos.

A prova de RGBA na RTX está pendente.

[Estado e RGBA por quadro, controles e assinaturas de física](provas.jsonl.gz) · [Rechecagem do recorte](rechecagem.jsonl.gz)

## Porte sobre a v2.7

A aplicação direta do diff em `blocos.js` falha sobre `0741412`. O cache novo usa as formas reaproveitadas pela F49, e a busca usa o código de encaixes e a grade de cruzamentos da integrada. O teste local com `git merge-tree --write-tree` do pré-requisito `pr/editor-cache-arrasto` (`18df737`), já portado para a v2.7, encontrou conflito em `editor.js` com o PR 10 (`d099734`) e em `blocos.js` com o PR 11 (`a422b5f`). Com o PR 14 (`93faaa5`), esse merge do pré-requisito foi limpo. O pacote medido depende desses encaixes da integrada e precisa ser recomposto depois das mudanças conflitantes.

## Entrega local

- `fix/otimizado-encaixes` em `1b70052a432450abad6b37683a0b27e98efa4b67`, sobre `316d0cf`. A mista B passou claramente do A/A.
- `spike/arrasto-encaixes` contém os commits de cada ideia, a prova e as medições.
- O porte conflita com os PRs 10 e 11. A entrega fica local, sem branch `pr/*` para esta frente.

## Reprodução

Os roteiros locais da F49 (`33edc71`) e da F50 (`fe269a5`) são extraídos por [preparar.sh](preparar.sh). O perfil adapta as marcas aos pontos da montagem otimizada. A fita preserva as posições e a alternância da F49, com canais únicos na mista para manter 200 peças efetivas. A prova usa a leitura de RGBA da F50 e acrescenta um arrasto que separa um par sobreposto enquanto um segundo par estacionário continua sobreposto.

```bash
export F42_TEMP=$(mktemp -d /tmp/gude-f56.XXXXXX)
roteiros="$PWD/bancada/arrasto-encaixes"
"$roteiros/preparar.sh"

systemd-run --user --wait --unit=gude-f56-perfil --collect --working-directory="$PWD" \
  --setenv="F42_TEMP=$F42_TEMP" --setenv=F49_CUSTO=real \
  "$roteiros/executar.sh" perfil "$F42_TEMP/perfil.jsonl"

systemd-run --user --wait --unit=gude-f56-matriz --collect --working-directory="$PWD" \
  --setenv="F42_TEMP=$F42_TEMP" --setenv=F42_BASE=0741412 \
  "$roteiros/executar.sh" matriz "$F42_TEMP/provas.jsonl" 1b70052 316d0cf 0741412

systemd-run --user --wait --unit=gude-f56-fita --collect --working-directory="$PWD" \
  --setenv="F42_TEMP=$F42_TEMP" --setenv=F42_BASE=316d0cf \
  "$roteiros/executar.sh" fita "$F42_TEMP/pares.jsonl" 1b70052

taskset -c 28 node "$roteiros/conferir-pontas.mjs" "$F42_TEMP/316d0cf" "$F42_TEMP/1b70052"
python3 -I "$F42_TEMP/resumir.py" "$F42_TEMP/"{perfil,pares,provas}.jsonl
```

O Chromium 159.0.8154.6 roda em janela X11 no Xvfb, com Canvas 2D e rasterização em software, CPUs 20–27 e limite de 4 GiB. O renderizador da fita fica com a thread principal na CPU 20. Node 26.13.1 e Xvfb usam a CPU 28.
