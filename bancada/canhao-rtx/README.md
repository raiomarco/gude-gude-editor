# F73b · Atlas e página prontos para publicação

O atlas e a página passaram nas matrizes de imagem e física. A correção isolada zerou os quadros 67 e 78. A publicação isolada fica pendente por uma abertura registrada fora do conjunto da v2.7. Todos os commits são locais.

Bancada no surge em 07/12/2026. A referência é a v2.7 (`0741412`). A otimizado publicada (`2e26feb`) reproduziu os dois desvios de RGBA na RTX com a física igual.

## Quadro 67

O primeiro commit da linha da v2.7 com a mudança de canhão é `59fd0f2`, que integrou a F2 (`691ade7`). O pouso e o corpo fora do recorte deixaram de executar a sequência original no Canvas. O rascunho `fb3eb13` faz um corte semelhante sobre a v2.7. A comparação do histórico e dos trechos mostra que a otimizado herdou a F2.

Na Tudo Caro, sem cortes, em 1.280 × 720 e DPR 1, a diferença pega três pixels junto ao canhão do bloco 121. A F73 isolou o corpo e o pouso. Repor só o corpo deixou um pixel diferente. Repor os dois zerou a diferença. [Evidência da F73](../3d-atlas/README.md#prova-de-imagem-e-física-no-testar-3d)

## Quadro 78

O desvio ocorre na passagem para zoom 0,04 após quatro cortes, em DPR 2. Com `desenho.js` da v2.7 e o Worker antigo alinhado à cadência da fita, `59fd0f2` e o limite inferior `96ccda2` já produziram o mesmo hash divergente da publicada. Ambos os SHAs passaram com física na página. [Isolamento nos dois commits](evidencias/origem-quadro78.jsonl.gz)

O histórico na faixa pedida é uma regressão que voltou. `7a3a1d5` ainda falhava com o Worker antigo, `1677e30` voltou ao Testar síncrono e `c346370` continuou passando. O primeiro commit ruim após esse intervalo síncrono é `c8ea9c0`, que trouxe o Worker antecipado de volta. [Histórico com passos e fração alinhados](evidencias/historico-alinhado.jsonl.gz)

A fita conserva a assinatura da física, as poses, os cortes e a câmera. Em 1.280 × 720, a F73 contou 288 pixels diferentes em um nível de canal. [Pixels da F73](../3d-atlas/evidencias/quadro-78.json)

O Worker isolado (`b1aacce`) reproduziu os mesmos 288 pixels com `desenho.js` da v2.7. Com e sem Worker, a sonda registrou os mesmos 9.081 comandos do Canvas, inclusive caminhos e gradientes, além dos mesmos atributos do pincel e hashes das 25 imagens desenhadas. A diferença persistiu na leitura direta, na cópia para `OffscreenCanvas`, via `ImageBitmap` e após ceder uma tarefa do navegador.

A sonda de `clearRect` antes do fundo opaco removeu a diferença quando aplicada ao longo da cena. Limpar somente no quadro 78 manteve os 288 pixels diferentes. O resultado isola uma dependência da composição acelerada em relação aos quadros anteriores. As sondas do navegador expõem comandos e pixels. O ponto interno da implementação do raster que arredonda os canais continua sem confirmação.

[Comandos e fontes](evidencias/quadro78-comparacao.json) · [Leituras do Canvas](evidencias/quadro78-leituras.jsonl) · [Limpeza ao longo da cena](evidencias/quadro78-limpeza.jsonl) · [Limpeza apenas no quadro 78](evidencias/quadro78-limpeza-unica.jsonl)

## Correção local

`fix/otimizado-canhao` (`029e3e5`) restaura no raster acelerado as chamadas originais do pouso e do corpo dos canhões fora da tela, com o pincel que aplica estado sem pintar. Também limpa a superfície acelerada desde o começo da cena com queda. A versão intermediária `96c11ae` iniciava a limpeza só no primeiro corte e ainda divergia no quadro 78 quando usada sem o atlas. [Prova nas duas resoluções afetadas](evidencias/correcao-queda2.jsonl.gz)

A correção isolada passou nos **3.300 quadros da corrida na RTX** e nos **660 testados em software**. Uma das 40 aberturas na RTX, na Maratona a 1.920 × 1.080 e DPR 1, ficou fora do conjunto original. Os 90 quadros seguintes dessa tomada coincidiram. [RTX](evidencias/correcao-rtx.jsonl.gz) · [Software](evidencias/correcao-b.jsonl.gz)

O reteste dessa abertura reuniu 144 novas tomadas da v2.7, 41 de `2e26feb` e 41 da correção isolada. Todas produziram o hash esperado, inclusive o reteste completo dos 90 quadros seguintes. A primeira amostra divergente continua sem variante de referência correspondente. [Reteste completo](evidencias/abertura-1920.jsonl.gz) · [Amostras da v2.7](evidencias/abertura-extra.jsonl.gz) · [Controle e correção](evidencias/abertura-controle.jsonl.gz)

`fix/otimizado-3d-atlas` (`3d3cd1d`) acrescenta a seleção parcial de células da F73. Com o atlas integrado, a limpeza pode começar no primeiro corte. A árvore inteira de `3d3cd1d` tem o mesmo hash Git (`4973005`) que a de `00079ac`, que rodou a matriz. `pages-2.7-atlas` (`1a14923`) leva o mesmo `desenho.js` a `otimizado/` da comparação local.

## PRs e rascunhos

Na RTX, quatro cenários com 1.000 bolinhas na Tudo Caro somaram 330 quadros por ref. Cada cenário combina corte ligado ou desligado com DPR 1 ou 2. Os cinco SHAs mantiveram física e poses.

| Ref local | SHA | RGBA |
| --- | --- | ---: |
| `pr/canhoes-fora` | `fb3eb13` | 329/330 · quadro 67, sem cortes, DPR 1 |
| `pr/desenho-cache`, PR 13 | `0ec5ed5` | 330/330 |
| `pr/fases-dos-turbos` | `5334890` | 330/330 |
| `pr/queda-piso` | `94d51fd` | 330/330 |
| `fix/pr-worker-testar-v27` | `b1aacce` | 329/330 · quadro 78, com cortes, DPR 2 |

[Hashes e casos da RTX](evidencias/bissecao-rtx.jsonl.gz) · [Resumo por ref](evidencias/bissecao-resumo.jsonl)

## Matriz do atlas

O atlas, medido em `00079ac` e entregue com a mesma árvore em `3d3cd1d`, compara o RGBA completo, a assinatura física e as poses de cada quadro com as capturas estáveis da F73 na v2.7. O navegador confirma o perfil de raster, as CPUs e o limite do escopo antes de começar.

A matriz cruza Maratona e Tudo Caro, DPR 1 e 2 e cinco tamanhos CSS de 320 × 239 a 1.920 × 1.080. Cada combinação cobre câmera seguindo, parada e zoom com a física pausada, com e sem cortes. O relógio fixa a cadência em 29,125 ms na fase de seguir e alterna os custos internos de 2 e 9 ms.

| Perfil | RGBA igual | Assinatura física e poses iguais | Aberturas iguais |
| --- | ---: | ---: | ---: |
| Software | 3.300/3.300 | 3.300/3.300 | 40/40 |
| RTX | 3.300/3.300 | 3.300/3.300 | 40/40 |

A referência da F73 inclui duas corridas da v2.7 por caso e ao menos cinco aberturas por caso da Maratona na RTX. [Software](evidencias/atlas-b.jsonl.gz) · [RTX](evidencias/atlas-rtx.jsonl.gz) · [Protocolo da F73](../3d-atlas/README.md#prova-de-imagem-e-física-no-testar-3d)

A bateria longa do atlas passou nas **43/43 referências**, incluindo estresse e queda. [Assinaturas](evidencias/fisica-atlas.log)

## Página local

A página `1a14923`, sobre `f3d40b2`, foi servida com os roteiros da F72b. O Testar exercita os dois iframes em Simples e 3D, com Worker ligado ou desligado, com e sem queda. O editor cobre geração, zoom e movimento de peças, em cenários de recorte, choque e peças longe.

| Prova | Software DPR 1 | Software DPR 2 | RTX DPR 1 | RTX DPR 2 |
| --- | ---: | ---: | ---: | ---: |
| Testar com câmera parada, zoom e arrasto | 128/128 | 128/128 | 128/128 | 128/128 |
| Testar com câmera seguindo | 128/128 | 128/128 | 128/128 | 128/128 |
| Editor | 892/892 | 892/892 | 892/892 | 892/892 |
| Quadros após a abertura | 252/252 | 252/252 | 252/252 | 252/252 |

As 16 aberturas da candidata coincidiram com o A/A. Cada cenário teve cinco referências da v2.7. A prova de abertura serve as duas árvores da página em Maratona e Tudo Caro, a 585 × 464 e 1.280 × 720 CSS. Em todas as combinações, as cinco referências deram o mesmo RGBA inicial.

A física de `otimizado/` da página passou nas **43/43 referências**. O editor também confirmou as duas comparações de física após gestos feitas em cada backend. [Assinaturas da página](evidencias/pagina/fisica.log)

A primeira execução do Testar em software excedeu a janela de 6 s para preparar os iframes. A retomada aumentou a espera para 30 s e completou os 80 quadros que faltavam com o relógio de desenho da F72b.

[Testar em software](evidencias/pagina/software-testar.jsonl.gz) · [Câmera seguindo em software](evidencias/pagina/software-seguir.jsonl.gz) · [Testar na RTX](evidencias/pagina/rtx-testar.jsonl.gz) · [Câmera seguindo na RTX](evidencias/pagina/rtx-seguir.jsonl.gz) · [Editor em software](evidencias/pagina/software-editor.tar.gz) · [Editor na RTX](evidencias/pagina/rtx-editor.tar.gz) · [Abertura em software](evidencias/pagina/software-abertura.jsonl.gz) · [Abertura na RTX](evidencias/pagina/rtx-abertura.jsonl.gz)

## Reprodução local

Na branch do relatório, `executar.sh` da F73 registra a unidade na fila do GUDE e usa o Chromium com limite de 4 GiB. O Node roda na CPU 28. O Chromium usa as CPUs 4–11 na RTX e 20–27 em software.

```bash
temporario=$(mktemp -d /tmp/gude-f73b-repro.XXXXXXXX)
for perfil in rtx b; do
  gzip -dc "bancada/3d-atlas/evidencias/prova-$perfil.jsonl.gz" > "$temporario/referencia-$perfil.jsonl"
  systemd-run --user --wait --collect --unit="gude-f73b-repro-atlas-$perfil" \
    --working-directory="$PWD" --setenv=F73_PREFIXO=gude-f73b \
    --setenv="F73_REFERENCIA=$temporario/referencia-$perfil.jsonl" \
    --setenv=F73_PROVA_PISO_OCUPADO=1 --setenv=F73_PROVA_DT=29.125 \
    --setenv=F73_TAMANHOS=320x239,585x464,911x697,1280x720,1920x1080 \
    --property="StandardOutput=append:$temporario/atlas-$perfil.jsonl" \
    /usr/bin/bash bancada/3d-atlas/executar.sh prova "$perfil" "$temporario" 3d3cd1d
done
```

Para a página, os roteiros da F72b estão documentados em `4f3a078:bancada/3d-camera/PAGINA.md`. Use `1a14923` como página e CPU 28 para o Node. A conferência de física reutiliza as quatro referências da F72b com `executar.sh fisica` e `F73_ARVORE_FISICA` apontando para a árvore do atlas ou `otimizado/` da página.
