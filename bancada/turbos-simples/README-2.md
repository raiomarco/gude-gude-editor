# F70b · O antialiasing do piso explica os pixels diferentes no Simples

**Causa reproduzida e correção validada no surge.** Remover contornos de piso distantes pode mudar a cobertura que o Skia calcula na borda de um piso junto ao turbo. O canvas da página exercitou uma transformação diferente das tomadas que passaram na F69.

## A mesma divergência sem os iframes

Em 06/12/2026, rodei a Maratona com 1.000 bolinhas, relógio fixo da F63, sem queda e sem Worker. O roteiro desenhou cada lado também em um canvas fora dos iframes, reutilizando o gancho do desenhador da fita F69. Cada canvas externo recebeu a pista, as poses e a câmera da sua versão. Uma chamada de aquecimento recriou o estado das camadas de chão e paredes já prontas antes da coleta.

| DPR | Canvas físico | Quadros diferentes na página | Quadros diferentes fora dos iframes | Maior diferença |
| --- | --- | ---: | ---: | --- |
| 1 | 585 × 464 | 12/16 | 12/16 | 4 pixels por quadro, 1 nível por canal |
| 2 | 1.170 × 928 | 4/16 | 4/16 | 2 pixels por quadro, 1 nível por canal |

Cada lado da fita repetiu **16/16 quadros RGBA** do seu lado da página nos dois DPRs. As poses coincidiram em todos os quadros. Em DPR 1, o primeiro quadro perdeu um nível de verde no pixel (386, 143). Em DPR 2, perdeu um nível de vermelho em (643, 506). No registro, `fitaPixels` guarda primeiro a diferença entre os dois canvases externos, depois a de cada canvas externo contra o seu iframe. [Capturas e câmera quadro a quadro](evidencias-2/repro-fora-da-pagina.jsonl)

A F69 já cobria a Maratona, nos dois DPRs e com câmeras fracionárias. A prova abria o Testar em **1.280 × 720** com o enquadramento normal do aplicativo. A F70 calculava a câmera pelo tamanho do canvas **585 × 464** e aplicava outro roteiro de zoom e arrasto. Fora dos iframes, a fita também encontra diferenças em **1.280 × 720** quando reproduz o zoom, o arrasto e o relógio da página com a fita de poses da F69. Tamanho, câmera e fase determinam quais pixels ficam expostos à diferença de cobertura. A prova e o protocolo da F69 estão em `d71ba7b`.

## O que muda no raster

Uma sonda com dois polígonos e canvas **340 × 32** mudou o alfa da borda em software ao acrescentar um retângulo em x = 200. Só a faixa x < 30 foi pintada. O alfa do pixel (2, 5) passou de **176 para 173**, com A/A idêntico. A RTX também mostrou diferenças nessa sonda sintética, em que o caminho muda de convexo para múltiplos contornos. Na matriz da Maratona da F70, a RTX passou. [Sonda em software](evidencias-2/aa-isolado-software.jsonl) · [Sonda RTX](evidencias-2/aa-isolado-rtx.jsonl)

Com um segundo contorno fixo, os dois caminhos já eram não convexos. Em software, acrescentar o outro retângulo mudou o alfa de **12 para 16** no pixel (2, 9). A busca repetiu a mesma sonda na RTX sem encontrar diferença. [Controle não convexo em software](evidencias-2/aa-nao-convexo-software.jsonl) · [Controle não convexo na RTX](evidencias-2/aa-nao-convexo-rtx.jsonl)

O raster analítico do Skia divide a área em faixas horizontais a partir de vértices e interseções do caminho inteiro e calcula a cobertura com aritmética de ponto fixo. Um contorno distante pode mudar as subdivisões e o arredondamento local. Nas sondas da Maratona, passar de 3 para 6 ou 12 pixels de folga repetiu as divergências em DPR 1. Selecionar pisos só pelo eixo Y reduziu as diferenças e ainda deixou dois quadros diferentes em cada tamanho testado. Recolocar todos os contornos zerou as diferenças. [Sondas de margem](evidencias-2/sondas-margem.jsonl.gz) · [Código do raster analítico do Skia](https://github.com/google/skia/blob/main/src/core/SkScan_AAAPath.cpp)

## O recorte completo fica e só a área dos turbos precisa ser repintada

O `clip()` recebe o caminho completo do piso, como na v2.7. Na câmera fixa, o Simples guarda duas imagens opacas em pixels físicos, uma de terreno e chão e outra que inclui as paredes. A cada quadro copia a segunda, restaura o chão só nos retângulos dos turbos, desenha os turbos com o recorte original e reaplica as paredes nesses mesmos retângulos. Cada retângulo cobre a placa, todo o ciclo das setas e 3 pixels físicos de margem.

O cache é invalidado por mudança de pista, tema, tamanho, câmera ou camadas. O teste de capacidade usa a assinatura de alfa da sonda não convexa em software. A RTX e backends que devolvem outra assinatura usam o desenho direto, bem como câmeras em movimento ou superfícies fora do limite do cache. Copiar o fundo sem esse teste mudou até **33 pixels** no Testar na RTX. [Controle sem o teste de capacidade](evidencias-2/cache-sem-sonda-rtx.jsonl)

## Provas da candidata

O Testar da página passou com **RGBA e poses idênticos em 512/512 quadros**, 256 em software e 256 na RTX. A matriz combina DPR 1 e 2, Simples e 3D, Worker ligado e desligado, e com e sem queda. O cache novo entrou em **120/128 quadros do Simples em software**. [Software](evidencias-2/pagina-testar-software.jsonl.gz) · [RTX](evidencias-2/pagina-testar-rtx.jsonl.gz)

O editor passou em **1.784/1.784 quadros por backend** após a rechecagem. Na primeira rodada da RTX, dois quadros iniciais de zoom e geração divergiram antes dos gestos. O lado original gerou dois hashes para o mesmo estado em tomadas do mesmo cenário. As duas repetições da candidata e o controle com a página anterior `59620a4` passaram em 94/94 quadros cada, com o mesmo RGBA inicial. [Software](evidencias-2/pagina-editor-software.tar.gz) · [RTX, rodada inicial](evidencias-2/pagina-editor-rtx.tar.gz) · [Candidata, repetição 1](evidencias-2/editor-rtx-repeticao-1.jsonl.gz) · [Página anterior](evidencias-2/editor-rtx-repeticao-2.jsonl.gz) · [Candidata, repetição 2](evidencias-2/editor-rtx-repeticao-3.jsonl.gz)

A fita da F69 repetiu **2.560/2.560 quadros RGBA**, metade em software e metade na RTX. Ela usou Maratona e Tudo Caro, com e sem queda, em **320 × 239, 585 × 464, 911 × 697, 1.280 × 720 e 1.920 × 1.080** nos DPRs 1 e 2. O cache entrou em 28 dos 40 cenários em software. [Software](evidencias-2/fita-tamanhos-software.jsonl.gz) · [RTX](evidencias-2/fita-tamanhos-rtx.jsonl.gz)

O Testar da F69 também repetiu **1.024/1.024 quadros** da v2.7 nos dois backends. Poses, assinaturas, placares e cortes coincidiram. Na Maratona da RTX foram coletadas cinco referências da v2.7 por combinação para o quadro de carregamento. [Software](evidencias-2/testar-f69-software.jsonl.gz) · [RTX](evidencias-2/testar-f69-rtx.jsonl.gz)

O rascunho sobre `0741412` passou em **16/16 combinações**, nos dois modos, nos dois DPRs e com relógios de 2 e 9 ms. Foram **480 quadros** da candidata, com 432 comparados diretamente e 48 primeiros quadros de carregamento aceitos na família RGBA da v2.7. A física e o estado coincidiram nas 48 tomadas. [Software](evidencias-2/rascunho-software.jsonl.gz) · [RTX](evidencias-2/rascunho-rtx.jsonl.gz) · [Resumo](evidencias-2/rascunho-resumo.jsonl)

Em 3D na RTX, a 2 ms e DPR 1, uma referência inicial da v2.7 variou em seis quadros depois da abertura. As outras quatro e as três candidatas repetiram a mesma imagem nesses quadros. A sincronização por ladrilho da F65c estabilizou as sete referências e as três candidatas. A repetição direta também coincidiu após a abertura. A sincronização fica só no roteiro de prova. [Tomadas sincronizadas](evidencias-2/rascunho-rtx-sync.jsonl.gz) · [Repetição direta](evidencias-2/rascunho-rtx-repeticao.jsonl.gz) · [Controle](evidencias-2/rascunho-controle-3d.jsonl)

O conferidor em Node reproduziu **43/43 referências de física**, incluindo pistas de estresse e queda de blocos, no rascunho sobre a v2.7. Foram reaproveitadas as referências da v2.5 já verificadas para a v2.7. [Conferência da física](evidencias-2/fisica.log)

## A fita registrou 10,6% a 35,6% menos tempo por quadro

Perfil B em software, Maratona e Tudo Caro com 1.000 bolinhas e DPR 1. Foram 24 quadros medidos por tomada, cinco pares por cenário e duas tomadas da base por par. A base é `b953bc6` e a candidata é `bede5e50`. O maior A/A mede o ruído entre as duas bases.

| Pista | Queda | Base → candidata (ms/quadro) | Redução pareada mediana | Maior A/A | Pares melhores |
| --- | --- | ---: | ---: | ---: | ---: |
| Maratona | Sem | 60,8 → 54,5 | **11,3%** | 2,7% | 5/5 |
| Maratona | Com | 60,4 → 54,2 | **10,6%** | 2,1% | 5/5 |
| Tudo Caro | Sem | 53,7 → 35,1 | **35,4%** | 1,6% | 5/5 |
| Tudo Caro | Com | 53,5 → 34,4 | **35,6%** | 3,7% | 5/5 |

O Chromium 159 rodou no Xvfb com CDP 4× e limite de 4 GiB. O navegador ficou nas CPUs 20–27, com o renderizador da fita fixado na CPU 24. Node ficou na CPU 2. O tempo inclui a leitura de um pixel usada para sincronizar o Canvas. [Pares](evidencias-2/perfil-b-pares.jsonl.gz) · [Resumo](evidencias-2/perfil-b-resumo.jsonl)

## Como repetir a reprodução

A partir da raiz do fork, extraia só os roteiros locais da F63. O patch acrescenta a segunda pintura com o gancho da fita F69 e registra câmera, coordenadas e RGBA dos pixels alterados. O código de saída 1 indica que a candidata antiga divergiu.

```bash
temp_f70b=$(mktemp -d /tmp/gude-f70b-repro.XXXXXXXX)
git archive f78a16f bancada/worker-otimizado/pagina-direta bancada/arrasto2-rtx/pagina.sh |
  tar -x -C "$temp_f70b"
roteiros_f70b="$temp_f70b/bancada/worker-otimizado/pagina-direta"
rodar_f70b="$temp_f70b/bancada/arrasto2-rtx/pagina.sh"
patch "$roteiros_f70b/testar.mjs" < bancada/turbos-simples/roteiro-f70b/testar.patch
sed -i 's|^aqui=.*|aqui="${F70B_PAGINA_ROTEIROS:?}"|; s/gude-f63/gude-f70b/g; s/F63 página/F70b página/g' "$rodar_f70b"
systemd-run --user --wait --collect --unit=gude-f70b-repro \
  --setenv="F70B_PAGINA_ROTEIROS=$roteiros_f70b" --setenv=F63_PAGINA=b6c7af1 \
  --setenv='F70B_FILTRO=simples/false/false$' --setenv=F70B_FITA=1 \
  --working-directory="$PWD" /usr/bin/bash "$rodar_f70b" software testar "$temp_f70b"
```

## Como repetir a fita e o perfil B

Extraia os roteiros de `d71ba7b` e aplique os dois patches da F70b, que acrescentam os tamanhos ao ensaio de RGBA e fixam o Node na CPU 2. A fita compara dois controles da otimizado e a candidata com as mesmas poses. Cada quadro de prova registra o hash RGBA completo e cada série de tempo alterna a ordem das três tomadas por pose.

```bash
temp_fita_f70b=$(mktemp -d /tmp/gude-f70b-fita.XXXXXXXX)
git archive d71ba7b \
  bancada/simples-fraco/medir.mjs bancada/simples-fraco/instrumentar.mjs \
  bancada/simples-fraco/pagina.mjs bancada/simples-fraco/chromium.sh \
  bancada/simples-fraco/executar.sh bancada/simples-fraco/resumir.py |
  tar -x -C "$temp_fita_f70b"
fita_f70b="$temp_fita_f70b/bancada/simples-fraco"
patch "$fita_f70b/executar.sh" < bancada/turbos-simples/roteiro-f70b/executar.patch
patch "$fita_f70b/medir.mjs" < bancada/turbos-simples/roteiro-f70b/medir.patch
systemd-run --user --wait --collect --unit=gude-f70b-fita-tamanhos \
  --working-directory="$PWD" \
  --setenv=F70B_TAMANHOS=320x239,585x464,911x697,1280x720,1920x1080 \
  --property="StandardOutput=append:$temp_fita_f70b/tamanhos.jsonl" \
  /usr/bin/bash "$fita_f70b/executar.sh" pixel b "$temp_fita_f70b" bede5e50
systemd-run --user --wait --collect --unit=gude-f70b-fita-tempo \
  --working-directory="$PWD" \
  --property="StandardOutput=append:$temp_fita_f70b/tempo.jsonl" \
  /usr/bin/bash "$fita_f70b/executar.sh" fita b "$temp_fita_f70b" bede5e50
python3 -I "$fita_f70b/resumir.py" tempo "$temp_fita_f70b/tempo.jsonl"
```

Para a prova de pixels na RTX, repita o primeiro comando com `pixel rtx` e outro arquivo de saída. O modo `prova` executa o Testar com a cadência fixa da F69 e compara a otimizado e a candidata à v2.7. O ambiente é local, sem acesso externo a partir do navegador.


## Ramos locais

| Ramo | Commit | Base |
| --- | --- | --- |
| `fix/otimizado-simples-2` | `bede5e50` | `b953bc6` |
| `pages-2.7-simples-2` | `e5d8a949` | `59620a4` |
| `pr/turbos-simples-2` | `cfca97b3` | `0741412` |

O rascunho tem Marco Antonio Leal Lobão como autor e committer. O lado original da página permaneceu idêntico ao da base. Os três ramos são locais. [Descrição do rascunho](DESCRICAO.md)
