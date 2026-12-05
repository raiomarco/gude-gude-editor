# F49 · Cache por peça reduz em 9–10% a latência do arrasto no perfil B

Medição de 05/12/2026 no surge. A amostra usa a v2.7 `0741412` do Felps e a integrada `8203efb`. O limite de cadastro e de código é de **200 peças**. Por isso, o perfil de 200 peças e o perfil no máximo aceito usam a mesma contagem. Há duas cargas de 200 para medir a diferença de composição da pista.

## Onde a análise rápida gasta tempo

Perfil B, CPU 4× e Canvas 2D em software. Duas passagens de 24 movimentos por carga. O cronômetro começa em `montarPista` e termina ao sair da análise rápida. Percentuais usam a soma dos tempos de montagem da coluna. As linhas arredondam e incluem o custo das marcas de instrumentação. O perfil V8 em paralelo atribuiu 48,2% das amostras associadas aos módulos do app a `blocos.js` no cenário de retas e 45,3% no misto.

| Etapa | 200 retas e terminais, longe | 200 peças mistas, perto |
| --- | ---: | ---: |
| Geometria no mundo, exceto paredes | 4,57 ms · 34,9% | 11,01 ms · 27,1% |
| Pontas e encaixes | 2,77 ms · 21,2% | 4,47 ms · 11,0% |
| Transformação de paredes e contornos | 1,84 ms · 14,0% | 6,14 ms · 15,1% |
| Cruzamentos e erros de sobreposição | 1,41 ms · 10,8% | 10,56 ms · 26,0% |
| Encontros e recorte de paredes | 0,89 ms · 6,8% | 0,00 ms · 0,0% |
| Limites da pista e campo fixo do editor | 0,69 ms · 5,3% | 4,27 ms · 10,5% |
| Avisos de encaixe | 0,62 ms · 4,7% | 0,82 ms · 2,0% |
| Choques no ar, com o intervalo da v2.7 | 0,01 ms · 0,1% | 2,92 ms · 7,2% |
| Validação, portais, caminho e demais transições | 0,29 ms · 2,2% | 0,47 ms · 1,2% |
| **Total** | **13,08 ms** | **40,67 ms** |

O tempo de encontros na pista mista inclui o atalho que a v2.7 usa durante o arrasto quando a montagem anterior mede 8 ms ou mais. Os choques são recalculados no máximo a cada 120 ms. O tempo da tabela é a média sobre todos os movimentos, incluindo os quadros em que o editor reaproveita a lista anterior.

### O que pode ser reaproveitado

- A geometria local por tipo e parâmetros já tem cache. A montagem ainda normaliza parâmetros, refaz pontas e transforma as zonas, o piso, as paredes e o caminho das peças paradas para coordenadas do mundo. Também prepara contornos fechados usados só para os lados das rampas, que estão desligados na análise rápida.
- A junta de uma peça movida pode mudar a largura de entrada da vizinha. O encaixe duplo também pode esticar ou encolher uma reta parada. O cache precisa invalidar essas formas. Os portais, os índices de peças e o caminho geral ainda são montados na ordem original.
- A grade de cruzamentos e a grade dos encontros nascem de novo. Um recorte local precisa considerar a vizinhança antiga e a nova e a propagação de pontas soltas. O encaixe é guloso e pode disputar a mesma entrada com uma saída posterior. A caixa do campo também pode perder um extremo que pertencia à peça movida.

## Ideias testadas

1. **Cache por peça durante o gesto.** O primeiro protótipo guarda zonas, piso, paredes e caminho transformados e pula o cálculo dos contornos de rampa sem uso. O segundo acrescenta pontas no mundo e mantém a montagem dos encaixes em ordem. A foto vale só durante o arrasto de uma peça. A largura recebida invalida a forma, e as mudanças nas coordenadas e parâmetros invalidam também as pontas.
2. **Recalcular as vizinhanças antiga e nova.** A proposta é guardar a grade das peças paradas, reavaliar pares em que a geometria mudou e emitir resultados na ordem da montagem. Fica como hipótese. O recorte de encontros e a disputa de entradas precisam de invalidação transitiva.
3. **Adiar avisos.** A v2.7 já limita os choques a 120 ms, mas o quadro usa a lista de choques para pintar a área quando um dos canhões está selecionado. Campo e sobreposição também alimentam o destaque vermelho no movimento. Adiar esses resultados para a soltura troca o estado e pode trocar o RGBA do gesto.

## Medição determinística

A bancada reaproveita a fita de gestos da F42 e o pareamento quadro a quadro do repasse determinístico. O navegador roda com janela X11, Canvas e raster em software e escopo de 4 GiB. Chromium 159.0.8154.6 usa CPUs 20–27, thread principal do renderizador na CPU 20. Node 26.13.1 e Xvfb usam a CPU 28. A prova de igualdade usa Chromium headless nas CPUs 24–27. Parte da fita rodou enquanto a prova usava esse conjunto. O renderizador medido ficou na CPU 20, e a variação observada entra no A/A.

O perfil B usa CPU 4× e o C usa 6×. Cada perfil tem cinco rodadas de A1, A2 e variante. Cada rodada mede três repetições, com ordem alternada por posição e RAF comum. O cronômetro começa antes de despachar `pointermove`, passa pelo quadro e termina após copiar e ler um pixel para sincronizar o Canvas. A mediana das três repetições representa cada uma das 16 posições. O controle de cada posição é a média de A1 e A2. O relatório usa a mediana dos deltas das cinco rodadas e o maior A/A dessas rodadas. O relógio de aplicação da fita é sintético e o cronômetro da medição usa o relógio real.

A fita mista da F42 parte de 200 registros e fica com 195 peças após o editor unificar saídas de portal com canal repetido. Ela entra como carga complementar. A verificação de estado e a carga mista suplementar do perfil dão canais próprios aos pares de portais, preservando as 200 peças no editor.

### Contra a otimizada

| Pista e perfil | Evento → Canvas sincronizado | Ganho · pior A/A · pares melhores | Ganho do quadro síncrono · pior A/A |
| --- | ---: | ---: | ---: |
| Retas, B | 40,98 → 37,00 ms | 9,4% · 7,3% · 5/5 | 20,5% · 11,4% |
| Retas, C | 58,28 → 51,75 ms | 6,8% · 7,1% · 5/5 | 20,2% · 14,6% |
| Mista, B | 101,07 → 94,50 ms | 10,4% · 9,9% · 5/5 | 17,4% · 9,4% |
| Mista, C | 149,52 → 133,20 ms | 9,9% · 6,1% · 5/5 | 16,5% · 5,9% |

O quadro síncrono melhorou acima do ruído nas quatro combinações. No tempo total, o cenário de retas no C ficou dentro do A/A. A primeira versão do cache, com formas e paredes, ganhou 7,0% e 8,6% nas duas rodadas exploratórias de retas no B, com A/A de 3,9% e 6,0% quando se desconsidera a primeira posição de movimento fria. A matriz oficial inclui essa posição em todas as rodadas.

### Contra a v2.7

Este comparativo mede a versão integrada com o cache. A diferença também inclui as otimizações que já estavam em `8203efb`.

| Pista e perfil | Evento → Canvas sincronizado | Ganho · pior A/A · pares melhores | Ganho do quadro síncrono · pior A/A |
| --- | ---: | ---: | ---: |
| Retas, B | 120,70 → 39,55 ms | 67,0% · 4,7% · 5/5 | 77,5% · 7,5% |
| Retas, C | 210,07 → 69,40 ms | 66,7% · 9,1% · 5/5 | 78,1% · 7,3% |
| Mista, B | 159,80 → 96,70 ms | 38,8% · 10,9% · 5/5 | 57,4% · 8,4% |
| Mista, C | 221,05 → 137,55 ms | 40,0% · 10,0% · 5/5 | 55,7% · 7,2% |

[Perfis e tempos por etapa](perfis.jsonl.gz) · [Cinco pares por base, pista e perfil](pares.jsonl.gz)

## Igualdade durante e depois do gesto

Cada comparação captura 20 quadros, incluindo a entrada, os 16 movimentos e dois quadros da soltura. A bancada lê RGBA bruto e compara os hashes SHA-256. Em cada posição, também executa o codificador da aplicação e faz `assert.deepEqual` no código ou erro retornado, no rascunho, na análise inteira, no estado da seleção, na câmera e no texto dos painéis. O comparador conserva `Set`, `Map`, `undefined`, números não finitos e zero negativo.

A prova fixa a fase de desenho e roda com DPR 1 e 2. Duas séries atribuem 2 ms e 9 ms à medição interna dos encontros, para exercitar os ramos com e sem recorte durante o gesto. Uma terceira deixa o relógio interno real. Nessa terceira, o comparador guarda o cronômetro `msDosEncontros` como diagnóstico separado. A v2.7 usa esse cronômetro para decidir se recalcula o recorte. Uma divergência do diagnóstico pode ocorrer com geometria, avisos e pixels idênticos.

Os roteiros cobrem portais e peças animadas, ímã, troca da largura na junta, borda do campo e dois canhões. O roteiro de recorte desliga o ímã para a reta atravessar fisicamente outra reta. O controle registrou 0 → 3 → 4 trechos cortados durante o arrasto. No roteiro do canhão selecionado, a v2.7 alternou entre zero e um choque e mudou o aviso de pouso entre “algumas caem” e “caem da pista”.

Após o arrasto de retas, a prova abre **Testar**, usa o botão **Largar** e confere as 200 bolinhas a cada passo. Aos 360 passos, a assinatura foi `9a30f086`. As posições, velocidades, rotações e assinaturas dos 361 estados, incluindo o inicial, deram SHA-256 `458291094942800393f869843413a4d686c959b7f113de4c7db983f0279b096e` na v2.7, na otimizada e no cache.

O candidato igualou a v2.7 em **880 quadros**, incluindo 280 com relógio interno real. A integrada sem o cache igualou 560, o rascunho sobre a v2.7 igualou 200 e o A/A real entre duas cópias da v2.7 igualou 120. Em uma série nativa de choques em DPR 1, o recorte rodou em 16 movimentos de uma tomada e ficou desativado nas outras duas. As três produziram o mesmo estado do editor e o mesmo RGBA. Os ramos forçados de 2 ms e 9 ms incluíram o cronômetro interno no `deepEqual`.

[Hashes de RGBA e estado, diagnóstico de encontros e física](provas.jsonl.gz)

## Entrega local

- `fix/otimizado-arrasto` · `c346370f2d1febfb2a7098d061440a53cabac70a` sobre a integrada `8203efb`.
- `pr/editor-cache-arrasto` · `18df737ac4702742dc46887ab79387c4129e2b95`, filho de `0741412`. O porte preserva a transformação separada do piso da v2.7. Autor e committer são Marco Antonio Leal Lobão.
- `spike/arrasto-montagem` · relatório, roteiro e evidências.

A paridade na RTX fica pendente para a liderança. O ensaio de tempo compara o candidato integrado às duas bases. O porte local tem prova de paridade e física em software.

## Reprodução

Use uma pasta temporária própria no surge. O script reaplica os ganchos da bancada ao roteiro local da F42. As requisições da página ficam na origem de loopback. O cenário padrão da fita usa cinco rodadas nos perfis B e C.

```bash
pasta=$(mktemp -d /tmp/gude-f49.XXXXXX)
roteiro="$PWD/bancada/arrasto-montagem/executar.sh"

systemd-run --user --unit=gude-f49-perfil --collect --working-directory="$PWD" \
  --setenv=F49_TEMP="$pasta" --setenv=F42_CASOS=longe,mista \
  "$roteiro" perfil "$pasta/perfil.jsonl"

base=8203efb
systemd-run --user --unit=gude-f49-fita --collect --working-directory="$PWD" \
  --setenv=F49_TEMP="$pasta" --setenv=F42_BASE="$base" \
  "$roteiro" fita "$pasta/pares-$base.jsonl" c346370

systemd-run --user --unit=gude-f49-prova --collect --working-directory="$PWD" \
  --setenv=F49_TEMP="$pasta" --setenv=F42_BASE=0741412 --setenv=F49_DPR=2 \
  --setenv=F49_CUSTO=2 --setenv=F42_CASOS=longe,mista,recorte,choque,campo,largura \
  "$roteiro" prova "$pasta/prova.jsonl" 8203efb c346370 18df737
```

Repita a fita com `F42_BASE=0741412`. Na prova, use `F49_DPR=1` e `F49_DPR=2` em execuções separadas e `F49_CUSTO=2`, `9` ou `real` conforme o ramo. Para o A/A com relógio real, passe `0741412` também entre as variantes. O sumário Python lê JSONL descompactado.
