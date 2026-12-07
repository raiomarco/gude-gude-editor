# F71 · O traço das paredes domina o Simples com câmera móvel

A faixa vertical reduziu de **44,7% a 53,1%** o tempo por quadro na fita e aumentou de **40,6% a 56,5%** o FPS em janela. O RGBA repetiu a v2.7 em software e na RTX. A entrega está no ramo local `fix/otimizado-simples-camera`.

Medição de 07/12/2026 no surge. O Testar rodou com 1.000 bolinhas, `?worker=1` e base `bede5e5`. A câmera da bancada enquadra a bolinha viva mais adiantada pela projeção no caminho da pista. O zoom variou de 0,28 a 0,70. As bolinhas do teste em janela e da prova começam espalhadas pelos trechos centrais da pista, conforme a montagem usada nas sondas da bancada.

## Perfil B no Chromium em janela

DPR 1, canvas de 1.280 × 720, CDP a 4× e raster por software confirmado. A tabela usa CPU do renderizador principal, da composição e do raster como denominador. O Skia roda principalmente dentro de `Commit` no renderizador, por isso essas duas linhas se sobrepõem.

| Medida | Maratona | Tudo Caro |
| --- | ---: | ---: |
| Tempo de parede por quadro | 68,86 ms | 108,15 ms |
| Quadros completos no trace | 130 | 84 |
| Posições distintas da câmera | 131 | 85 |
| Raster inclusivo do Skia | **74,3%** | **78,1%** |
| `Commit`, incluindo o raster | 82,5% | 83,3% |
| Emissão de comandos da pista | 3,8% | 4,8% |
| Emissão de comandos das bolinhas | 3,0% | 2,0% |
| Cálculo e aplicação da câmera | 1,8% | 2,4% |
| Aplicação de retratos do Worker | 1,2% | 1,1% |
| CPU do Worker em paralelo, por quadro | 30,16 ms | 46,53 ms |
| Da chamada ao Worker ao desenho, tempo de parede por quadro | 1,07 ms | 1,35 ms |

[Resumo](evidencias/perfil-b-resumo.jsonl) · [Quadros](evidencias/perfil-b.jsonl.gz) · [Trace Maratona](evidencias/trace-maratona.json.gz) · [Trace Tudo Caro](evidencias/trace-tudo-caro.json.gz)

Na fita do perfil B, retirei um grupo de comandos por tomada para localizar o custo dentro do raster. Cada sonda abaixo tem um par, com 24 quadros medidos e duas execuções da base. Esses cortes alteram a imagem e servem para atribuir custo. As economias se sobrepõem.

| Comando removido | Maratona | Tudo Caro |
| --- | ---: | ---: |
| Só `stroke()` das paredes | **58,1%** | **59,8%** |
| Paredes, postes e obstáculos | 60,8% | 65,0% |
| Chão, preenchimento e traço | 24,4% | 23,3% |
| Turbos e seu recorte | 4,9% | 2,1% |
| Bolinhas | 5,7% | 4,0% |
| Só postes | 2,9% | 3,1% |

A Maratona tem 13.986 segmentos de parede e a Tudo Caro tem 24.909. O traço das paredes sozinho cruzou o corte de 15% nas duas pistas. O A/A das duas sondas desse traço foi de 0,02% e 0,75%. [Traço das paredes](evidencias/sonda-sem-parede.jsonl) · [Paredes completas](evidencias/sonda-paredes.jsonl) · [Chão](evidencias/sonda-chao.jsonl) · [Turbos](evidencias/sonda-turbos.jsonl) · [Bolinhas](evidencias/sonda-bolinhas.jsonl) · [Postes](evidencias/sonda-sem-postes.jsonl)

## Protótipos

1. **Reduzir só o traço das paredes por faixa vertical.** Foi a ideia priorizada pelo perfil. O primeiro ensaio incluiu o traço do piso e mudou o RGBA em 28/28 quadros da Maratona a 320 × 239 nos dois DPRs. Isolar cada traço ainda mudou pixels na Maratona em 320 × 239 e 585 × 464. Com os extremos do caminho preservados, a margem de 96 pixels físicos ainda mudou entre 21 e 35 pixels no primeiro quadro divergente desses tamanhos, até três níveis por canal. As sondas curtas com 512 e 2.048 pixels passaram nesses dois tamanhos.
2. **Rasterizar chão e paredes em coordenadas de mundo e recompor com a transformação original.** O protótipo reutilizou as camadas da base e reduziu a escala de raster até a pista caber no limite de 2.048 px. A seguir aplicou a matriz original da câmera. Em software, DPR 1, a composição mudou 19/28 quadros da Maratona e 27/36 da Tudo Caro, com A/A estável. A reamostragem do bitmap muda a cobertura das bordas.

O ensaio com margem de 2.048 pixels conserva a caixa do caminho completo, a ordem dos segmentos que entram no traço, o preenchimento do piso e o caminho inteiro do `clip()` dos turbos. Usa a assinatura de raster da F70b para ativar a faixa em software. O caminho direto atende a RTX e os outros rasters. A geometria da pista e o código da física são os mesmos de `bede5e5`.

[Faixa inicial](evidencias/faixa-inicial.jsonl.gz) · [Só paredes](evidencias/faixa-so-paredes.jsonl) · [Só piso](evidencias/faixa-so-piso.jsonl) · [Margem 96](evidencias/faixa-margem-96.jsonl) · [Margem 512](evidencias/faixa-margem-512.jsonl) · [Margem 2.048](evidencias/faixa-margem-2048.jsonl) · [Cache em coordenadas de mundo](evidencias/sonda-mundo.jsonl)

## Prova do Testar a relógio fixo

Dois percursos, DPRs 1 e 2 e cinco tamanhos de canvas em pixels CSS. Foram usados 320 × 239, 585 × 464, 911 × 697, 1.280 × 720 e 1.920 × 1.080. Cada caso tem 48 quadros seguindo a frente da corrida, três antes de largar e 12 com enquadramentos próximos aos turbos. O quadro de carregamento foi comparado à parte. O Testar de `0741412` rodou a física na página. O controle `bede5e5` e a candidata `db03182` rodaram com `?worker=1`. A prova compara o hash SHA-256 do RGBA completo e o estado da simulação, incluindo assinaturas, poses e placares.

Em software, os 20 casos tiveram A/A estável. A candidata e a base repetiram os 1.260 quadros e as 20 aberturas da v2.7. O traço reduzido entrou em 1.145 quadros, entre eles os 960 com a câmera seguindo. [Prova em software](evidencias/prova-software.jsonl.gz)

Na RTX 4090, com canvas 2D acelerado confirmado, os outros 20 casos também repetiram os 1.260 quadros e as 20 aberturas. Foram cinco execuções da v2.7 por configuração da Maratona e duas por configuração da Tudo Caro. O A/A repetiu o mesmo RGBA em todas elas. A RTX usou o traço completo. [Prova na RTX](evidencias/prova-rtx.jsonl.gz)

Além da comparação de física quadro a quadro no Testar, o conferidor em Node repetiu **43/43 referências históricas já validadas para a v2.7**. São oito casos da corrida padrão, nove extras, dez de estresse e 16 com queda de blocos. [Conferência de física](evidencias/fisica.log)

## Desempenho contra `bede5e5` com Worker

Nos perfis B e C, cada par tem duas tomadas da base e uma da candidata, em DPR 1 e 1.280 × 720. A candidata é comparada à média das duas bases de cada par. A coluna de ganho é a mediana pareada. O A/A é a maior diferença relativa entre as duas bases dos cinco pares.

### Fita determinística

A bancada reaplicou as mesmas poses e câmeras, com 24 quadros medidos por tomada. A montagem herdada põe 999 bolinhas na pista e uma perto do final. O tempo inclui a leitura de um pixel que sincroniza o Canvas. A candidata ganhou nos cinco pares de cada série.

| Perfil | Pista | Base → candidata (ms/quadro) | Redução mediana | A/A máximo |
| --- | --- | ---: | ---: | ---: |
| B | Maratona | 44,16 → 20,96 | **53,1%** | 2,1% |
| B | Tudo Caro | 82,79 → 45,53 | **44,7%** | 1,7% |
| C | Maratona | 68,06 → 32,20 | **52,8%** | 1,1% |
| C | Tudo Caro | 118,66 → 64,90 | **45,2%** | 1,9% |

[Pares da fita B](evidencias/fita-b.jsonl.gz) · [Pares da fita C](evidencias/fita-c.jsonl.gz)

### Janela em tempo real

Cada tomada mediu 6,2 s depois do aquecimento e da largada. O FPS ganhou nos cinco pares de cada série e superou o A/A máximo. O p95 também caiu nos cinco pares de cada série. Na Maratona em C, a queda mediana do p95 ficou dentro da maior oscilação do A/A.

| Perfil | Pista | Base → candidata (FPS) | Ganho de FPS · A/A máx. | Base → candidata (p95, ms) | Redução do p95 · A/A máx. |
| --- | --- | ---: | ---: | ---: | ---: |
| B | Maratona | 17,26 → 26,19 | **53,3%** · 7,3% | 64,75 → 44,00 | 32,5% · 8,4% |
| B | Tudo Caro | 10,21 → 14,45 | **40,6%** · 7,7% | 106,05 → 85,60 | 20,9% · 6,2% |
| C | Maratona | 11,10 → 17,22 | **56,5%** · 9,1% | 100,45 → 68,60 | 34,3% · 34,8% |
| C | Tudo Caro | 5,98 → 8,44 | **47,0%** · 26,4% | 197,50 → 149,00 | 24,6% · 21,1% |

[Pares da janela B](evidencias/janela-b.jsonl.gz) · [Pares da janela C](evidencias/janela-c.jsonl.gz) · [Resumo dos pares](evidencias/tempo-resumo.jsonl)

## Commits locais

| Ramo | Commit | Base |
| --- | --- | --- |
| `spike/simples-camera`, candidato medido | `db03182` | `bede5e5` |
| `fix/otimizado-simples-camera` | `2fce95f` | `bede5e5` |

O commit de entrega tem a mesma árvore Git da candidata testada. Ele traz a alteração de desenho em `editor.js` e `externo.js`.

## Como reproduzir

O roteiro usa o Chromium 159.0.8154.6 em janela X11 com Xvfb, canvas e raster verificados por CDP. O Node fica na CPU 28. O Chromium usa CPUs 20–27 nos perfis B (4×) e C (6×), e 4–11 na RTX (1×). O navegador roda num escopo de 4 GiB. Os modos `fita` e `pixel` reaproveitam o reprodutor de `9be1e45`, com poses do Worker e a câmera da frente da corrida. O perfil e o ensaio em janela passam pela entrada normal do Testar, com ganchos da bancada para a câmera e as marcações.

```bash
tmp_f71=$(mktemp -d /tmp/gude-f71-repetir.XXXXXXXX)
ref_f71=db03182
for ensaio_f71 in 'perfil b' 'prova b' 'prova rtx' 'fita b' 'fita c' 'janela b' 'janela c'; do
  read -r modo_f71 perfil_f71 <<< "$ensaio_f71"
  tamanhos_f71=1280x720
  duracao_f71=6200
  if [[ "$modo_f71" == perfil ]]; then
    duracao_f71=9000
  fi
  if [[ "$modo_f71" == prova ]]; then
    tamanhos_f71=320x239,585x464,911x697,1280x720,1920x1080
  fi
  systemd-run --user --wait --collect --unit="gude-f71-repetir-$modo_f71-$perfil_f71" \
    --working-directory="$PWD" --setenv=F69_SKIA=1 --setenv="F69_MS=$duracao_f71" \
    --setenv="F71_TAMANHOS=$tamanhos_f71" \
    --property="StandardOutput=append:$tmp_f71/$modo_f71-$perfil_f71.jsonl" \
    /usr/bin/bash bancada/simples-camera/executar.sh "$modo_f71" "$perfil_f71" \
    "$tmp_f71" "$ref_f71" normal
done
python3 -I bancada/simples-camera/resumir.py perfil "$tmp_f71/perfil-b.jsonl"
python3 -I bancada/simples-camera/resumir.py tempo \
  "$tmp_f71/fita-b.jsonl" "$tmp_f71/fita-c.jsonl" "$tmp_f71/janela-b.jsonl" "$tmp_f71/janela-c.jsonl"
systemd-run --user --wait --collect --unit=gude-f71-repetir-fisica \
  --working-directory="$PWD" --property="StandardOutput=append:$tmp_f71/fisica.log" \
  /usr/bin/bash bancada/simples-camera/executar.sh fisica b "$tmp_f71" HEAD
```
