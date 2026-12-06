# F51 · O editor e a física ganharam tempo com a imagem da v2.7

Medição de 05/12/2026 no surge entre a **v2.7 `0741412`** e a **otimizado-2.7 `c346370`**. A coleta fechou 120 tomadas de física, 48 cenários na fita e 468 tomadas válidas em janela. O editor usa uma montagem de 200 peças. [Matriz completa](matriz.md) · [Amostras por tomada](evidencias.tar.gz)

No editor em software, arrastar uma peça passou de **4,3 para 13,0 FPS**. Gerar o mesmo código levou **3,05 s → 192 ms**. Na física, **quatro dos oito cenários** passaram do A/A, incluindo Grande Prêmio com 1.000 bolinhas (**25,0% de ganho**).

| Cenário | v2.7 | Otimizado | Ganho | A/A |
|---|---:|---:|---:|---:|
| Física · Maratona · 1.000 | 7,840 ms/passo | 7,730 ms/passo | +15,3% | 25,0% |
| Física · Grande Prêmio · 1.000 | 10,746 ms/passo | 8,104 ms/passo | **+25,0%** | 21,8% |
| Fita · Maratona 3D com queda · DPR 1 · surge | 41,6 ms/quadro | 37,2 ms/quadro | **+9,9%** | 8,1% |
| Fita · Maratona 3D com queda · DPR 1 · A | 147,4 ms/quadro | 137,2 ms/quadro | **+8,7%** | 8,6% |
| Fita · Maratona 3D com queda · DPR 1 · B | 512,9 ms/quadro | 463,6 ms/quadro | +3,0% | 11,8% |
| Janela · Maratona 3D com queda · DPR 1 · surge | 9,8 FPS | 10,9 FPS | +9,1% | 15,9% |
| Janela · Maratona 3D com queda · DPR 1 · surge · p95 | 224,9 ms | 183,4 ms | +18,5% | 27,0% |
| Editor · Arrastar peça · surge | 42,2 FPS | 49,4 FPS | **+17,1%** | 6,5% |
| Editor · Arrastar peça · B | 4,3 FPS | 13,0 FPS | **+193,4%** | 10,9% |
| Editor · Gerar código · surge | 339,8 ms | 21,1 ms | **+93,2%** | 22,6% |
| Editor · Gerar código · B | 3.052,8 ms | 191,5 ms | **+93,7%** | 15,9% |
| Editor · Abrir Testar e acionar Largar · surge | 217,3 ms | 75,0 ms | **+65,3%** | 17,8% |
| Editor · Abrir Testar e acionar Largar · B | 2.102,2 ms | 711,1 ms | **+66,2%** | 14,9% |

Ganho positivo significa menor tempo ou maior FPS. Os destaques superaram o A/A e apareceram em pelo menos quatro de cinco rodadas, ou nas três rodadas quando a série tem três. A matriz traz também câmera, zoom e os 48 cenários do Testar.

A fita mostrou ganhos de **8,2% a 9,9%** em algumas cenas 3D com queda e RTX. Em software, três casos 3D sem queda passaram do A/A, com **3,2% a 3,6%** de ganho. Os casos simples ficaram dentro do A/A.

Em janela no surge, a Maratona 3D em DPR 2 sem queda teve p95 do intervalo de **66,6 → 100,1 ms** e piorou nas três rodadas. O aumento pareado foi de 71,7%, com A/A de 50,0%. Na fita da mesma cena, o ganho de 3,9% ficou dentro do A/A de 7,2%. No perfil A com queda, a mesma pista em DPR 2 registrou 4,1 → 6,4 FPS e p95 de 966,7 → 600,0 ms em janela. No perfil B, a Maratona 3D com queda em DPR 1 teve 0,7 → 0,8 FPS e p95 de 6,7 → 5,7 s, ambos dentro do A/A.

## Variação entre as duas cópias da v2.7

| Bloco | Maior A/A |
|---|---:|
| Física, ms/passo | 25,0% |
| Fita, surge / A / B | 8,1% / 13,7% / 11,8% |
| Janela, FPS / p95 do intervalo · surge | 83,2% / 94,8% |
| Janela, FPS / p95 do intervalo · A | 53,6% / 126,3% |
| Janela, FPS / p95 do intervalo · B | 30,5% / 43,4% |
| Editor, FPS / p95 do intervalo / tempo das ações · surge | 8,8% / 66,4% / 22,6% |
| Editor, FPS / p95 do intervalo / tempo das ações · B | 29,8% / 50,0% / 15,9% |

## Imagem e física idênticas nas provas

A imagem é idêntica pixel a pixel em cada perfil testado. A física é idêntica nos estados e checkpoints comparados.

- A F44 estabeleceu o A/A de imagem, com **zero divergência RGBA** entre execuções da v2.7. Comparou os quatro canais com tolerância zero no mesmo perfil, incluindo RTX, software, DPR 1 e DPR 2. [F44 · Método e cobertura](../imagem-gpu/README.md)
- A F45 verificou a correção `8203efb`. Registrou **0/654 quadros 3D** e **0/236 quadros de editor, miniaturas e Testar** divergentes por perfil. As assinaturas físicas coincidiram em checkpoints a cada 30 passos em quatro casos. `c346370` mantém os mesmos blobs de física, Rapier, desenho e Testar dessa revisão. [F45 · Provas da versão corrigida](../prs-corrigidos/README.md)
- A F50b verificou os arquivos de `c346370` na página lado a lado. Foram **0/223 quadros divergentes** por combinação de backend, DPR e custo interno fixo de 2 ms ou 9 ms. Os dois custos cobrem os ramos do atalho dos encontros, acionado aos 8 ms. Com o relógio real, a própria v2.7 variou entre execuções. O Testar coincidiu em RGBA e a simulação de 200 bolinhas teve o mesmo SHA-256 dos estados e assinatura final `9a30f086` aos 360 passos. [F50b · Prova da página](https://github.com/raiomarco/gude-gude-editor/blob/1f1d23d4b5641ca1999470d2de5afbb22f291667/bancada/arrasto-rtx/PAGINA.md)
- A F51 rodou os 3.600 passos da física em processos independentes, com a mesma semente e a mesma sequência de passos. A matriz registra a assinatura final por pista e quantidade.

## Como foi medido

- **Física.** Oito cenários, 200 e 1.000 bolinhas em cada pista oficial. Maratona é a Cima4. Cada rodada alterna três processos novos, duas v2.7 e uma otimizada. São cinco rodadas por cenário, 60 s simulados por tomada e CPU 18, núcleo E sem SMT.
- **Desenho do Testar.** Maratona e Tudo Caro, 1.000 bolinhas e câmera mostrando a pista inteira. A fita determinística da F40/F45 reaplica 24 quadros com as mesmas poses, câmera e relógio. Alterna A/A/B a cada quadro, com cinco rodadas após aquecimento. O tempo inclui desenho e leitura síncrona de um pixel. A pista sem queda mantém a distribuição inicial de bolinhas do caso com queda. A bancada injeta a agenda de cortes na física e o estado de queda no 3D. No simples, as duas versões mantêm a geometria que o Testar desenha.
- **Janela.** O Testar roda com RAF e relógio real, sem leitura de pixel. Três rodadas por perfil e caso. FPS conta quadros desenhados. A matriz mostra o p95 do intervalo entre eles e o p95 da chamada síncrona de desenho. A duração nominal é 2,2 s, estendida quando o caso precisa de mais quadros ou ainda não registrou dois cortes. Um p95 calculado com poucos intervalos costuma coincidir com o maior deles. O perfil B e as repetições usam a opção do Testar «Continuar devagar», com o limite de passos por quadro. Oito rodadas do perfil A com pausa ou menos de dois cortes foram refeitas por inteiro.
- **Editor.** Três rodadas por perfil, DPR 1. A mesma montagem de 200 peças é carregada antes de cada gesto. A bancada mede a cadência ao arrastar peça, arrastar câmera ou dar zoom. Mede também o clique de confirmação do código e o intervalo de clicar em Testar até acionar Largar, com 200 bolinhas em modo simples. Confere o hash do código e a mudança de peça ou câmera.
- **Leitura.** v2.7 é a mediana da média das duas cópias por rodada. O ganho é a mediana das diferenças percentuais pareadas. A/A é a maior diferença entre as cópias da v2.7, dividida pela média do par. Um ganho que fica dentro do A/A tem a mesma ordem da variação observada entre cópias iguais.

| Perfil | Canvas e rasterização | CDP | Chromium | Renderizador da fita | Node |
|---|---|---:|---|---:|---:|
| Surge | RTX 4090 Laptop, ANGLE Vulkan | 1× | CPUs 4–11 | CPU 8 | CPU 2 |
| A da F34 | RTX 4090 Laptop, ANGLE Vulkan | 4× | CPUs 4–11 | CPU 8 | CPU 2 |
| B da F34 | Software, SwiftShader | 4× | CPUs 20–27 | CPU 24 | CPU 28 |

Chromium 159.0.8154.6 em X11, Xvfb `2800×1800×24`, viewport `1280×720`, escopo systemd de 4 GiB e Node 26.13.1. O perfil B usa os núcleos E reservados para esta frente. A F34 original usava as CPUs 4–11 para esse perfil. A fita B coincidiu com parte das medições RTX em conjuntos de CPUs distintos. A janela B rodou como única série da F51, com outras cargas no surge. A série na RTX começou às 20h15 após dez minutos sem a F47. A alteração do launcher durante a janela B causou um erro de shell após a última tomada. A releitura do arquivo confirmou as 162 tomadas válidas do perfil B e a baixa da carga.

### Reprodução

Com os objetos Git locais, Chromium e Playwright Core. Os navegadores só acessam o servidor local da bancada. Rode uma série pesada por vez e confira load1 de até 60 antes de iniciar. Antes da série RTX, confirme dez minutos de ausência de `gude-f47` da fila de carga.

```bash
temp_f51=$(mktemp -d /tmp/gude-f51.XXXXXXXX)
roteiro_f51="$PWD/bancada/oficial-imagem"
"$roteiro_f51/executar.sh" preparar "$temp_f51"

systemd-run --user --unit=gude-f51-fisica --collect --working-directory="$PWD" \
  "$roteiro_f51/carga.sh" fisica taskset -c 18 node "$roteiro_f51/fisica.mjs" \
  "$temp_f51/v27" "$temp_f51/otimizado" "$temp_f51/fisica.jsonl"

# Repita a chamada para cada combinação de fita/janela e b/surge/a.
modo_f51=fita
perfil_f51=b
systemd-run --user --unit="gude-f51-$modo_f51-$perfil_f51" --collect \
  --working-directory="$PWD" --setenv=F34_TEMP="$temp_f51" \
  --property=StandardOutput="append:$temp_f51/$modo_f51-$perfil_f51.jsonl" \
  "$roteiro_f51/executar.sh" "$modo_f51" "$perfil_f51"

python3 -I "$roteiro_f51/resumir.py" --exigir-completo "$temp_f51"
```
