# F45 · Desempenho com os pixels da v2.7

A referência é `0741412`. Os renderizadores dos PRs vêm de `2e54cea` (sombra) e `c29188f` (rampa). As duas correções já passaram na matriz de RGBA e física da F44. [F44](../imagem-gpu/README.md#correções-e-custo)

**Recomendação local: fechar os PRs 3 e 12.** Nenhum dos dois ganhou acima da variação entre controles na bancada determinística ou em janela. A rampa corrigida registrou +9,8% no p95 da Maratona inteira, com A/A de 16,6%, e −2,1% no tempo médio. O ganho histórico do PR 12 era da variante que mudou pixels na RTX.

## Os PRs corrigidos ficaram dentro do A/A na bancada determinística

Cada célula mostra a redução mediana no tempo somado da fita e as rodadas favoráveis. A/A mostra a pior rodada entre os controles iguais. A vista é a pista toda, salvo quando indicada.

| Perfil | Pista e câmera | Base (ms/quadro) | A/A | PR 3 · sombra | PR 12 · rampa |
|---|---|---:|---:|---:|---:|
| RTX 1× DPR 1 | Tudo Caro | 42,50 | 4,3% | +0,5% (3/5) | −0,8% (2/5) |
| RTX 1× DPR 1 | Tudo Caro, zoom e arrasto | 11,93 | 4,2% | −1,3% (2/5) | −2,5% (1/5) |
| RTX 1× DPR 1 | Maratona | 56,37 | 11,7% | −0,2% (2/5) | +0,4% (3/5) |
| RTX 1× DPR 1 | Maratona, zoom e arrasto | 34,36 | 9,8% | −5,7% (1/5) | −2,8% (2/5) |
| RTX 1× DPR 2 | Tudo Caro | 50,32 | 4,7% | +0,7% (3/5) | −0,5% (2/5) |
| RTX 1× DPR 2 | Maratona | 66,68 | 3,7% | −2,7% (1/5) | +1,9% (3/5) |
| A · RTX 4× DPR 1 | Tudo Caro | 135,25 | 12,2% | +4,8% (3/5) | +0,8% (4/5) |
| A · RTX 4× DPR 1 | Maratona | 99,85 | 8,9% | −0,2% (2/5) | +0,9% (3/5) |
| B · software 4× DPR 1 | Tudo Caro | 501,24 | 11,0% | −1,5% (2/5) | −1,6% (2/5) |
| B · software 4× DPR 1 | Maratona | 482,17 | 12,6% | −4,7% (2/5) | +1,4% (4/5) |

Em RTX 1× DPR 1, as fitas têm 24 quadros e dois replays por rodada. No DPR 2, as fitas têm 18 quadros e dois replays. A e B usam 18 quadros e um replay. Todas as tomadas inteiras capturaram pelo menos dois cortes. A série interrompida de 24 quadros em DPR 2 ficou na evidência sem entrar no resumo. A rechecagem em DPR 2 usou a série completa de 18 quadros.

### Confirmação em janela por RAF

Em RTX 1× DPR 1, foram quatro rodadas por cenário, com 180 quadros por tomada. As quatro versões giraram de posição a cada rodada. Tudo Caro teve 9 cortes e Maratona teve 13. As assinaturas físicas foram iguais nas quatro versões de cada rodada.

| Pista e câmera | A/A da média | PR 3 · média | PR 12 · média | A/A do p95 | PR 3 · p95 | PR 12 · p95 |
|---|---:|---:|---:|---:|---:|---:|
| Tudo Caro inteira | 28,3% | −1,6% (2/4) | +1,5% (2/4) | 54,4% | +5,3% (3/4) | +4,4% (2/4) |
| Tudo Caro seguindo | 51,4% | +5,0% (3/4) | +7,6% (3/4) | 105,3% | +14,1% (3/4) | +13,2% (4/4) |
| Maratona inteira | 12,3% | −10,5% (1/4) | −2,1% (2/4) | 16,6% | −15,9% (1/4) | +9,8% (3/4) |
| Maratona seguindo | 32,9% | −4,7% (1/4) | +3,8% (3/4) | 31,4% | +3,8% (2/4) | +3,4% (3/4) |

O p95 do intervalo entre RAFs ficou dentro do A/A nos quatro cenários. Na Maratona inteira, a rampa corrigida ficou em +0,0% no intervalo e ganhou dois dos quatro pares.

## O custo da Cima4 veio dos postes e da rampa

Na pista inteira da Maratona, a bisseção usa a mesma fita de 24 quadros da F44. Valores positivos nesta tabela indicam aumento no tempo somado da fita. Cada passo foi comparado com o anterior dentro da mesma rodada.

| Commit | Mudança | RTX DPR 1 | RTX DPR 2 |
|---|---|---:|---:|
| `5d33b31` | Atlas completo | +1,1% | −0,6% |
| `9f7345a` | Volta a desenhar todos os topos subpixel | **+24,1%** | +2,7% |
| `6667728` | Restaura o blur da sombra | +4,6% | +1,4% |
| `976413b` | Restaura a composição inteira da rampa | **+19,1%** | **+6,9%** |

O atlas e a sombra ficaram dentro do A/A. A rampa ficou mais lenta nos cinco pares em cada DPR. Seu custo se concentra em poucos quadros da fita, por isso a mediana dos deltas por quadro ficou perto do A/A. Os commits `7a3a1d5`, `1677e30`, `0db4e27` e `823448d` compartilham o desenho 3D de `976413b`. Eles mudam o Testar e o Editor, superfícies que ficam fora dessa fita.

O protótipo que pulava camadas de ponta fora da tela mudou 12/28 quadros do Apocalipse nos dois DPRs da RTX. A solução reaproveita os `Path2D` da rampa e mantém a cópia inteira da ponta. Os postes reutilizam um `ImageBitmap` por tamanho quando há `OffscreenCanvas` e emitem os mesmos `drawImage` subpixel. O protótipo combinado passou com 0/109 quadros diferentes em cada um dos quatro perfis.

O head `8203efb` passou em **0/654 quadros divergentes no desenho 3D** e **0/236 em Editor, miniaturas e Testar**, por perfil. A cobertura inclui pista inteira, zoom, arrasto, cortes e o Testar com `?worker=1` usando o motor síncrono. O conferidor executou as duas revisões com a mesma semente e comparou checkpoints de 30 passos em quatro casos, com todas as assinaturas físicas iguais.

### A otimizada com paridade supera a v2.7 na soma das fitas

Na Cima4, `8203efb` reduziu o tempo de `823448d` em **1,9% em DPR 1** (5/5 rodadas) e **1,7% em DPR 2** (3/5). Esses sinais ficaram dentro do A/A de 5,5% e 7,0%. Os tempos medianos de `823448d` e `8203efb` foram 55,79 e 54,34 ms/quadro em DPR 1, e 73,33 e 72,11 ms/quadro em DPR 2.

| RTX | Cena | v2.7 (ms/quadro) | Otimizado 2.7 (ms/quadro) | `8203efb` (ms/quadro) | Ganho vs v2.7 | Ganho vs otimizado 2.7 |
|---|---|---:|---:|---:|---:|---:|
| DPR 1 | Maratona inteira | 57,22 | 34,22 | 54,34 | +7,8% | −56,3% |
| DPR 1 | Tudo Caro inteira | 62,44 | 48,99 | 59,67 | +4,5% | −17,9% |
| DPR 1 | Apocalipse, zoom e arrasto | 14,34 | 13,82 | 14,56 | +0,1% | −5,4% |
| DPR 2 | Maratona inteira | 74,17 | 63,87 | 72,11 | +2,8% | −12,9% |
| DPR 2 | Tudo Caro inteira | 57,40 | 52,32 | 54,88 | +4,4% | −1,0% |
| DPR 2 | Apocalipse, zoom e arrasto | 21,60 | 21,30 | 21,44 | +0,9% | −1,2% |

| Soma dos 60 quadros | v2.7 | Otimizado 2.7 | `8203efb` | Ganho vs v2.7 | Ganho vs otimizado 2.7 |
|---|---:|---:|---:|---:|---:|
| RTX DPR 1 | 2.362,7 ms | 1.725,0 ms | 2.303,4 ms | **+5,3%** | **−32,2%** |
| RTX DPR 2 | 2.940,4 ms | 2.636,7 ms | 2.888,1 ms | **+3,6%** | **−7,9%** |

A soma inclui 24 quadros da Maratona com 1.000 bolinhas, 12 de Tudo Caro com 1.000 e 24 do Apocalipse com 200. Cada delta é a mediana das diferenças pareadas entre cinco rodadas. Os tempos absolutos da tabela são medianas por versão. A versão `otimizado-2.7` é `96ccda2`, com as divergências visuais descritas na F44.

Na última sonda de Cima4/DPR 1, retirar a atribuição redundante de alfa ganhou 1,3% e guardar o ladrilho de rampa quando sua seleção e piso permaneciam iguais ganhou 2,8%. As duas alternativas passaram em 73 quadros de RTX por DPR e ficaram dentro do A/A de 12,4% em três rodadas de tempo. A entrega usa `8203efb`.

## A página repetiu os 512 quadros

`pages-2.7-imagem` (`a24de28`) parte de `bf438a3`. A raiz abre o comparador. Os iframes usam `original/`, que corresponde a `0741412`, e `otimizado/`, que usa os módulos de `8203efb`. `externo.js` inclui o gancho da demo nos dois lados. A página usa o Testar síncrono.

No subcaminho `/gude-gude-editor/`, o modo Ao vivo carregou as quatro pistas oficiais em 2D e 3D, com a mesma semente e 200 bolinhas. A prova comparou todos os canais RGBA a cada quadro dos dois iframes, em pista inteira, zoom, arrasto e após um corte induzido. Foram **0/128 quadros divergentes por perfil** em RTX/DPR 1, RTX/DPR 2, software/DPR 1 e software/DPR 2. As assinaturas físicas também coincidiram em todos os quadros.

Com o relógio real, a medição de uma cópia por vez passou na Maratona com 1.000 bolinhas em 2D e 3D. A largada simultânea em Cima1 passou com o mesmo passo e assinatura nos dois lados. As provas da aplicação e da página usaram CPUs 4–7 enquanto a thread de renderização da medição B estava fixada na CPU 8.

## Como ler a comparação

Valores positivos são reduções de tempo. A bancada determinística usa os mesmos estados da física, câmera e relógio de renderização em todas as variantes de cada cenário. Ela intercala duas instâncias independentes da v2.7 e os dois PRs no mesmo quadro. O tempo inclui o desenho e a leitura síncrona de um pixel. A/A é o maior desvio relativo entre as duas cópias nas rodadas completas. A confirmação em janela agenda um quadro por RAF, sem leitura de pixel e com o relógio real de orçamento do Canvas. Nessa série o cronômetro mede o tempo da chamada de desenho. As assinaturas, passos e cortes conferem que os lados reproduziram a mesma queda.

O Canvas tem 1.280 × 720 pixels CSS e 1.000 bolinhas. Tudo Caro usa o roteiro A8. Maratona é a pista oficial `cima4` e usa a fita F35. Os perfis A e B mantêm o DPR 1 e o throttling 4× do CDP, com a RTX no A e Canvas 2D e rasterização em software no B. Os perfis RTX em DPR 1 e 2 usam CDP 1×. O Chromium roda em janela X11, limitado a 4 GiB e às CPUs 4–11. Na bancada determinística, sua thread principal fica na CPU 8. Na confirmação por RAF, o Chromium usa 8–11 enquanto as provas RGBA usam 4–7. Node fica na CPU 2.

## Reprodução

A [evidência da F45](evidencias.tar.gz) reúne tempos por quadro, intervalos de RAF, hashes RGBA, assinaturas físicas e os diffs das sondas.

A partir desta branch, com os objetos Git locais, Chromium e `playwright-core`. Os launchers usam loopback e registram a carga sob a trava do surge. Os nomes dos perfis seguem a F44 e as variáveis `F34_CHROMIUM` e `PLAYWRIGHT_CORE` permitem trocar os binários.

```bash
systemd-run --user --unit=gude-f45-prs --collect --working-directory="$PWD" \
  --setenv=F45_TEMP=/tmp/gude-f45-local "$PWD/bancada/prs-corrigidos/medir-prs.sh"

systemd-run --user --unit=gude-f45-janela --collect --working-directory="$PWD" \
  --setenv=F45_TEMP=/tmp/gude-f45-local "$PWD/bancada/prs-corrigidos/confirmar-janela.sh"

systemd-run --user --unit=gude-f45-otimizada --collect --working-directory="$PWD" \
  --setenv=F45_TEMP=/tmp/gude-f45-local "$PWD/bancada/prs-corrigidos/validar-otimizada.sh"

systemd-run --user --unit=gude-f45-pages --collect --working-directory="$PWD" \
  --setenv=F45_TEMP=/tmp/gude-f45-pages --setenv=F45_SMOKE=1 \
  "$PWD/bancada/prs-corrigidos/provar-pages.sh" pages-2.7-imagem
```

O modo `extra-tempo` de `bancada/imagem-gpu/executar.sh` recebe `F44_PLANO` com `bissecao.json` ou `otimizada.json`, `F44_TEMP` para os dados auxiliares, o caminho de saída e a lista de perfis. `resumir.py --metrica paredeMs` usa o tempo total da fita, `--soma-total` soma as três cenas da otimizada, `--cortes` usa só as poses do corte e `--janela --p95` resume o p95 do desenho com RAF. O padrão usa a mediana dos deltas por quadro.
