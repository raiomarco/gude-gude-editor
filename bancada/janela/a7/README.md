# A7 — Queda, postes e canhões dominam os quadros pesados do Testar

Foram **192 cenários em janela, dois pares por cenário e 768 tomadas**. Na v2.7, 78 passaram de 16,7 ms no p95 da principal pela mediana dos pares. Em 61, o p95 passou do limite nas duas tomadas. O otimizado D1 levou a primeira contagem a 43, com os tempos arredondados a 0,1 ms. Queda em vista toda e o 3D de Tudo Caro concentram os maiores custos. [Matriz completa](matriz.md).

## Próxima rodada de PRs

Tempos por parte vêm de perfis em janela. Os ganhos de implementação nova são estimativas de ordem de grandeza. Valores do integrado incluem outras mudanças quando vêm de um quadro completo. A ordem abaixo prioriza o quadro perdido e a chance de manter a imagem.

| Prioridade | Gargalo observado | Ganho estimado e paridade visual |
| --- | --- | --- |
| **A7-01 · Piso e rampa ao refazer ladrilhos no 3D com queda** | Maratona inteira com 1.000, DPR 2. Nos três intervalos mais longos da v2.7, piso/plataforma 26,8 ms e rampa 25,8 ms. O CDP Profiler também destacou `desenharRampa` e `desenharPedaco` em DPR 1. | **~17–36 ms nos controles de quadro pesado**. O recorte de rampa da M3 deu 61,0 → 43,9 ms em janela. O pacote otimizado desta A7 deu 84,8 → 49,3 ms no cenário acima. D1 é a referência de ganho e pixels iguais. Próximo alvo é reutilizar a geometria e o caminho do piso nos ladrilhos invalidados por corte, preservando ordem, bordas, amostragem e a mesma foto. O ganho incremental continua em aberto. [Plataforma](../../../desenho.js#L1381) |
| **A7-02 · Topos dos postes na pista toda em 3D** | Maratona com 1.000 DPR 1, 16,0 ms nos intervalos mais longos da v2.7 e 3,3 ms no otimizado. Tudo Caro DPR 2, 20,3 → 17,2 ms na mesma parte. | **3–13 ms** como diferença da parte nesses recortes. Recorte conservador e omissão de amostras comprovadamente invisíveis são os caminhos de paridade da integração. Renderizar tudo num canvas intermediário já mudou pixels na A2b. [Passe dos postes](../../../desenho.js#L968) |
| **A7-03 · Canhões e marcas de pouso fora da vista em 3D** | Maratona perto DPR 1, 7,2 ms nos intervalos mais longos. Tudo Caro em arrasto, 23,1 ms na parte. O CPU Profiler amostrou com frequência o `set` e o `get` do `pincelCego`, junto de `desenharCanhao`. | **~5–20 ms em pista com canhões fora do enquadramento**, conforme o perfil da parte. A integração corta esse trabalho. Preservar o teste conservador de projeção, clarão, marca de pouso e ordem de oclusão. [Proxy](../../../desenho.js#L717) · [Canhões](../../../desenho.js#L1005) |
| **A7-04 · Caminhos do simples reconstruídos a cada corte** | Maratona inteira, 1.000, DPR 2. Fase `caminhosDaPista` de 8,2 ms na v2.7 e 21,8 ms na integração nos três intervalos mais longos. Em Tudo Caro, 14,0 → 29,0 ms na vista toda e 32,2 ms na v2.7 em arrasto DPR 1 com 200. O recorte da bancada cria a próxima pista e invalida os caminhos guardados. | **8–32 ms de teto no quadro do corte** desta agenda. Preparar os mesmos caminhos na ordem original antes de aplicar o corte pode preservar os pixels. Comparar as transições da camada de 2.048 px, inclusive os 150 ms de espera, para validar. [Caminhos e camadas](../../../editor.js#L2851) |
| **A7-05 · Geração sincronizada das fases dos turbos em 3D** | Tudo Caro, inteira sem queda, 200, DPR 2. Nos quadros 7 e 29, ao mudar a fase da luz, a parte passou por 15,7 e 22,3 ms na v2.7 e por 36,7 e 22,9 ms no D1. `pintarTurboNoChao` também aparece no CDP Profiler. | **~10–20 ms de alvo plausível no pico**, ainda sem A/B do patch. A cota do zoom controla a troca de degrau. A primeira fase no cache de cada turbo concentra a pintura num quadro. Reusar as seleções e os caminhos ou adiantar a geração no mesmo contexto e na mesma escala pode preservar a imagem e o instante da troca. [Fases do turbo](../../../desenho.js#L1984) |

**A7-07 · Sprites e sombras com 1.000 bolinhas.** Cima1 inteira, 3D, DPR 1, distribuiu 3,4 ms entre sprites e 2,1 ms em sombras de contato nos três intervalos mais longos da v2.7. No zoom da Maratona em DPR 2, foram 12,0 e 3,5 ms. Aplicar os 7,2% do spike Canvas 2D a essa faixa dá **~0,4–1,1 ms** como projeção, a confirmar em janela. Reusar alfa e recortar fora da tela preservou os quadros do spike. Remover sombra ou usar a frente WebGL prototipada muda pixels. [Sombra e bolinhas](../../../desenho.js#L897)

**A7-08 · Evento da roda refaz a caixa do piso.** No controle de entrada, com 1.000 em 3D e DPR 2, a roda na v2.7 custou p50/pico de 3,0/16,7 ms na Maratona, 3,5/7,0 ms em Tudo Caro e 0,2/0,7 ms na Cima1. O arrasto ficou abaixo de 1 ms nos seis lados. O listener da roda chama `zoomDaPistaToda` e recria os arrays dos extremos do piso a cada evento. Guardar os mesmos extremos por pista e manter a leitura do viewport e da barra tem potencial de poupar **~2–3 ms num evento típico de pista grande**, com a mesma pose. Um par por pista. [Evento e enquadramento](../../../externo.js#L283)

Ganhos de atlas ficam na trilha de gesto. O controle isolado da M3 mediu 20,0 → 11,1 ms de p95 na Maratona em janela, com dois zooms alternados. A roda que percorre vários degraus precisa de cache que preserve a escala e o raster de cada entrada. O orçamento do fallback 4× deve preservar a cobertura de cada quadro.

## Onde o quadro fica pesado

Medianas dos p95 por cenário, arredondadas a 0,1 ms antes do corte. As contagens vão de v2.7 para otimizado D1 e cada linha cobre 32 cenários.

| Pista e modo | Chamada de desenho >16,7 ms | Principal >16,7 ms | rAF >20 ms |
| --- | ---: | ---: | ---: |
| Maratona 3D | 14 → 5 | 15 → 7 | 20 → 19 |
| Maratona simples | 6 → 6 | 12 → 8 | 7 → 5 |
| Cima1 3D | 2 → 2 | 5 → 4 | 26 → 26 |
| Cima1 simples | 0 → 0 | 0 → 0 | 6 → 7 |
| Tudo Caro 3D | 30 → 8 | 30 → 8 | 28 → 23 |
| Tudo Caro simples | 16 → 16 | 16 → 16 | 25 → 26 |
| **Total** | **68 → 37** | **78 → 43** | **112 → 106** |

- **Maratona em 3D com a pista toda.** Sem queda, os topos dos postes puxam a principal com 1.000 bolinhas. Na queda, entram geração de ladrilhos, piso e rampa. O raster no processo GPU também cresce.
- **Perto e em arrasto em 3D.** Canhões e marcas fora da vista puxam a v2.7 na Maratona e, com mais força, em Tudo Caro. Quando essa parte cai no otimizado, aparecem os sprites das bolinhas, a sombra de contato e, conforme o quadro, turbos e recorte.
- **Cima1 em 3D.** Com 1.000 bolinhas, passos de raster e submissão continuam aparecendo entre vsyncs com a chamada de desenho abaixo de 16,7 ms. Com queda ou zoom, surgem também atlas, ladrilhos, trechos da plataforma e efeitos de queda.
- **Simples.** Cima1 fica leve na principal nessa janela. A troca de geometria após o corte da bancada reconstrói caminhos da Maratona. Em Tudo Caro, o tamanho da geometria e o raster da forma direta continuam pesando mesmo sem cortar.

| Tomada da v2.7, 1.000 em 3D | Desenho CPU / relógio | Raster worker / raster GPU | Comandos do processo GPU | Composição / layout e paint |
| --- | ---: | ---: | ---: | ---: |
| Maratona, toda, normal, DPR 1 | 30,7 / 31,8 | 0,2 / 20,7 | 39,1 | 0,4 / 0,7 |
| Maratona, toda, queda, DPR 2 | 65,2 / 67,5 | 0,2 / 33,4 | 135,0 | 0,4 / 0,8 |
| Cima1, toda, normal, DPR 1 | 9,8 / 9,9 | 0,2 / 12,3 | 37,6 | 0,7 / 1,1 |
| Tudo Caro, arrasto, normal, DPR 1 | 33,5 / 35,0 | 0,2 / 10,1 | 31,4 | 0,8 / 0,9 |

p95 em ms de uma tomada perfilada por linha. Os **188 traces** cobrem 150 cenários da v2.7, os recortes do D1 e o controle de portal. Todos registraram zero `SoftwareRenderer::DoDrawQuad`. [Decomposição por cenário](perfis.md).

**Controle de portal.** Portal e encontro tem um par de portais. Com a pista toda, 1.000 bolinhas e DPR 2, o maior tempo de portal dentro do pintor foi 0,4 ms em 3D e 0,2 ms no simples. O controle cobre o desenho desse par. O teleporte simultâneo de muitas bolinhas fica em aberto.

O compositor é uma etapa curta nesses recortes. Os comandos no processo GPU incluem trabalho entre quadros, e seus tempos variam com as demais cargas. O placar medido dentro da função de desenho é uma fase diferente de layout e paint do Chromium.

### Controle com física ao vivo

Um par por cenário na Maratona, 1.000 bolinhas, DPR 1. O roteiro faz um passo de física por quadro. Cada célula é o p95 v2.7 → D1. As colunas usam percentis próprios.

| Vista | Física e corte (ms) | Desenho (ms) | Principal (ms) | rAF (ms) |
| --- | ---: | ---: | ---: | ---: |
| 3D, toda, sem queda | 7,9 → 9,7 | 23,3 → 11,8 | 32,4 → 22,0 | 33,4 → 33,3 |
| 3D, toda, queda | 15,0 → 19,9 | 76,5 → 40,1 | 91,5 → 57,9 | 99,9 → 83,3 |
| 3D, perto, queda | 13,8 → 13,1 | 9,0 → 2,8 | 22,4 → 16,9 | 16,8 → 16,7 |
| Simples, toda, sem queda | 7,3 → 5,0 | 2,1 → 1,5 | 9,5 → 6,4 | 16,7 → 16,7 |
| Simples, toda, queda | 69,5 → 13,9 | 28,5 → 12,1 | 94,5 → 22,0 | 133,4 → 16,8 |

A queda do 3D com vista toda continua pesada no desenho. No simples, o passo físico e o processamento dos cortes ficaram maiores que o desenho nesse controle.

## Onde o otimizado D1 perde

No desenho síncrono, o D1 ganhou em 66 cenários, empatou em 56, perdeu em 8 e teve 62 cenários com resultado misto. Na proporção de vsyncs perdidos, foram 9 ganhos, 109 empates, 3 perdas e 71 mistos. O ganho mais claro está no 3D perto e em arrasto da pista pesada. Em Tudo Caro com 1.000 em 3D, DPR 1, arrasto sem queda, o p95 de desenho foi de 21,9 para 6,1 ms.

| Piora de desenho nos dois pares | P95 v2.7 → D1 (ms) |
| --- | ---: |
| Maratona, 1.000, simples, DPR 1, zoom com queda | 15,9 → 19,3 |
| Maratona, 1.000, simples, DPR 2, perto com queda | 16,2 → 20,8 |
| Cima1, 200, 3D, DPR 2, zoom com queda | 11,1 → 13,4 |
| Tudo Caro, 200, 3D, DPR 2, toda sem queda | 23,4 → 36,8 |
| Tudo Caro, 200, simples, DPR 2, toda com queda | 43,0 → 47,3 |
| Tudo Caro, 1.000, simples, DPR 1, perto com queda | 24,2 → 27,6 |
| Tudo Caro, 1.000, simples, DPR 2, perto com queda | 39,9 → 47,5 |
| Tudo Caro, 1.000, simples, DPR 2, arrasto com queda | 44,6 → 66,2 |

**Cadência pior nos dois pares.** Tudo Caro, inteira em 3D com 200 e queda, passou de 65,0% para 80,0% de vsyncs perdidos no DPR 1, e de 65,0% para 76,7% no DPR 2. Tudo Caro, simples com 1.000, arrasto e queda, DPR 2, passou de 18,3% para 58,3%. Nos perfis dessa perda, `caminhosDaPista` ocupou 19,2 ms na v2.7 e 33,0 ms no D1 nas três janelas mais longas.

**A7-06 · A regressão antiga ao seguir a frente mudou com a D1.** A M3 localizou na cópia da sombra do piso para o canvas do ladrilho uma espera de 9,4 ms por ladrilho no p95, contra 0,1 ms com contexto padrão. A correção D1 também trocou os contextos da rampa. Na mesma Maratona seguindo a frente, o controle D1 de 180 quadros por rAF registrou 7,2 → 29,1 → 4,4 ms no desenho e 16,8 → 50,0 → 16,8 ms no intervalo rAF, v2.7 → integração anterior → D1. Fonte local `5a789e8:bancada/queda/README.md`. A prova D1 reproduziu 162 quadros da referência e mais 128 do controle. A A7 reabriu a integração anterior em dois pares com a câmera **perto, fixa**. O desenho subiu de 7,1 para 21,7 ms no DPR 1 e de 10,7 para 41,8 ms no DPR 2. Nos pares próprios da D1, a mesma pose deu 9,1 → 3,6 e 19,6 → 5,9 ms.

## O que ficou dos suspeitos da A2/A2b e do catálogo

A A2b mediu outra revisão e o catálogo da v2.5 herdou seus números. As fontes locais são `aud/desenho-v2:bancada/auditoria/desenho.md` e `aud/catalogo-2.5:bancada/auditoria/CATALOGO.md`. A coluna «A7» usa as partes e os controles em janela. Os picos de miniatura, abertura e edição pertencem a outros caminhos.

| Suspeitos anteriores | A7 |
| --- | --- |
| A2-01/02/03 · piso, paredes, pinos e clip dos turbos no simples | A v2.7 já guarda os `Path2D` por objeto de pista e usa camadas quando cabem em 2.048 px. Voltam ao perfil o raster do caminho direto em pistas grandes e a reconstrução de caminhos quando o recorte sintético troca o objeto da pista. O clip global continua ativo. |
| A2-04/05/06/07/08 · recorte, funis, sombra de contato e halo das bolinhas | A soma dos passes de bolinhas e sombra continua relevante com 1.000, especialmente perto. Remover sombra ou halo muda o quadro. O ganho do recorte e do índice de funis ainda precisa de A/B isolado no desenho. |
| A2-09/10/39 · atlas por escala e por skin | A criação do atlas continua aparecendo durante mudanças de zoom (Cima1 DPR 2 com queda, 1,9 ms na v2.7 e 3,1 ms no D1 no recorte perfilado). Os picos headless e a pirâmide arquivada deixam de representar o gesto típico em janela. A2-10 é uma questão de invalidação ao trocar skin, fora do replay de cores fixas. |
| A2-11/12/13/14/15/38/46 · ladrilhos, seleção, rampa e fallback | Continuam na cauda de queda e em trechos de zoom ou câmera que pedem ladrilhos novos. Separar seleção, construção do piso, rampa e raster. Preservar o fallback, a ordem de cópia e a resolução de cada quadro na prova visual. |
| A2-16/17/18/19/20/34/35/37 · texturas, preparo, sombras iniciais, miniaturas e skins | Cenário e preparo têm momentos diferentes. Texturas, miniaturas e decode de skins permanecem como trilha de entrada ou edição. As fotografias de queda usam caminho próprio no perfil. |
| A2-21/22/23/40/41/44/45 · recorte, proxy, canhões, pouso e postes | A2-22 e A2-45 seguem como gargalos. A2-23 e A2-41 ajudam a explicar o bloco de canhões. A2-21/40/44 são mudanças finas cujo ganho isolado segue aberto. |
| A2-24/25/26/28/42/43 · turbos, efeitos, placar, pausa e peças do simples | A2-24 sobe de prioridade na troca de fase em pistas com muitos turbos. As outras partes constam no perfil por cena. A auditoria usa janelas iniciais da corrida e da queda, então efeitos raros de fim de corrida e deduplicação de quadros pausados continuam sem validação neste recorte. |
| A2-27 · DPR | Comparar os dois DPRs identifica custo de superfície. Reduzir DPR altera os pixels. |
| A2-29/30/31/32/33/36 e equivalentes do catálogo · editor e módulos sem chamada | Fora do caminho medido. A5-07 e A3-12/14/18 seguem nas trilhas de edição e carga. |

## Como ler os tempos

- **Desenho** mede a chamada de produção `desenharQuadroDoTeste` na thread principal, inclusive o placar. Uma chamada de Canvas pode esperar por comandos anteriores. O trace separa relógio de parede e tempo de CPU da thread quando o Chromium fornece IN/OUT no relógio da thread.
- **Principal** mede a aplicação do retrato ou o passo físico controlado, a atualização da queda e o desenho. A física gravada fora dessa tomada tem sua própria coluna nas amostras brutas.
- **rAF** mede o intervalo até o próximo callback. A janela a 60 Hz pode registrar 16,7–16,8 ms em um ciclo. Contamos um vsync perdido acima de 20 ms e mostramos também o valor numérico de p95.
- **Raster e GPU** usam intervalos do CDP Tracing entre as marcas de dois quadros. `RasterTask` e `RasterizerTaskImpl::RunOnWorkerThread` representam a fila de raster do compositor. `RasterDecoderImpl::DoRasterCHROMIUM` marca a reprodução de raster no processo GPU. Submissões e composição têm tempos próprios. As filas se sobrepõem, e uma janela de rAF pode conter trabalho do quadro anterior.
- **Partes** são tempos exclusivos por fase na thread principal, nas chamadas de produção instrumentadas em memória apenas durante o perfil. A aplicação pinta em um Canvas, de modo que o trace do compositor mede a superfície como um todo. O CDP nesta configuração registra o trabalho do processo GPU e suas submissões. O tempo de execução dos comandos no hardware por parte do desenho continua aberto.

## Protocolo

05/12/2026, 02h37–03h12 de Brasília. Surge, Chromium 157.0.8103.38, RTX 4090 Laptop com ANGLE/Vulkan, janela X11 no Xvfb de 2.800 × 1.800 × 24. Viewport 1.280 × 720 CSS, DPR 1 ou 2. Chromium nas CPUs 12–13 e 16–19 com `MemoryMax=4G`, Node 26.13.1 na CPU 19. As duas versões alternam a ordem em cada cenário, com GPU compartilhada no surge. O load de 1 minuto variou de 9,04 a 30,97 na matriz. O escopo em uso na segunda rodada confirmou `MemoryMax=4294967296` bytes.

- **Revisões.** v2.7 do Felps `0741412`. Otimizado `5a789e8`, head local da `otimizado-2.7` quando a auditoria começou. Controle `40fba21`, anterior à correção D1. Todos os arquivos do jogo vieram dos objetos Git locais.
- **Matriz.** Maratona (`cima4`), Cima1 e Tudo caro. 200 ou 1.000 bolinhas, 3D ou simples, dois DPRs, quatro roteiros de câmera, com e sem queda. O roteiro aquece 12 quadros e coleta 30 em cada tomada. A semente é 123456789. A câmera perto é centrada na primeira bolinha viva antes da medição, a 0,85× sem queda. O arrasto desloca a câmera 21 × −12 px de mundo por quadro. O zoom roda seis degraus de 1,15× em passos de três quadros e começa a voltar. A vista toda usa o enquadramento do Testar.
- **Queda sintética.** A bancada espalha as bolinhas, começa a observar no passo 71 e faz cortes nos quadros 5, 13, 21 e 29, com tremores e fade do pintor 3D. O enquadramento perto fica a 0,55× no primeiro foco. No simples, a bancada recorta a geometria no corte. É uma hipótese da bancada sobre o jogo fechado. As posições e o zoom de partida diferem do normal.
- **Desenho em replay.** Cada lado produz o próprio retrato usando a física do commit. O replay reaplica posições, voos, efeitos, peças e cortes, preservando identidade de bolinhas e referências da pista. Isso dá a mesma sequência de passos aos quatro roteiros de câmera. A rodada ao vivo executa um passo físico por quadro e mede os dois trechos separadamente. A matriz é uma janela curta da corrida. A entrada da cena 3D, a chegada e os custos do editor têm seus próprios ensaios.
- **Pares.** A matriz verifica assinatura e contagem de vivas, cortes e pose de partida. Uma única amostra acima de 16,7 ms na principal ou 20 ms entre rAFs já seleciona o cenário para o perfil da v2.7. A perda de vsync e o p95 síncrono são julgados em separado. O veredito exige o mesmo sinal nos pares, com margem de 1 ms no desenho ou 10 pontos percentuais de vsyncs perdidos. «Misto» cobre os pares que oscilam ou atravessam a margem.

## Evidência

- [Matriz de 192 cenários](matriz.md) e [decomposição dos cenários perfilados](perfis.md).
- [Tempos de cada quadro da matriz](medidas.jsonl.gz), [controles e hashes](controles.jsonl.gz) e [resumos dos 188 traces](perfis.jsonl.gz).
- [Eventos CDP selecionados e amostras do Profiler](eventos-chave.cdp.json.gz).
- No controle de paridade, os **40 hashes** bateram entre replay e física ao vivo na mesma revisão. Foram cinco quadros por lado em quatro cenários da Maratona, com dois DPRs, zoom, vista toda, queda e os dois pintores. A equivalência de alterações futuras de desenho exige a própria prova de pixels.

## Reproduzir

Os comandos são executados da raiz do repositório. `PLAYWRIGHT_MODULE` aponta para o Playwright local. O roteiro registra o uso da máquina em `carga.tsv` e remove a linha no fim.

```bash
export PLAYWRIGHT_MODULE=/caminho/do/node_modules/playwright
saida=$(mktemp -d)
bancada/janela/a7/rodar.sh --saida "$saida" --repeticoes 2 --quadros 30 > "$saida/replay.jsonl"
python3 bancada/janela/a7/resumir.py selecionar "$saida/replay.jsonl" > "$saida/selecionados.txt"
bancada/janela/a7/rodar.sh --saida "$saida/trace" --perfil --lista "$saida/selecionados.txt" \
  --lados base --repeticoes 1 --quadros 30 > "$saida/perfis.jsonl"
python3 bancada/janela/a7/resumir.py matriz "$saida/replay.jsonl"
python3 bancada/janela/a7/resumir.py selecionar-alvo "$saida/replay.jsonl" > "$saida/selecionados-alvo.txt"
bancada/janela/a7/rodar.sh --saida "$saida/trace" --perfil --lista "$saida/selecionados-alvo.txt" \
  --lados alvo --repeticoes 1 --quadros 30 > "$saida/perfis-alvo.jsonl"
python3 bancada/janela/a7/resumir.py perfis "$saida/perfis.jsonl" "$saida/perfis-alvo.jsonl"
```

`--filtro` aceita os IDs `pista/n/modo/dpr/câmera/normal-ou-queda`. `--vivo` executa a física por quadro. `--alvo 40fba21` reabre a integração anterior. `--prova` compara replay e execução ao vivo via hash do canvas, com relógio fixado só nesse controle. `--portal` usa a pista suplementar Portal e encontro. `--eventos` passa pelos listeners da roda e do ponteiro e mede essa chamada separadamente.
