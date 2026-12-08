# F76 · A máscara local aumenta o FPS com cortes no Testar 3D

A revisão `1fd1c5f` ganhou **40,4% a 85,9% de FPS em janela** nos perfis B e C. O tempo da fita inteira ficou dentro do A/A. A sonda limita a máscara ao software conhecido, com desvio de até 1,53 px e recorte original de pelo menos 10% da camada. O commit local `a7521bf` em `fix/otimizado-sombra-plataforma` aplica o mesmo `desenho.js` diretamente sobre `3d3cd1d`.

Bancada de 07/12/2026 no surge. A referência visual e física é a v2.7 (`0741412`). A base de desempenho é `otimizado-2.7` (`3d3cd1d`), com `?worker=1` nos dois lados.

## A cópia da sombra concentra o custo dos quadros com cortes

Na v2.7, `preparar` cria um canvas para a caixa da pista com 1.400 unidades de margem de cada lado. A escala é `min(0,35, sqrt(9e6 / área))`. O desenho desloca os polígonos do piso pela luz e pela projeção da câmera, preenche e traça os contornos com preto e aplica `blur((8 + 0,35 × altura da plataforma) × escala)` em pixels da camada, arredondado a duas casas. A preparação usa a escala antes de arredondar as dimensões do canvas. O corte recalcula a escala como `canvas.width / larguraNoMundo`. Na Maratona, a camada mede 2.571 × 3.501 px e o filtro do corte é `blur(1.03px)`. Na Tudo Caro, mede 3.305 × 2.723 px e usa `blur(1.53px)`.

O primeiro quadro que recebe um ID de bloco recém-caído fotografa o bloco se couber no fade, invalida os ladrilhos vizinhos e apaga a sombra uma vez. `tirarBlocoDoDesenho` faz três operações filtradas com `destination-out` sobre a camada existente, um preenchimento e dois traços. O primeiro traço mede `2 × BEIRADA` e o segundo mede `3 × raio`, em unidades da pista. Preservar a ordem mantém o alfa nas sobreposições e nos cortes acumulados. Todo quadro reaproveita a camada e copia o canvas inteiro depois de pintar o cenário, antes da plataforma e das bolinhas que passam na frente. A sombra só é preparada de novo quando o desenho é preparado.

Na v2.7, as operações de corte usam o canvas inteiro como limite. A F72 já limita a área em software, de `(0, 0)` até depois da borda direita e inferior do bloco, com folga para o maior traço e seis vezes o raio do filtro. A RTX continua usando a camada integral. A F73b preserva a sequência de composição na RTX e limpa o canvas do quadro a partir do primeiro corte, inclusive na Tudo Caro.

No trace da F75 (`afd9089:bancada/3d-perfil-2/README.md`), a chamada de cópia concentrou 43,4% da CPU rastreada da Maratona e 47,2% da Tudo Caro, com cortes. Sem cortes ficou perto de 0,1% nas duas pistas. Na fita, retirar a cópia eliminou de 20,2% a 28,4% do tempo por quadro no perfil B. Retirar só os comandos de borrado eliminou 8,9% e 5,9% nos testes com cortes. Os valores se sobrepõem e o trace e a fita usam agendas de corte diferentes.

A sonda ampliada da F76 aqueceu a camada e separou os cronômetros. Com a base, a emissão dos comandos de corte levou 0,7 ms de mediana na Maratona e 1,0 ms na Tudo Caro. O `drawImage` seguinte levou 123,0 ms e 116,2 ms, antes da leitura dos pixels. Foi nessa cópia que os comandos pendentes do canvas da sombra tiveram de produzir pixels. O código histórico do Chromium também registra o clipe inteiro como área alterada quando há filtro. [Sonda ampliada](evidencias/sonda-ampla.jsonl.gz) · [Código do Chromium](https://chromium.googlesource.com/chromium/src/+/8e12d2c62671c1c8a4002dff6a6e7fdbd1f3a97d/third_party/blink/renderer/modules/canvas/canvas2d/base_rendering_context_2d.h#570)

## O recorte da geometria mudou pixels na sonda ampliada

1. **Fechar o recorte pelos quatro lados do bloco.** O protótipo `5081462` manteve as operações, a transformação e a folga da F72. Mudou dois dos 360 quadros do piloto a 1.280 × 720, ambos da Tudo Caro em DPR 2. Alinhar o início do recorte a 128 pixels (`d8fa714`) repetiu as duas diferenças. O controle `3d3cd1d` repetiu os 90 quadros desse caso. [Piloto](evidencias/piloto-caixa.jsonl.gz) · [Repetição](evidencias/piloto-alinhado.jsonl.gz)
2. **Manter a esquerda em zero e subir só a borda superior.** Na sonda de oito cortes, mover só o limite esquerdo reproduziu as diferenças de alfa do retângulo fechado. Mover só o topo repetiu todos os pixels de alfa da camada. O limite horizontal da F72, a margem, a escala, os três passos e o `drawImage` permanecem iguais. O retângulo atingiu de 2% a 23% da área usada pela F72 nos oito cortes. O caminho experimental é `722f778` e usa a sonda de software já existente. [Sonda da camada](evidencias/sonda-sombra.jsonl.gz)
3. **Encurtar a cópia pela vista ou guardar a composição pronta.** A F72 já testou encurtar o retângulo amostrado e a F75 testou recortar a cópia por faixas. As duas abordagens tiveram diferenças de RGBA. Guardar cenário e sombra juntos pode poupar uma composição com câmera parada, mas a câmera em movimento muda escala e origem mesmo sem novo corte. A camada da sombra em si já é reaproveitada.

Na sonda, o recorte fechado mudou até seis pixels de alfa em uma camada de cerca de 9 milhões de pixels. Uma âncora de 1 × 1 no `(0, 0)`, somada à caixa recortada, também repetiu o alfa dos oito cortes. Ela conservou a caixa delimitadora da F72. Foi descartada pelo custo observado na cópia da sonda.

Na rodada ampliada, a faixa vertical repetiu o RGBA bruto nos 32 cortes da Maratona e nos 17 primeiros da Tudo Caro. No bloco 85 da Tudo Caro, o alfa mudou em 16 pixels, com variação de uma unidade nos pixels registrados como exemplo. Aplicado sozinho, o corte repetiu a diferença com o topo alinhado desde 16 até 1.024 pixels. A âncora em `(0, 0)` repetiu o controle e conservou a maior parte do custo. A diferença do bloco 85 persistiu nos cortes seguintes da sequência. A F22 também observou 16 pixels diferentes em outro corte quando fixou só o eixo X na v2.0 (`eee6abc:bancada/prs/queda-sombra.md`). [Sonda ampliada](evidencias/sonda-ampla.jsonl.gz) · [Isolamento do bloco 85](evidencias/sonda-85.jsonl.gz)

No bloco 85 da v2.7, o preenchimento e o primeiro traço repetiram o alfa com a faixa vertical. A diferença apareceu no terceiro passo, o traço de largura `3 × raio`. [Isolamento dos três passos](evidencias/sonda-passos.jsonl.gz)

O protótipo de máscara (`613875a`) separa a cobertura da geometria do filtro. O preenchimento e cada traço são rasterizados sem filtro, nas coordenadas e na superfície originais. Cada máscara é copiada a 1:1 em uma caixa local com folga, com o mesmo `blur()` e `destination-out` da v2.7. Os três passos continuam separados e na mesma ordem. Nos sete cortes isolados, essa variante repetiu o alfa, inclusive no bloco 85 da Tudo Caro e no bloco 72 da Maratona. Borrar a máscara inteira antes de copiá-la também repetiu o alfa e conservou o custo da área grande. Converter os caminhos para coordenadas de tela antecipadamente mudou o alfa. [Comparação das máscaras](evidencias/sonda-mascara.jsonl.gz)

Com o código do protótipo, a leitura integral da camada repetiu os 89 cortes no visual padrão. No visual alternativo, com plataforma de 78 unidades, lateral negativa e luz a 227°, 83 dos 89 cortes repetiram a camada. Um pixel da Tudo Caro mudou de alfa 3 para 2 no bloco 143, com `blur(3.37px)`, e a diferença persistiu nos cinco cortes seguintes. Copiar a máscara inteira, retirar o recorte de destino ou aplicar `opacity(1)` na máscara reproduziu a diferença. A revisão `27d9cc0` limita a máscara ao raster de software da sonda e ao desvio de até 1,53 px na camada. Acima da faixa, o software usa o recorte da F72 na origem. [Leitura integral do protótipo](evidencias/prova-camada.jsonl.gz) · [Isolamento do bloco 143](evidencias/sonda-143.jsonl.gz)

A revisão `27d9cc0` repetiu o RGBA bruto em **178 cortes**, 89 em cada visual. A sonda confirmou uso da máscara em todos os cortes do visual padrão e do caminho original nos dois casos do visual alternativo. [Leitura integral da revisão](evidencias/prova-camada-final.jsonl.gz)

Na sonda isolada do visual padrão, a mediana entre emitir o corte e terminar a cópia caiu de 90,2 para 13,4 ms na Maratona e de 97,0 para 17,0 ms na Tudo Caro. Na revisão, a cópia da camada depois do corte arredondou a 0,0 ms de mediana. Essa sonda mediu a camada a 1× e alternou a ordem das duas versões em cada corte. As medições do quadro completo usam os perfis e controles abaixo. [Tempos por corte isolado](evidencias/prova-camada-final.jsonl.gz)

A fita B da Maratona expôs o custo da máscara em cortes pequenos. Nos dois quadros com corte, a revisão `27d9cc0` levou 134,5 ms contra 121,3 ms da base. O tempo aumentou 10,8% na comparação pareada, com A/A de 5,0%. A caixa da F72 cobria cerca de 4% da camada nesses cortes. Todos os 75 cortes isolados que cobriam pelo menos um décimo da camada ficaram mais rápidos com a máscara. `1fd1c5f` aplica esse limite junto com a sonda de raster e o limite de 1,53 px. [Piloto da fita B antes do limite de área](evidencias/mascara-sem-limite-fita-b-maratona.jsonl.gz) · [Área e tempo por corte](evidencias/calibracao-area.jsonl)

Com o limite de área, a máscara foi usada em 42 dos 45 cortes da Maratona e 33 dos 44 da Tudo Caro no visual padrão. Os demais cortes, inclusive os 89 do visual alternativo, passaram pela F72. Todos os **178 cortes** repetiram o RGBA da camada. [Leitura integral com limite de área](evidencias/prova-camada-area.jsonl.gz)

Também foram testados o recorte só nos dois primeiros passos e o adiamento de cortes fora da vista. O primeiro ainda mudou pixels no bloco 72 da Maratona. Recortar só o preenchimento passou nos 64 cortes da sonda. O adiamento (`b59cc7c`) repetiu o RGBA e a física na Tudo Caro a 1.280 × 720 CSS em DPR 1 e 2, inclusive no quadro com um corte pendente e no quadro da volta ao bloco. A máscara foi escolhida para medir porque reduz a área nos três passos mesmo com o corte à vista. [Sonda por passo](evidencias/sonda-dois.jsonl.gz) · [Prova de ida e volta](evidencias/prova-pendente.jsonl.gz)

Para portar o ajuste, leve a separação entre rasterização e filtro para o ponto em que a versão-alvo já apaga a sombra. Use a transformação e a largura de traço da versão-alvo ao rasterizar a máscara. Aplique o borrado à cópia em coordenadas inteiras da camada e na ordem original. Na v2.7, o primeiro corte elegível aloca o canvas da máscara, do mesmo tamanho da sombra. Isso representa cerca de 36 MB em RGBA nas pistas medidas. Os cortes seguintes reutilizam a máscara e `liberarDesenho` libera os dois canvases. O porte precisa da sua própria prova de RGBA, em especial nas cenas em que o raster acelerado depende do histórico dos quadros.

## Prova de RGBA e física

A matriz reaplica a cadência da F75 em 320 × 239, 585 × 464, 911 × 697, 1.280 × 720 e 1.920 × 1.080 CSS, em DPR 1 e 2, na Maratona e na Tudo Caro. Cada caso inclui a porteira, 48 quadros seguindo a corrida a 29,125 ms, 12 de câmera parada com a corrida em curso e 12 enquadramentos em turbos. Os casos com queda incluem quatro cortes, um deles com a câmera parada, e mais 15 quadros após o corte de um piso ocupado. A decisão interna de pintar ladrilhos alterna custos fixos de 2 e 9 ms.

Cada quadro da candidata com `?worker=1` é comparado com o SHA-256 do RGBA inteiro, a assinatura da simulação e o SHA-256 das poses da v2.7 com física na página. O roteiro também confere os IDs e passos dos cortes e a abertura. A referência da F73 (`9b17200`) usa o mesmo Chromium, duas corridas concordantes da v2.7 por caso e pelo menos cinco aberturas por caso da Maratona na RTX. A prova da Tudo Caro com cortes mantém o canvas de cada tomada desde a abertura até os últimos enquadramentos.

| Raster, casos com cortes de `27d9cc0` | Configurações | RGBA igual | Física igual | Aberturas iguais | Cortes conferidos |
| --- | ---: | ---: | ---: | ---: | ---: |
| Software | 20 | 1.800/1.800 | 1.800/1.800 | 20/20 | 80 |
| RTX 4090 Laptop | 20 | 1.800/1.800 | 1.800/1.800 | 20/20 | 80 |

A Tudo Caro com cortes na RTX repetiu os 900 quadros das dez combinações de tamanho e DPR. O Chromium 159.0.8154.6 confirmou Canvas 2D e raster acelerados na RTX e software nas outras tomadas. [Prova com cortes em software](evidencias/prova-mascara-b-queda.jsonl.gz) · [Prova com cortes na RTX](evidencias/prova-mascara-rtx-queda.jsonl.gz) · [Resumo da matriz com cortes](evidencias/prova-mascara-queda-resumo.jsonl)

A revisão com limite de área (`1fd1c5f`) repetiu os 1.800 quadros com cortes em cada raster, com RGBA, assinatura, poses e agenda de cortes idênticos. Na primeira tomada da RTX a abertura em modo Simples da Tudo Caro em 911 × 697 e DPR 2 produziu o hash `06fc2e39…`, enquanto o controle histórico tinha `f8b66c82…`. O quadro precede a criação do desenho 3D e todos os 90 quadros 3D do caso coincidiram. Em seguida, as 36 aberturas isoladas produziram `f8b66c82…`, com 12 tomadas em cada versão (`0741412`, `3d3cd1d` e `1fd1c5f`). A rechecagem completa repetiu a abertura e os 90 quadros 3D nas duas corridas da v2.7, no controle e na candidata, com cinco aberturas concordantes da v2.7. [Revisão final em software](evidencias/prova-area-b-queda.jsonl.gz) · [Revisão final na RTX](evidencias/prova-area-rtx-queda.jsonl.gz) · [Repetições da abertura](evidencias/aberturas-tudo-caro.jsonl.gz) · [Rechecagem completa](evidencias/rechecagem-abertura-completa.jsonl.gz)

Os controles sem cortes da revisão final repetiram outros 1.500 quadros em cada raster, com as 40 aberturas iguais. A matriz somou **6.600 quadros 3D idênticos em RGBA e física**, 3.300 em software e 3.300 na RTX. [Controles em software](evidencias/prova-area-b-normal.jsonl.gz) · [Controles na RTX](evidencias/prova-area-rtx-normal.jsonl.gz) · [Resumo da matriz](evidencias/prova-area-resumo.jsonl)

A bateria longa em Node na CPU 28 confirmou as 43 assinaturas históricas, incluindo as pistas de estresse e os casos de queda. [Bateria longa de física](evidencias/fisica-node.log.gz)

## Desempenho com cortes

As duas pistas rodam com 1.000 bolinhas, câmera seguindo, 1.280 × 720 CSS, DPR 1 e `?worker=1`. O perfil B usa CPU a 4× e o C a 6×, ambos em software. O ganho é a mediana dos cinco deltas relativos à média dos dois controles de cada par. O A/A máximo é a maior diferença relativa observada entre esses controles.

A fita reaplica 18 quadros com relógio fixo de 100 ms, incluindo dois cortes por tomada. Os tempos incluem a leitura de um pixel para sincronizar o desenho. O recorte por quadro com corte usa os índices da própria fita. Na janela, cada tomada roda pelo menos 6,2 s após o aquecimento e confirma pelo menos dois cortes. No perfil B há dois controles novos por par. No perfil C, seis controles intercalam as cinco tomadas da candidata. A corrida pode alcançar mais cortes no mesmo tempo de coleta se avançar mais rápido.

### Janela da revisão final `1fd1c5f`

| Perfil | Pista | FPS, base → candidata | Ganho de FPS | A/A de FPS | p95, base → candidata | Redução do p95 | A/A do p95 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| B | Maratona | 4,25 → 5,81 | **40,4%** | 28,0% | 1.109 → 711 ms | **36,9%** | 19,4% |
| B | Tudo Caro | 3,12 → 4,84 | **67,3%** | 23,3% | 1.628 → 833 ms | **53,8%** | 27,4% |
| C | Maratona | 2,73 → 4,52 | **65,6%** | 15,9% | 1.675 → 654 ms | **60,4%** | 16,1% |
| C | Tudo Caro | 1,99 → 3,68 | **85,9%** | 50,8% | 2.486 → 856 ms | **67,7%** | 25,5% |

Todos os 20 pares melhoraram o FPS e o p95. As quatro medianas de cada métrica superaram o A/A dos respectivos casos. [Janela B](evidencias/janela-area-b.jsonl.gz) · [Janela C](evidencias/janela-area-c.jsonl.gz)

### Fita da revisão final `1fd1c5f`

| Perfil | Pista | Tempo por quadro, base → candidata | Redução | A/A | Redução nos quadros com corte | A/A nos cortes |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| B | Maratona | 95,7 → 95,5 ms | +1,2% | 3,0% | +2,5% | 6,6% |
| B | Tudo Caro | 103,8 → 99,3 ms | +1,9% | 6,8% | +1,1% | 17,9% |
| C | Maratona | 168,8 → 160,4 ms | −0,4% | 6,6% | −1,0% | 11,8% |
| C | Tudo Caro | 202,0 → 217,1 ms | −0,4% | 11,6% | −2,8% | 2,5% |

Os dois cortes cronometrados de cada pista na fita ocupam menos de 5% da camada antes do ajuste. A redução de tempo é a mediana dentro dos pares. Na Tudo Caro em C, a mediana dos dois quadros com corte foi 2,8% mais lenta, 0,3 ponto percentual acima do A/A. Na Maratona em B, os cinco pares dos quadros com corte melhoraram após o limite de área. [Fita B](evidencias/fita-area-b.jsonl.gz) · [Fita C](evidencias/fita-area-c.jsonl.gz) · [Resumo dos cortes](evidencias/cortes-area-resumo.jsonl) · [Resumo dos tempos](evidencias/tempo-area-resumo.jsonl)

### Fita da faixa vertical descartada

| Perfil | Pista | Tempo por quadro, base → candidata | Redução | A/A | Redução nos quadros com corte | A/A nos cortes |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| B | Maratona | 86,9 → 85,3 ms | **5,2%** | 4,8% | **27,3%** | 15,3% |
| B | Tudo Caro | 116,5 → 113,2 ms | 2,2% | 4,7% | 9,7% | 26,6% |
| C | Maratona | 141,1 → 130,3 ms | **3,2%** | 3,1% | **20,7%** | 15,2% |
| C | Tudo Caro | 162,9 → 163,5 ms | −1,0% | 9,8% | **10,4%** | 7,5% |

O negrito indica ganho acima do A/A daquele caso. As colunas de tempo usam a mediana de cada lado. A redução usa a mediana das comparações dentro de cada par.

[Fita B](evidencias/fita-b.jsonl.gz) · [Fita C](evidencias/fita-c.jsonl.gz) · [Resumo dos cortes](evidencias/cortes-resumo.jsonl)

### Janela da faixa vertical descartada

| Perfil | Pista | FPS, base → candidata | Ganho de FPS | A/A de FPS | p95, base → candidata | Redução do p95 | A/A do p95 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| B | Maratona | 3,28 → 4,68 | **46,2%** | 25,9% | 1.428 → 844 ms | 42,3% | 45,2% |
| B | Tudo Caro | 2,79 → 4,06 | **42,5%** | 11,5% | 1.950 → 910 ms | **54,5%** | 17,5% |
| C | Maratona | 2,44 → 3,72 | **59,3%** | 28,8% | 1.980 → 721 ms | **66,5%** | 15,0% |
| C | Tudo Caro | 2,00 → 3,57 | **75,3%** | 19,8% | 2.427 → 846 ms | **64,1%** | 15,2% |

Os 20 pares da faixa vertical ganharam FPS e reduziram o p95. As quatro medianas de FPS superaram o A/A. Os resultados são do protótipo `722f778`, que teve discrepância no bloco 85 na sonda ampliada.

[Janela B](evidencias/janela-b.jsonl.gz) · [Janela C](evidencias/janela-c.jsonl.gz) · [Resumo das tomadas](evidencias/tempo-resumo.jsonl)

## Como repetir

O roteiro fixa o Chromium da bancada, abre o Testar em X11 no Xvfb e serve as árvores Git pelo loopback. O navegador usa CPUs 20–27 em software ou 4–11 na RTX e um escopo com 4 GiB de limite. O Node usa a CPU 28. O executor da F75 verifica `load1 ≤ 60`, reserva a unidade em `~/liderancas/carga.tsv` sob `flock` e remove a linha ao sair. Os cenários de janela, fita e prova bloqueiam requisições externas.

```bash
tmp_f76=$(mktemp -d /tmp/gude-f76-repetir.XXXXXXXX)
dir_f76=bancada/sombra-plataforma
alvo_f76=1fd1c5f
bash "$dir_f76/preparar.sh" "$tmp_f76"
roteiro_f76="$tmp_f76/bancada/3d-perfil-2"

rodar_f76() {
  local nome=$1 modo=$2 perfil=$3 ref=$4
  shift 4
  systemd-run --user --wait --collect --unit="gude-f76-repetir-$nome" \
    --working-directory="$PWD" "$@" \
    -p "StandardOutput=append:$tmp_f76/$nome.jsonl" \
    -p "StandardError=append:$tmp_f76/$nome.err" \
    /usr/bin/bash "$roteiro_f76/executar.sh" "$modo" "$perfil" "$tmp_f76" "$ref"
}

for modo_f76 in fita janela; do
  for perfil_f76 in b c; do
    for pista_f76 in cima4 tudo-caro; do
      rodar_f76 "$modo_f76-$perfil_f76-$pista_f76" "$modo_f76" "$perfil_f76" "$alvo_f76" \
        --setenv="F75_FILTRO=$pista_f76-queda" --setenv=F75_PARES=5 --setenv=F75_QUADROS=18 --setenv=F75_MS=6200
    done
  done
done

for fase_f76 in queda normal; do
  for tamanho_f76 in 320x239 585x464 911x697 1280x720 1920x1080; do
    for perfil_f76 in b rtx; do
      rodar_f76 "prova-$perfil_f76-$fase_f76-$tamanho_f76" prova "$perfil_f76" "$alvo_f76" \
        --setenv="F75_REFERENCIA=$tmp_f76/ref-$perfil_f76.jsonl" \
        --setenv=F75_PROVA_PISO_OCUPADO=1 --setenv=F75_PROVA_DT=29.125 \
        --setenv="F75_TAMANHOS=$tamanho_f76" --setenv="F75_FILTRO=$fase_f76"
    done
  done
done
rodar_f76 fisica fisica b HEAD

patch -s -d "$roteiro_f76" -p0 < "$dir_f76/prova-abertura.patch"
rodar_f76 aberturas-tudo-caro abertura rtx "$alvo_f76" \
  --setenv=F75_FILTRO=tudo-caro-queda-2 --setenv=F75_TAMANHOS=911x697
patch -s -R -d "$roteiro_f76" -p0 < "$dir_f76/prova-abertura.patch"
rodar_f76 rechecagem-abertura-completa prova rtx "$alvo_f76" \
  --setenv=F75_FILTRO=tudo-caro-queda-2 --setenv=F75_TAMANHOS=911x697 \
  --setenv=F75_REPRODUCOES_V27=5 --setenv=F75_PROVA_PISO_OCUPADO=1 --setenv=F75_PROVA_DT=29.125

patch -s -d "$roteiro_f76" -p0 < "$dir_f76/prova-camada.patch"
rodar_f76 prova-camada sombra b "$alvo_f76"
patch -s -R -d "$roteiro_f76" -p0 < "$dir_f76/prova-camada.patch"
patch -s -d "$roteiro_f76" -p0 < "$dir_f76/sonda.patch"
rodar_f76 sonda-sombra sombra b 3d3cd1d
patch -s -d "$roteiro_f76" -p0 < "$dir_f76/sonda-ampla.patch"
rodar_f76 sonda-ampla sombra b 3d3cd1d

python3 -I "$roteiro_f76/resumir.py" tempo "$tmp_f76"/{fita,janela}-*.jsonl
python3 -I "$dir_f76/resumir-cortes.py" "$tmp_f76"/fita-*.jsonl
python3 -I "$roteiro_f76/resumir.py" prova "$tmp_f76"/prova-{b,rtx}-*.jsonl
```
