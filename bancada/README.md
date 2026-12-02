# Bancada de desempenho (fork do raiomarco)

Roda o motor da corrida do editor (`fisica.js`, Rapier 2D 0.14) sem tela, em Node 22, nas 4 pistas oficiais.

```
node bancada/bench.mjs <pasta-do-repo> [pistas] [bolinhas] [segundos]
node bancada/bench.mjs . cima1,cima2,cima3,cima4 200,1000 60
```

Cada linha sai em JSON: ms por passo (média, p50, p95, p99, máx), passos acima de 16,7 ms e a `assinatura()` final.

**Regra de ouro:** toda otimização tem de dar a MESMA assinatura do original (mesma pista, mesma semente 123456789, mesmo número de passos). A física é aprovada pelo Felps e não pode mudar.

Perfil de CPU: `node --cpu-prof --cpu-prof-dir=prof bancada/bench.mjs . cima4 1000 20 && node bancada/top.mjs` (rodar de dentro da pasta onde está `prof/`).

## Linha de base (02/12/2026, container de 2 vCPU, Node 22, commit c0bf620)

| pista | bolinhas | ms/passo médio | p95 | p99 | passos > 16,7 ms | assinatura |
|---|---|---|---|---|---|---|
| cima1 | 200 | 0,94 | 1,83 | 3,36 | 0 | a9dbddff |
| cima1 | 1000 | 5,25 | 7,68 | 9,63 | 0 | 882d530b |
| cima2 | 200 | 0,94 | 1,75 | 2,56 | 1 | c27f23de |
| cima2 | 1000 | 5,29 | 8,26 | 10,32 | 1 | 5d50e853 |
| cima3 | 200 | 1,37 | 2,18 | 4,10 | 1 | 383d19ec |
| cima3 | 1000 | 7,23 | 10,28 | 12,95 | 6 | 09d81ae1 |
| cima4 | 200 | 2,91 | 4,51 | 7,36 | 6 | 1638a67c |
| cima4 | 1000 | 13,88 | 18,64 | 31,74 | 307 | 4540ee44 |

60 s de corrida (3600 passos) depois da largada. Orçamento: 16,7 ms por quadro para física + desenho; o laço do editor faz até 4 passos por quadro quando atrasa, e acima disso a corrida fica em câmera lenta.

## Perfil (cima4, 1000 bolinhas, 20 s)

- 42% em JS do jogo (`fisica.js`): `distanciaAoSegmento` 14%, `dentroDoPoligono` 8%, `varrerPasRapidas` 5%, `passo` 4%
- 21% na cola JS do Rapier (wasm-bindgen): `__wrap` 15%, `__destroy_into_raw` 5% — objetos criados a cada `translation()`/`linvel()`/`rotation()` por bolinha por passo
- 7% coletor de lixo (consequência do item acima)
- só ~28% é a física em WASM de verdade

## F4 worker (02/12/2026)

Abra o editor com `?worker=1` para experimentar. O worker de módulo carrega o Rapier, cria o mundo e executa o mesmo `fisica.js`. Se o módulo falhar ao abrir, o teste usa o motor na página. Se falhar no meio, volta ao começo com a mesma semente. Recomeçar e trocar a bandeira criam outro mundo. Sair ou recomeçar encerra o worker antigo.

A página continua dona do relógio do teste. Cada `requestAnimationFrame` pede até quatro passos de 1/60 s. A pausa deixa de pedir passos a partir do quadro seguinte. A câmera lenta usa 20% do tempo, e o checkpoint espera a largada antes de pedir o primeiro passo. Só um lote viaja por vez, com mais um de até quatro passos aguardando a resposta. Se atrasar além disso, descarta tempo de parede e executa os passos em sequência. A largada fica na fila entre os passos de antes e os de depois.

Cada retrato leva os estados atual e anterior do último passo. Enquanto o worker avança, a página desenha o último retrato com interpolação e uma folga de um passo de relógio para a resposta chegar. Se o retrato atrasar além da folga, o desenho segura a posição final até receber outro. Os comandos do botão respondem na página. Os efeitos de largada, placar e tempo aparecem com a resposta do worker. Um lote já pedido pode terminar após apertar Pausar.

### O que o desenho lê

| Dados | Como chegam à cópia usada pelo desenho |
|---|---|
| Bolinhas | `Float64Array` transferível que vai e volta. Sete números por bolinha com posição, ângulo, valores do passo anterior e estado. A página atribui a skin de cor pelo índice. |
| Voo, tubo, quique e saída do cano | Registros das bolinhas com efeito ativo, com os tempos, a altura, a origem e o voo livre. Índices restauram as referências aos canhões e funis da pista local. |
| Quedas, mortes, choques, chegadas e saídas | Deltas em ordem. Cada chegada atualiza a bolinha já existente com o passo e a velocidade do fade. Saltos ficam na física e aparecem no desenho por meio de `voo`. |
| Rotores, caixas e bumpers | Ângulo anterior e atual, passo da quebra e passo da última batida, no mesmo buffer. A geometria vem da pista local. |
| Pedaços de caixa | Forma, posições atual e anterior, ângulo, presença de corpo e passos de voo, queda e sumiço. Saem do retrato depois do fade. |
| Relógio, porteira e piso | Passos, tempo, largada e porteira acompanham cada retrato. A grade de piso vai uma vez para o 3D conferir sombras e quedas. |

O 2D e o 3D recebem essa cópia com a mesma forma que já leem. O buffer para 1.000 bolinhas leva 56 kB antes das peças móveis, mais os eventos e efeitos ativos. O `ArrayBuffer` transferível roda com os cabeçalhos padrão do GitHub Pages.

### Medição no Chromium

`bancada/worker.mjs` compara o editor original de `c482f3f` com esta versão. Sirva os dois diretórios no mesmo servidor estático local, com uma cópia de `git archive c482f3f` para o original. Use as URLs com barra no fim.

```sh
CHROMIUM_GPU=vulkan PLAYWRIGHT_MODULE=/caminho/do/node_modules/playwright \
  taskset -c 4-7 node bancada/worker.mjs http://127.0.0.1:PORTA/base/ http://127.0.0.1:PORTA/worker/
```

Chromium 157 headless no surge, CPUs 4–7, viewport 1.280 × 720, DPR 1, câmera mostrando a pista toda. Uma janela de 15 s por caso depois de 3 s de aquecimento, mesma semente 123456789 e largada no passo 0. A bancada chama a entrada do botão Testar com a definição oficial inteira. A `cima4` tem 276 blocos e passa do limite de 200 do código público. O JSON da bancada informa qual GPU e tipo de rasterização o Chromium usou.

FPS é a cadência observada dos quadros desenhados no `requestAnimationFrame`. O tempo na principal soma o custo síncrono do quadro e o tratamento dos retratos desde o quadro anterior. A coluna **> 16,7 ms** conta quadros acima desse orçamento na principal. A coluna **Intervalos ≥ 25 ms** conta os atrasos entre chamadas do rAF. **Tempo real** é passos avançados divididos por 60 vezes os segundos medidos. Rasterização e composição assíncronas afetam o FPS.

#### Canvas acelerado pela RTX 4090 Laptop (Vulkan)

Os valores vão do original para o worker.

| Pista | Bolinhas | Visual | FPS | Principal, ms p50 / p95 / p99 | > 16,7 ms (quadros/total) | Intervalos ≥ 25 ms | Tempo real |
|---|---:|---|---:|---|---|---|---:|
| cima1 | 200 | Simples | 60,0 → 60,0 | 1,4 / 2,3 / 3,2 → 0,5 / 0,8 / 1,7 | 0/899 → 0/899 | 0 → 0 | 100,0% → 100,0% |
| cima1 | 200 | 3D | 60,0 → 60,0 | 2,0 / 2,5 / 3,0 → 1,1 / 1,4 / 1,5 | 0/899 → 0/899 | 0 → 0 | 100,0% → 100,0% |
| cima1 | 1.000 | Simples | 60,0 → 60,0 | 5,4 / 7,7 / 10,5 → 0,8 / 1,1 / 1,5 | 0/899 → 0/899 | 0 → 0 | 100,0% → 100,0% |
| cima1 | 1.000 | 3D | 45,8 → 59,7 | 8,9 / 21,3 / 35,4 → 3,4 / 5,4 / 6,3 | 113/687 → 0/896 | 193 → 4 | 100,0% → 100,0% |
| cima4 | 200 | Simples | 18,7 → 20,8 | 18,6 / 23,9 / 25,5 → 14,0 / 15,8 / 16,6 | 240/280 → 3/313 | 280 → 313 | 97,0% → 98,7% |
| cima4 | 200 | 3D | 56,1 → 59,8 | 8,0 / 10,6 / 15,0 → 6,0 / 7,5 / 9,2 | 5/842 → 0/897 | 58 → 3 | 100,0% → 100,0% |
| cima4 | 1.000 | Simples | 11,4 → 15,7 | 51,5 / 64,9 / 73,9 → 16,3 / 22,7 / 27,8 | 171/171 → 96/236 | 171 → 236 | 75,5% → 85,7% |
| cima4 | 1.000 | 3D | 21,7 → 40,0 | 42,9 / 63,0 / 73,7 → 22,4 / 27,5 / 28,6 | 326/326 → 477/600 | 324 → 299 | 97,7% → 94,8% |

Na `cima4`, o 3D reaproveita ladrilhos da pista e o simples refaz os caminhos do Canvas a cada quadro. Isso pesa quando a câmera mostra a maratona toda. Com 1.000 bolinhas, a corrida com worker avançou mais devagar que o relógio nos dois visuais.

#### Rasterização por software (SwiftShader)

Mesmo teste headless sem a variável `CHROMIUM_GPU`. Os valores vão do original para o worker.

| Pista | Bolinhas | Visual | FPS | Principal, ms p50 / p95 / p99 | > 16,7 ms (quadros/total) | Intervalos ≥ 25 ms | Tempo real |
|---|---:|---|---:|---|---|---|---:|
| cima1 | 200 | Simples | 60,0 → 60,0 | 2,0 / 3,2 / 3,8 → 0,7 / 1,3 / 2,4 | 0/899 → 0/899 | 0 → 0 | 100,0% → 100,0% |
| cima1 | 200 | 3D | 60,0 → 60,0 | 3,2 / 5,0 / 6,1 → 1,6 / 3,5 / 4,6 | 0/900 → 0/900 | 0 → 0 | 100,0% → 100,0% |
| cima1 | 1.000 | Simples | 54,3 → 60,0 | 7,4 / 20,8 / 36,9 → 1,0 / 1,3 / 2,5 | 64/815 → 0/899 | 65 → 0 | 99,7% → 100,0% |
| cima1 | 1.000 | 3D | 39,6 → 52,8 | 12,8 / 22,4 / 32,3 → 5,1 / 6,1 / 7,6 | 160/594 → 0/793 | 295 → 108 | 100,0% → 99,8% |
| cima4 | 200 | Simples | 12,8 → 14,8 | 28,9 / 34,6 / 40,2 → 19,1 / 21,3 / 22,1 | 193/193 → 223/223 | 193 → 223 | 83,2% → 90,3% |
| cima4 | 200 | 3D | 42,8 → 48,6 | 11,0 / 14,6 / 24,0 → 8,2 / 11,3 / 12,3 | 15/643 → 0/730 | 253 → 171 | 100,0% → 99,9% |
| cima4 | 1.000 | Simples | 8,1 → 13,2 | 72,4 / 96,0 / 113,5 → 19,2 / 23,1 / 24,9 | 122/122 → 177/198 | 122 → 198 | 53,9% → 68,3% |
| cima4 | 1.000 | 3D | 14,7 → 35,6 | 63,9 / 90,3 / 107,2 → 24,7 / 33,3 / 35,4 | 221/221 → 503/533 | 221 → 342 | 87,5% → 86,2% |

Com rasterização por software, a `cima4` com 1.000 bolinhas ficou abaixo de 100% do tempo real nos dois visuais. No 3D, o worker aumentou a frequência dos quadros, com 86,2% de tempo real frente a 87,5% no original.

### Determinismo

No Chromium, mesma pista montada, semente 123456789, largada no passo zero, 600 passos. O motor original rodou na principal e o mesmo protocolo do editor exercitou o worker. Posições atuais e anteriores e os ângulos bateram exatamente a cada lote de quatro passos. A `assinatura(sim)` final da física foi igual pelos dois caminhos.

| Pista | Bolinhas | Original | Worker |
|---|---:|---|---|
| cima1 | 200 | `506235b6` | `506235b6` |
| cima1 | 1.000 | `e7a0932e` | `e7a0932e` |
| cima4 | 200 | `2c7cd350` | `2c7cd350` |
| cima4 | 1.000 | `dda8fb80` | `dda8fb80` |

O conferidor completo também deu `OK: tudo idêntico ao original` nos oito casos de `referencia-c0bf620.json`. Os arquivos `fisica.js`, `desenho.js` e o módulo do Rapier são idênticos aos da base.

No Chromium, também foram exercitados os botões do editor, a troca de checkpoint de 30 bolinhas para a largada com 200, o modo 3D, a pausa, a câmera lenta, o recomeço, a saída do teste e a recuperação quando o navegador não tem `Worker` ou não consegue carregar o módulo. Um teste de retratos conferiu canhão, tubo, saída do cano, caixas, pedaços, bumpers, quedas e roletas.
