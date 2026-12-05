# F37 — As cópias de sombras e ladrilhos pesam no 3D em software

Na Maratona com 1.000 bolinhas, o desenho ocupou **52% da CPU rastreada sem queda** e **71% com queda**. Com queda, as cópias da sombra vermelha, dos ladrilhos, da sombra da plataforma e da sombra do piso somaram **59% do tempo síncrono de desenho**. A composição e a rasterização do Chromium fora do callback somaram **menos de 1% da CPU rastreada** nesse cenário com queda.

O spike reduziu o retângulo copiado no tremor. Na Maratona com queda e 1.000 bolinhas, a cadência mediana foi de **10,42 → 11,04 FPS em A** e **4,17 → 4,66 FPS em B**. O recorte alterou pixels durante a queda, inclusive no zoom e no arrasto. O patch fica na bancada, sem branch de PR.

## Perfil B no Testar da v2.7 otimizada

05/12/2026, surge. Base `96ccda2`. Chromium 159.0.8154.6 com janela no Xvfb `2800×1800×24`, viewport `1280×720`, DPR 1. Chromium e filhos nas CPUs 4–11, escopo systemd com `MemoryMax=4294967296` conferido. Node 26.13.1 na CPU 2. CDP em 4× nos dois perfis. A confirmou NVIDIA RTX 4090 Laptop com ANGLE/Vulkan, Canvas 2D e rasterização habilitados. B confirmou SwiftShader e `disabled_software` para Canvas 2D e rasterização, com `--disable-gpu --disable-accelerated-2d-canvas --disable-gpu-rasterization`.

A câmera inicial enquadra a pista toda. Sem queda, o Testar faz a largada normal. Com queda, a bancada espalha as bolinhas, corta no passo 1 e depois a cada 10 passos, como na F34. A bancada abre a Maratona pelo `aoTestar` porque a pista oficial supera o campo do editor. Serve os snapshots via localhost e bloqueia solicitações externas. O roteiro da F34 está em `4a8b7bd:bancada/pc-fraco/README.md`.

### CPU por cenário

Percentuais sobre a soma da CPU rastreada. As marcas `tts` separam o início do callback, o fim da preparação física e o fim do desenho. “Até o desenho” inclui passo, corte físico e preparação do quadro. “Ciclo da página” mede `WebFrameWidgetImpl::UpdateLifecycle`. Viz usa `Display::DrawAndSwap`, compositor usa `ProxyImpl::ScheduledActionDraw` e raster fora do callback usa `RasterTask`. Os eventos aninhados são deduplicados por thread. A janela nominal do perfil é de 6,2 s. FPS aqui serve para ler a própria tomada perfilada. O denominador cobre os eventos selecionados e exclui a espera entre callbacks.

| Pista | Bolinhas | Queda | Quadros | FPS | Até o desenho | Desenho | Ciclo da página | Viz | Compositor | Raster |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cima1 | 200 | Sem | 148 | 23,86 | 59,8% | 20,8% | 11,8% | 6,1% | 0,6% | 0,9% |
| Cima1 | 1.000 | Sem | 50 | 8,02 | 55,6% | 37,6% | 4,3% | 1,9% | 0,2% | 0,3% |
| Maratona | 200 | Sem | 77 | 12,30 | 34,1% | 60,2% | 3,4% | 1,8% | 0,2% | 0,3% |
| Maratona | 1.000 | Sem | 58 | 9,14 | 44,2% | 52,0% | 2,4% | 1,1% | 0,1% | 0,2% |
| Cima1 | 200 | Com | 21 | 3,26 | 6,0% | 92,9% | 0,6% | 0,3% | <0,1% | 0,1% |
| Cima1 | 1.000 | Com | 21 | 3,08 | 11,8% | 87,0% | 0,7% | 0,3% | <0,1% | 0,1% |
| Maratona | 200 | Com | 33 | 5,01 | 23,3% | 75,0% | 1,0% | 0,5% | 0,1% | 0,1% |
| Maratona | 1.000 | Com | 35 | 5,26 | 27,9% | 70,5% | 1,0% | 0,5% | <0,1% | 0,1% |

`SoftwareRenderer::DoDrawQuad` consumiu cerca de 0,7 a 0,9 ms de CPU por quadro dentro de Viz. Os eventos nativos de Skia registrados dentro do desenho cobriram 14,2% e 16,1% de toda a CPU rastreada na Maratona de 1.000 sem e com queda. O trace registra parte do trabalho nativo. Uma chamada de cópia pode materializar trabalho de desenho enfileirado antes dela.

### Chamadas em desenho.js

Percentuais **do tempo de parede dentro do desenho**, em blocos exclusivos, inclusive a espera dentro do Canvas. Rampas incluem traços, degradês e máscaras de `desenharRampa`. Sombra do piso mede a cópia em `desenharPlataforma`. No tremor, separei a cópia da sombra produzida por `sombraVermelha` do trecho com clip e fundo em `desenharQuedaDosBlocos`. O tempo de ladrilhos soma cópias de dentro e de fora do tremor.

| Pista | Bolinhas | Queda | Maiores trechos |
| --- | ---: | --- | --- |
| Cima1 | 200 | Sem | Sprites 41,5%, sombra de contato 28,2%, topos dos postes 8,1%. |
| Cima1 | 1.000 | Sem | Sprites 42,5%, sombra de contato 32,6%, rampas 13,0%. |
| Maratona | 200 | Sem | Rampas 31,4%, `copiarLadrilho` 27,6%, topos dos postes 12,2%, `desenharCanhao` 10,0%. |
| Maratona | 1.000 | Sem | Rampas 26,7%, `copiarLadrilho` 20,4%, sprites 14,2%, sombra de contato 10,2%. |
| Cima1 | 200 | Com | Cópia da sombra da plataforma 45,5%, cópia da sombra vermelha 21,3%, clip e fundo no tremor 12,9%, rampas 6,8%. |
| Cima1 | 1.000 | Com | Cópia da sombra da plataforma 42,2%, cópia da sombra vermelha 19,2%, clip e fundo no tremor 16,7%, sombra do piso 3,6%. |
| Maratona | 200 | Com | Cópia da sombra vermelha 22,4%, `copiarLadrilho` 16,3%, sombra da plataforma 13,3%, sombra do piso 11,4%, clip e fundo no tremor 9,9%. |
| Maratona | 1.000 | Com | Cópia da sombra vermelha 21,1%, `copiarLadrilho` 15,0%, sombra da plataforma 12,3%, sombra do piso 10,3%, clip e fundo no tremor 9,4%. |

Os primeiros quadros da Maratona constroem rampas e ladrilhos. Tirando os três primeiros, sem queda e com 1.000 bolinhas, `copiarLadrilho` ficou em 26,6% do desenho, sprites em 20,6% e sombra de contato em 15,0%. A criação da sombra vermelha ficou abaixo de 2% nos quatro casos de queda. O código usa `filter: blur` para materializar camadas e apagar a sombra no corte. O `shadowBlur` do tema neon roda no preparo. `getImageData` aparece no cálculo da cor média e no preparo opcional dos ladrilhos guardados, fora do callback recorrente medido. A prova de pixels usa leitura de volta em outro canvas.

## Três alvos para preservar o RGBA

1. **Tremor e ladrilhos.** Cular cópias cujo destino inteiro fica fora do clip expandido pela amostragem. Conservar a transformação, a ordem, a sobreposição de bordas e a chamada original de `drawImage` nas cópias parcialmente visíveis. O spike tentou reduzir também essas cópias e encontrou diferenças de RGBA.
2. **Sombras.** Medir quanto custa materializar o snapshot e reaproveitar o mesmo conteúdo da sombra da plataforma até o próximo corte, com as mesmas dimensões, destino, alfa e filtro. A sombra vermelha já fica guardada por bloco. O custo aparece ao copiar a imagem. No corte, medir a invalidação da sombra a cada `destination-out`. A F34 já mediu ganho com um recorte que mantém a origem da camada, incorporado em `96ccda2`.
3. **Máscara das rampas.** Guardar a máscara preta rasterizada por ladrilho e reutilizar quando dimensão, transformação e sequência de polígonos forem iguais. Isso conserva a geometria do antialias e as duas composições da rampa. O alvo vale nos quadros que reconstroem ladrilhos.

## A/B em janela

Cada linha tem três pares em ordem alternada. O controle A/A é um segundo snapshot de `96ccda2` com os mesmos bytes do primeiro. A/A e A/B dividem a tomada de base dentro da rodada. A ordem dos dois alvos alterna. Janela nominal de 2,5 s. A carga de 1 min do host ficou entre 12 e 23 durante as tomadas, com outras frentes no surge.

| Perfil | Pista | Bolinhas | FPS base → spike | Δ FPS mediano por par | Δ A/A por par | p95 de desenho base → spike |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| A | Cima1 | 200 | 29,60 → 32,39 | +2,7% | −13,6%, +18,6%, +19,9% | 24,5 → 24,6 ms |
| A | Cima1 | 1.000 | 11,10 → 9,92 | −9,6% | +6,2%, −5,0%, −23,3% | 58,9 → 70,0 ms |
| A | Maratona | 200 | 14,49 → 12,45 | −8,6% | +4,0%, −13,5%, +13,4% | 56,7 → 64,1 ms |
| A | Maratona | 1.000 | 10,42 → 11,04 | +4,2% | +2,3%, −1,3%, −10,1% | 65,0 → 55,7 ms |
| B | Cima1 | 200 | 3,48 → 3,40 | −3,2% | −19,4%, −6,7%, +10,8% | 562,2 → 603,4 ms |
| B | Cima1 | 1.000 | 3,53 → 3,54 | +3,1% | +6,3%, +3,8%, +16,5% | 534,5 → 538,3 ms |
| B | Maratona | 200 | 3,80 → 4,33 | −8,4% | +10,8%, +37,1%, +13,7% | 549,7 → 524,3 ms |
| B | Maratona | 1.000 | 4,17 → 4,66 | +14,4% | +15,6%, −3,4%, +7,3% | 509,3 → 456,2 ms |

Todos os casos da tabela têm queda. A mediana dos deltas de cada par pode divergir da razão entre as medianas de FPS. Na Maratona de 1.000 em B, os três A/B subiram (+24,1%, +5,3%, +14,4%) e o protótipo ficou cerca de 7–9% à frente da tomada A/A correspondente em cada rodada. Em A, os pares da Maratona de 1.000 deram +4,2%, +11,2% e −3,0%. A interrupção da primeira bateria deixou incompletas as amostras A/B sem queda na Maratona. O perfil de CPU cobre a matriz inteira e o patch só habilita o recorte dentro do tremor.

## Provas e reprodução

- **Física.** `conferir.mjs` confirmou as quatro corridas de 6 s de `0741412`, com checkpoints a cada 30 passos, Cima1 e Maratona, 200 e 1.000 bolinhas, nas duas aplicações do patch. A alteração se limita a `desenho.js`. `fisica.js` é idêntico byte a byte a cada base.
- **RGBA em software.** Com canvas opaco, divergiram 206 de 1.376 quadros contra `96ccda2` em DPR 1 e 2. Contra `0741412`, divergiram 36 de 344 em DPR 1, tanto com o canvas opaco quanto com o canal alfa padrão do Testar. Nessa prova com o alfa padrão, houve 3 quadros diferentes com câmera parada, 16 no zoom e 17 no arrasto. Base e candidata recebem o mesmo estado da simulação, sequência de poses e relógio. O teste compara os quatro canais por pixel, em vista inteira e de perto, com tremor, corte e fade, injetando a pose de cada quadro no desenhador.
- **Contraexemplo.** Cima1, DPR 1, câmera de perto, passo 5, antes do primeiro corte. O pixel (461, 240) mudou de RGB (189, 195, 225) para (190, 196, 225), alfa 255 dos dois lados. A cópia recortada forneceu outro valor para a mesma posição.
- **Evidência.** [Amostras, CPU, diffs de pixel e conferidor](amostras.json.gz). [Patch experimental](prototipo.patch). [Agendador da bancada](../queda/agendador.mjs).

```sh
export F34_TEMP=$(mktemp -d /tmp/gude-f37.XXXXXX)
pasta=bancada/3d-software
"$pasta/preparar.sh"
F37_TRACE=1 F34_MS=6200 F34_PARES=1 "$F34_TEMP/bancada/pc-fraco/executar.sh" b perfil.json > "$F34_TEMP/perfil.jsonl"
python3 "$pasta/resumir.py" perfil "$F34_TEMP"
F34_CONTROLE_COMUM=1 F34_MS=2500 F34_PARES=3 "$F34_TEMP/bancada/pc-fraco/executar.sh" a,b comparar-queda.json > "$F34_TEMP/pares.jsonl"
python3 "$pasta/resumir.py" pares "$F34_TEMP/pares.jsonl"
F37_ALPHA_OPACO=1 taskset -c 2 node "$pasta/pixels.mjs" original candidata
F37_ALPHA_OPACO=1 taskset -c 2 node "$pasta/pixels.mjs" felps felps-patch cima1,cima4 1000 1
taskset -c 2 node "$pasta/pixels.mjs" felps felps-patch cima1,cima4 1000 1
```

O teste de pixels retorna 1 ao encontrar divergência. `preparar.sh` recupera os scripts da F34 e a instrumentação da F31 pelos commits locais e aplica os patches de bancada. `executar.sh` cuida do registro de carga e da janela no Xvfb. A reprodução gera os traces completos.
