# Arrasto de peça com setas no editor v2.7

## Rascunho para o Felps

Branch local `pr/editor-setas`, commit `12f88579d4ae0a340a79b1bd312b3a2d8b824c66`, filho direto de `0741412`.

Arrastar uma peça com **Sentido da pista** ligado refazia a grade de 110 px de todas as zonas. Agora o editor guarda os pontos de cada zona. Se um encaixe alarga a zona da peça vizinha, ela também é refeita. Quando duas zonas cobrem o mesmo ponto, a primeira continua posicionando a seta e a física continua escolhendo a direção.

A checagem de sobreposição descarta pares distantes pela caixa, na ordem original dos blocos. As peças paradas reaproveitam o resultado de seus pares e os contornos convexos. A tolerância continua em 10 px. A montagem rápida também evita calcular miolos usados apenas no cálculo dos lados das rampas.

## Medição e provas

- `grande` usa 200 peças da Maratona, com o começo e o final, 514 pisos e 10.310 paredes na abertura.
- `densa` usa 200 peças em 50 grupos de retas, salões e roletas que se cruzam. Na abertura são 196 peças marcadas por sobreposição e 420 trechos de parede retirados.
- Chromium 157.0.8103.38 no surge, janela X11 em Xvfb, 1280 × 800, DPR 1, RTX 4090 Laptop com ANGLE/Vulkan. O navegador ficou nas CPUs 4–11 e em escopo com limite efetivo de 4 GiB, incluindo o processo da GPU. Node 26.13.1 na CPU 2.
- A bancada segura Shift para arrastar uma peça, oferece movimento a cada 16 ms e conta os quadros desenhados por 2,4 s após 0,6 s de aquecimento. O p95 é o intervalo entre quadros desenhados. São três rodadas com ordem rotacionada, com CPU normal e CPU 4× via CDP.
- O perfil contabiliza tempo síncrono de montagem, ponteiro e desenho. A matriz mede cadência sem a instrumentação por fase. O Chromium em headless foi usado para os PNGs.

## Cadência no arrasto

Cada célula mostra FPS e p95 em ms. A cadência mede a interação completa, incluindo rasterização e composição.

| Pista | CPU | Setas | v2.7 | Otimizado v2.7 | Spike |
| --- | ---: | --- | ---: | ---: | ---: |
| Grande | 1× | Desligadas | 30,7 / 66,7 | 44,0 / 33,4 | 45,5 / 33,4 |
| Grande | 1× | Ligadas | 19,4 / 100,1 | 25,1 / 83,3 | 40,7 / 33,4 |
| Grande | 4× | Desligadas | 7,0 / 316,6 | 13,7 / 166,7 | 15,5 / 133,4 |
| Grande | 4× | Ligadas | 3,3 / 516,6 | 5,8 / 383,4 | 12,2 / 183,3 |
| Densa | 1× | Desligadas | 13,7 / 116,7 | 33,2 / 66,6 | 36,7 / 50,0 |
| Densa | 1× | Ligadas | 11,7 / 116,7 | 25,2 / 83,2 | 38,6 / 50,0 |
| Densa | 4× | Desligadas | 3,2 / 416,7 | 8,0 / 216,7 | 8,3 / 216,8 |
| Densa | 4× | Ligadas | 2,4 / 616,7 | 7,9 / 233,3 | 7,8 / 233,3 |

Na pista densa em CPU 4×, o spike empatou com a I4. Na grande, com setas, a mediana passou de 25,1 para 40,7 FPS no desktop e de 5,8 para 12,2 FPS em CPU 4×.

O rascunho também foi medido direto contra o Felps, com as setas ligadas, em outra série de três pares. Ele parte da montagem e do ímã originais.

| Pista | CPU | v2.7 | Rascunho |
| --- | ---: | ---: | ---: |
| Grande | 1× | 21,6 / 100,0 | 33,8 / 50,1 |
| Grande | 4× | 5,0 / 366,7 | 8,4 / 216,7 |
| Densa | 1× | 13,7 / 100,0 | 24,2 / 66,7 |
| Densa | 4× | 3,0 / 416,7 | 4,4 / 333,3 |

## Perfil da thread principal

Cada célula indica **setas (preparo e desenho) / abertura de encontros / sobreposições / restante**, em ms por quadro desenhado. Um percurso instrumentado por combinação. O tempo de desenho aqui cobre a execução síncrona de JavaScript e as chamadas ao Canvas.

| Pista | CPU | Setas | v2.7 | Otimizado v2.7 | Spike |
| --- | ---: | --- | ---: | ---: | ---: |
| Grande | 1× | Desligadas | 0,0 / 0,0 / 13,7 / 38,5 | 0,0 / 0,0 / 1,3 / 20,2 | 0,0 / 0,0 / 0,9 / 13,4 |
| Grande | 1× | Ligadas | 24,4 / 0,0 / 6,1 / 15,4 | 19,1 / 0,0 / 1,0 / 14,6 | 4,0 / 0,0 / 1,0 / 13,7 |
| Grande | 4× | Desligadas | 0,0 / 0,0 / 30,3 / 84,5 | 0,0 / 0,0 / 3,0 / 51,1 | 0,0 / 0,0 / 3,7 / 48,1 |
| Grande | 4× | Ligadas | 132,5 / 0,0 / 31,6 / 84,2 | 77,6 / 0,0 / 5,7 / 72,7 | 13,8 / 0,0 / 3,8 / 47,9 |
| Densa | 1× | Desligadas | 0,0 / 0,0 / 22,1 / 41,8 | 0,0 / 0,0 / 8,1 / 17,7 | 0,0 / 0,0 / 1,3 / 18,1 |
| Densa | 1× | Ligadas | 15,5 / 0,0 / 20,6 / 39,2 | 7,5 / 0,0 / 8,0 / 16,1 | 2,6 / 0,0 / 1,2 / 15,8 |
| Densa | 4× | Desligadas | 0,1 / 0,0 / 76,2 / 136,2 | 0,0 / 0,0 / 30,9 / 62,6 | 0,0 / 0,0 / 3,7 / 53,5 |
| Densa | 4× | Ligadas | 89,0 / 0,0 / 110,9 / 222,9 | 31,7 / 0,0 / 35,9 / 71,8 | 9,3 / 0,0 / 4,2 / 57,9 |

Na pista grande da v2.7, 24,1 dos 24,4 ms de setas foram para preparar a lista. No restante ficaram 7,6 ms de montagem, 0,9 ms de ponteiro e 7,0 ms de desenho e outras tarefas do quadro. Na pista densa, com as setas ligadas, a sobreposição custou 20,6 ms na v2.7, 8,0 ms na I4 e 1,2 ms no spike. Do restante no spike denso, 10,5 ms foram de desenho e outras tarefas do quadro, 4,6 ms de montagem e 0,7 ms de ponteiro.

## Abrir encontros e o limite de 8 ms

O spike reaproveita os candidatos por célula e peça e percorre os pedaços rasos na mesma ordem. O teste de parede, as tolerâncias e a propagação de pontas continuam iguais. A v2.7 decide abrir encontros durante o arrasto com base no tempo da última abertura. Acelerar a abertura pode mudar qual caminho é escolhido perto dos 8 ms, mesmo quando cada caminho devolve exatamente a mesma geometria. O rascunho conserva o código de abertura de encontros da v2.7. A checagem no spike exercita explicitamente os dois caminhos e compara os pixels em cada um.

Na matriz, todas as aberturas iniciais passaram de 8 ms. No perfil à parte, com a abertura forçada na pista densa, o custo médio por chamada foi de 10,6 → 12,0 → 12,9 ms com as setas desligadas e 17,7 → 16,8 → 17,2 ms com elas ligadas (v2.7 → I4 → spike). Essa tomada não mostrou ganho na abertura. O ganho da matriz vem das setas, das sobreposições e do restante da montagem.

## Igualdade

- **Montagem, avisos e código.** A prova da bancada conferiu 23 pistas em três opções de montagem. O recorte deste spike comparou mais oito entradas, incluindo remover, girar, mover, reordenar e encaixar uma peça com largura diferente. O código no formato 8 bateu byte a byte nas entradas que geraram código.
- **Pixels.** Dez PNGs e os estados correspondentes bateram contra `0741412`, tanto no spike quanto no rascunho. A sequência cobre setas, arrasto da biblioteca, encaixe, avisos, arrasto de peça da pista densa com e sem abertura, soltura e o liga/desliga. Os estados incluem paredes, trechos abertos, sobreposições, avisos e listas de setas em quatro níveis de zoom.
- **Física.** O spike e o rascunho reproduziram as 43 referências que a v2.7 já reproduzia, incluindo portal, encontro, canhões e queda. Após preservar o reaproveitamento da grade do Testar no spike, a prova de portal/encontro e a de largada no checkpoint final da Maratona foram repetidas. O conferidor compara resumos periódicos, assinaturas finais, eventos e, na queda, as grades e o estado do desenho.

[Amostras, hashes e assinaturas](editor-setas-resultados.json.gz)

## Combinação com os PRs abertos

O ensaio local reaplicou cada delta do fork sobre `0741412` e testou a combinação com o rascunho via `git merge-tree`. Treze combinações ficaram limpas, incluindo ímã, codificação, diagnóstico e Worker.

| Branch | Resultado |
| --- | --- |
| `pr/montagem-editor` | Conflito em `blocos.js`. As duas diffs indexam caixas. Na integração, fica uma implementação da grade, com a seleção de candidatas e o cache do spike. |
| `pr/reuso-editor` | Conflito em `editor.js`. A montagem completa reaproveitada precisa também limpar o cache da análise rápida. |
| `pr/pas-rapidas` | Conflito em `fisica.js` já ao reaplicar na v2.7. |
| `pr/queda-ladrilhos` | Conflito em `desenho.js` já ao reaplicar na v2.7. |

## Reprodução no surge

A partir desta branch, com `/usr/bin/chromium`, Xvfb, Node e `playwright-core` já disponíveis:

```bash
medida=$(mktemp -d)
mkdir "$medida/base" "$medida/i4" "$medida/pr"
git archive 0741412 | tar -x -C "$medida/base"
git archive 40fba21 | tar -x -C "$medida/i4"
git archive pr/editor-setas | tar -x -C "$medida/pr"
ln -s "$PWD/bancada/editor-setas.sh" "$medida/editor-setas-chromium"
export CHROMIUM="$medida/editor-setas-chromium" TMPDIR="$medida"
bancada/editor-setas.sh cadencia "$medida/base" "$medida/i4" .
SETAS_LIGADAS=1 bancada/editor-setas.sh cadencia "$medida/base" "$medida/pr"
bancada/editor-setas.sh perfil "$medida/base" "$medida/i4" .
SETAS_PISTAS=densa SETAS_CPU=1 SETAS_FORCAR_ENCONTROS=1 \
  bancada/editor-setas.sh perfil "$medida/base" "$medida/i4" .
bancada/editor-setas.sh pixels "$medida/base" . "$medida/pr"
bancada/editor-setas.sh dados "$medida/base" . "$medida/pr"
bancada/editor-setas.sh node bancada/editor-f16.mjs igualdade "$medida/base" . "$medida/pr"
for alvo in . "$medida/pr"; do
  for sufixo in '' -extra -estresse -queda; do
    bancada/editor-setas.sh node bancada/conferir.mjs comparar "$alvo" "bancada/referencia-d2f2987${sufixo}.json"
  done
done
```

Os conferidores e referências são da bancada da v2.7. O script `editor-setas.sh` registra e retira a carga sob o lock comum. Use um caminho absoluto em `PLAYWRIGHT_CORE` se o módulo estiver instalado fora do cache padrão.
