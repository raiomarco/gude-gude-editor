# Bancada de desempenho (fork do raiomarco)

Roda o motor da corrida do editor (`fisica.js`, Rapier 2D 0.14) sem tela, em Node. A bancada aceita as quatro pistas oficiais e as pistas de teste.

```
node bancada/bench.mjs <pasta-do-repo> [pistas] [bolinhas] [segundos]
node bancada/bench.mjs . cima1,cima2,cima3,cima4 200,1000 60
```

Cada linha sai em JSON: ms por passo (média, p50, p95, p99, máx), passos acima de 16,7 ms e a `assinatura()` final.

**Regra de ouro:** toda otimização tem de dar a MESMA assinatura do original (mesma pista, mesma semente 123456789, mesmo número de passos). A física é aprovada pelo Felps e não pode mudar.

Perfil de CPU: `node --cpu-prof --cpu-prof-dir=prof bancada/bench.mjs . cima4 1000 20 && node bancada/top.mjs` (rodar de dentro da pasta onde está `prof/`).

## Linha de base oficial (surge, 02/12/2026)

Intel Core i9-13980HX, Node v26.13.1 e motor do commit `c0bf620`. Foram cinco processos, cada um com as quatro pistas × 200/1000 bolinhas, 60 s de corrida (3.600 passos) e semente 123456789.

```sh
for repeticao in {1..5}; do
  taskset -c 14 node bancada/bench.mjs . cima1,cima2,cima3,cima4 200,1000 60
done
```

A CPU 14 rodou o benchmark. A CPU irmã 15 ficou sem carga reservada para a bancada. Pelos deltas de `/proc/stat`, ficou ociosa em 97,46%, 98,65%, 95,54%, 89,03% e 94,53% do tempo, na ordem das repetições. As faixas incluem essa variação do host.

Mediana [mín–máx] das cinco repetições. As 40 assinaturas bateram com a referência original. [Medições brutas](baseline-surge-2026-12-02.jsonl).

| Pista | Bolinhas | Média (ms) | p95 (ms) | p99 (ms) | Máx. (ms) | Passos > 16,7 ms | Assinatura |
|---|---:|---:|---:|---:|---:|---:|---|
| cima1 | 200 | 0,842 [0,576–1,205] | 1,207 [0,882–1,885] | 5,008 [2,917–7,100] | 37,700 [17,420–102,680] | 6 [1–9] | `a9dbddff` |
| cima1 | 1000 | 4,041 [3,081–6,922] | 5,653 [4,417–9,753] | 8,102 [6,113–15,347] | 37,530 [32,520–62,690] | 14 [6–32] | `882d530b` |
| cima2 | 200 | 0,903 [0,507–1,206] | 1,345 [0,769–2,245] | 1,994 [0,916–3,568] | 20,400 [18,460–26,560] | 2 [1–4] | `c27f23de` |
| cima2 | 1000 | 5,201 [3,558–7,533] | 7,505 [5,166–12,127] | 9,968 [6,137–24,492] | 13,420 [10,090–166,890] | 0 [0–87] | `5d50e853` |
| cima3 | 200 | 1,360 [0,901–1,822] | 1,718 [1,247–2,647] | 6,270 [3,088–9,569] | 28,810 [19,960–47,180] | 10 [4–10] | `383d19ec` |
| cima3 | 1000 | 6,813 [4,029–9,529] | 8,652 [5,308–13,207] | 10,306 [6,196–27,329] | 62,500 [43,940–140,690] | 2 [2–90] | `09d81ae1` |
| cima4 | 200 | 3,265 [2,176–3,985] | 4,456 [2,957–5,216] | 13,334 [7,802–15,297] | 52,830 [41,410–116,050] | 27 [13–33] | `1638a67c` |
| cima4 | 1000 | 14,813 [9,619–18,204] | 18,930 [12,664–25,703] | 25,145 [14,089–32,854] | 93,550 [67,260–122,210] | 519 [9–2285] | `4540ee44` |

## Comparação A/B

```sh
node bancada/ab.mjs /caminho/original /caminho/experimento 13 cima1,cima2,cima3,cima4 200,1000 60 5
```

Para cada combinação, inicia um processo novo para A e um para B, intercalados no mesmo núcleo via `taskset`. Os dois usam o mesmo Node, a mesma bancada e a mesma semente. A comparação falha na primeira assinatura divergente, inclusive entre repetições de A ou de B.

A tabela mostra mediana e faixa mín–máx por métrica. Para cada duração em ms, o ganho em cada par é `100 × (A − B) / A`. A faixa dos ganhos é o menor e o maior ganho medidos entre os pares. Um ganho positivo significa que B levou menos tempo.

## Conferência de determinismo

```sh
node bancada/conferir.mjs comparar . bancada/referencia-c0bf620.json
node bancada/conferir.mjs comparar . bancada/referencia-c0bf620-extra.json
```

A referência original tem os oito casos oficiais de 60 s. A referência extra foi gerada com os arquivos do commit `c0bf620` e registra a assinatura final, contadores e resumos do estado em intervalos de `K` passos. As três pistas JSON em `bancada/pistas-teste/` passam em `montarPista`. O segundo ramo de `canhoes-cruzados` termina em borda aberta, o que gera um aviso de saída solta.

Cada argumento de `gravar-extra` segue a forma `pista/bolinhas/segundos[/K][@final]`. Use um checkout do código original para gerar a referência.

```sh
node bancada/conferir.mjs gravar-extra /caminho/original bancada/referencia-c0bf620-extra.json \
  bumper-e-caixa/100/35/6 funil-com-pinos/200/90/6 canhoes-cruzados/200/60/6 \
  cima3/200/180 cima4/200/180 cima4/30/15@final
```

`@final` usa a função de checkpoint do editor para posicionar a fila 100 px antes da entrada do bloco final.

### Cobertura de `passo`

| Caminho em `fisica.js` | Pista e evidência |
|---|---|
| Ativação periódica das peças próximas, descida inicial, empurrão da rampa, atrito lateral e força mínima | `bumper-e-caixa`. O desvio de quem fica lenta por mais de 30 passos também executou |
| Atualização de posição e rotação, detecção de parada e descarte de bolinhas inativas no laço | `bumper-e-caixa` |
| Turbo e rotação das pás cinemáticas | `cima3` e `cima4` na suíte oficial |
| Varredura das pás rápidas | `cima3` e `cima4` |
| Salto por cima da parede, fim de voo e queda fora do piso | `bumper-e-caixa` gerou 47 `saltos` e 47 `quedas` |
| Detecção e rebote no bumper, incluindo a espera entre dois toques | `bumper-e-caixa` teve 1 bumper tocado |
| Detecção e quebra de caixa, voo, pouso, queda e expiração dos pedaços | Em `bumper-e-caixa`, 1 caixa quebrou em 12 pedaços, dos quais 3 caíram fora do piso e 9 pousaram e expiraram |
| Bacia do funil 3D, perda de giro nos pinos e travessia do cano | `funil-com-pinos` registrou 44 `toquesNoPino` |
| Boca retangular, parada à espera de vaga e retomada | Em `funil-com-pinos`, 107 bolinhas esperaram por vaga e 188 saíram do cano. Nos casos oficiais de 60 s, a `cima4` também executou a espera e a saída |
| Disparo com mira em área, choque entre canhões e pouso após voo livre | `canhoes-cruzados` disparou dos 2 canhões e registrou 68 `choques`. Houve retorno do voo livre |
| Cruzar a linha de chegada | Em `cima3`, 163 bolinhas chegaram em 180 s. Em `cima4`, as 30 do checkpoint chegaram em 15 s |

A referência extra inclui a largada de `cima4` com 200 bolinhas e 180 s. Uma sondagem de 2.400 s com essa mesma largada também terminou com zero chegadas e seis bolinhas vivas. O checkpoint exercita a chegada da Maratona.

As pistas salvas geram funis com boca retangular e canhões com mira em área. Os ajustes padrão desabilitam a marcação de contatos e a curva antiga de força no funil, o puxão da roleta para a saída, a rejeição de pouso ruim e os pedaços móveis após pousar. A cobertura de blocos do V8 também apontou caminhos sem ocorrência nos casos medidos, entre eles a remoção pelo limite externo, o passo de uma bolinha sem zona e o rebote do bumper fora de uma zona.

Para testar a detecção de regressão, a condição `FUNIL_3D.pinoTiraGiro > 0` foi trocada por `> 1` em uma cópia descartável do original. O conferidor retornou `DIFERENTE` no resumo do passo 300, com assinatura `d11241a5` em vez de `e7ab7258` e código de saída 1. O A/B também rejeitou a assinatura divergente com código 1.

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

## Rodada 2 — v2.0

A referência é o jogo de Felps no commit `6e572f1`. As quatro pistas oficiais conservaram as definições da 1.95. A v2.0 mudou a geometria montada delas. A largada tem folga maior e cantos arredondados, as transições de largura foram suavizadas e o salto de parede passou a usar limites de 12 m/s para paredes comuns e 20 m/s para roletas. Entre 6,5 e 12 m/s, o salto na parede comum tem chance de 0,1%. A criação do mundo registra os blocos donos das zonas e peças. A queda de um bloco atualiza as grades e desliga as peças dele. Portais preservam o lado da entrada e giram a velocidade na direção da saída, onde a bolinha começa um voo solto. `assinatura()` manteve o algoritmo.

No desenho, entraram os portais, o destaque e o rastro de choque no ar, as animações do Apocalipse e o tema Natal. No editor, entraram Começo Reto, transições de largura, encontros que recortam paredes, pareamento e arrasto de portais, campo fixo de 32.000 × 32.000 px e códigos nos formatos 5 e 6.

A referência principal verifica as quatro oficiais por 60 s com 200 e 1.000 bolinhas. A extra verifica portal, encontro, Apocalipse, canhões, funil com pinos, bumper, caixa e checkpoint. A de estresse usa os cinco traçados ajustados ao campo de 32.000 px. `conferir.mjs` ainda lê as referências da 1.95. Use `--v2` ao gravar as novas.

```bash
taskset -c 2 node bancada/conferir.mjs gravar ORIGINAL bancada/referencia-6e572f1.json --v2
taskset -c 2 node bancada/conferir.mjs gravar-extra ORIGINAL bancada/referencia-6e572f1-extra.json --v2 \
  portal-e-encontro/200/25/6 apocalipse/200/8/6 bumper-e-caixa/100/35/6 \
  funil-com-pinos/200/90/6 canhoes-cruzados/200/60/6 cima3/200/180 cima4/200/180 cima4/30/15@final
taskset -c 2 node bancada/conferir.mjs gravar-extra ORIGINAL bancada/referencia-6e572f1-estresse.json --v2 estresse
```

A linha de base rápida está em [baseline-6e572f1-rapida.jsonl](baseline-6e572f1-rapida.jsonl). São três execuções de 20 s, com 200 e 1.000 bolinhas nas quatro oficiais, Node 26.13.1 na CPU 2 do surge.

### Commits de jogo

| Commit | Arquivos | Ajuste na v2.0 e dependências |
| --- | --- | --- |
| `39ac3be` F13 | `externo.js` | Mantém o painel de diagnóstico da v2.0 e acrescenta detecção de canvas, retorno automático ao simples e cancelamento da abertura substituída. Parte da v2.0. |
| `7f56d2e` F1 | `fisica.js`, `rapier2d-compat-0.14.0.es.js` | Reutiliza o vetor de leitura e usa a velocidade já lida ao atravessar o portal. Parte da v2.0. |
| `97e0c26` F3, F12, F17 | `fisica.js`, `blocos.js` | Grade fina por linha em blocos 8 × 8, varredura das pás e preparação reaproveitada. A grade da largada usa a nova folga. O Apocalipse só copia as grades na primeira queda e recalcula as células afetadas. As pás usam as leituras da F1. |
| `91af707` F15 | `fisica.js`, `desenho.js` | Reutiliza os buffers de choque e expira clarões sem perder o contador e a ordem dos eventos. O desenho mantém os rastros e pulsos da v2.0. Usa a F1 para ler velocidades. |
| `2d6b69c` F16 | `blocos.js`, `codigo.js`, `editor.js`, `externo.js` | Indexa juntas, cruzamentos e candidatos para a ordem dos códigos, incluindo formatos 5 e 6. Reutiliza a montagem sem cachear avisos do editor. Mantém o campo, os encontros, as conexões dos portais e o teste da Maratona oficial. Preserva a montagem F17 e o diagnóstico F13. |
| `54814bd` F2, F19 | `desenho.js`, `editor.js`, `externo.js` | Reusa caminhos do simples, fundo com a câmera parada, texturas, atlas e miniaturas. A miniatura continua mostrando a pista inteira e o cache usa os temas da v2.0. Integra as chamadas sobre F13 e F16. |
| `c552db2` F2, F19 | `desenho.js` | Recorta os topos após o deslocamento do tremor. O recorte subpixel usa as condições de amostragem do Chromium. A alteração é isolada das outras otimizações de desenho. |
| `691ade7` F2 | `desenho.js` | Evita executar desenho não visível pelo pincel cego. Preserva o estado do pincel nas roletas e a transformação e a ordem de desenho das bolinhas dos canhões. A alteração é isolada do recorte dos topos. |
| `74ab235` F4 | `externo.js`, `teste-no-worker.js`, `teste-worker.js` | Porta a preparação e os retratos do Testar. O retrato mantém as referências dos portais e a velocidade dos voos após choque para o desenho 3D. Usa o cancelamento da F13, a montagem da F16 e os clarões da F15. |

Todos os commits de jogo passaram, sobre o anterior, na conferência curta com duas oficiais, Apocalipse, portal e canhões. [Saída por commit](provas-6e572f1/fisica-commits.txt).

### Diagnóstico do Testar na v2.0

| Item da F13 | Resultado nesta rodada |
| --- | --- |
| Rapier indisponível, CSP sem Wasm e falha de criação | A v2.0 explica a etapa e oferece Recomeçar e Voltar ao editor. Conservado. |
| Sem API WebAssembly | A v2.0 mostra o erro depois de pedir o Rapier. Reaplicado o aviso antes da requisição. |
| Canvas principal indisponível ou perdido | A v2.0 permitiu montar a simulação com canvas nulo e não detectou a perda induzida. Reaplicada a checagem com o aviso e botão de retorno da v2.0. |
| Falha ao criar ou desenhar o 3D | A v2.0 mostra o erro e permite mudar o modo. Reaplicada a troca automática para 2D no mesmo teste. |
| Canvas sem `ctx.filter` | A v2.0 desenhou em 3D nas duas versões do teste. O ajuste de filtro ficou de fora. |
| Voltar, recomeçar durante a carga e repetir a inicialização | Voltar e repetir já funcionavam na v2.0. Duas tentativas concorrentes criavam duas simulações. Reaplicado o cancelamento da tentativa substituída e do quadro pendente. |
| Worker indisponível | O Testar da v2.0 já roda na thread principal. Na F4, a indisponibilidade do Worker usa esse caminho automaticamente. |

Foram 14 cenários no Chromium de cada lado. A bancada registrou a falha e a recuperação após abrir o Testar, além da contagem de requisições e simulações. [Resultado do diagnóstico](provas-6e572f1/diagnostico.jsonl).

### Editor

O código é idêntico byte a byte nos casos aceitos. A montagem canônica compara todas as propriedades, com exceção da duração medida em `msDosEncontros`. A bancada também verifica as recusas do editor, a leitura de códigos e os formatos antigo e curto. [Comparação de dados](provas-6e572f1/editor-dados.jsonl).

Os três pares de PNGs do arrasto têm hashes SHA-256 iguais. A sequência cobre arrasto da biblioteca, encaixe com encontro de pistas e soltura. [Início](provas-6e572f1/arrasto-inicio.png) · [Encaixe](provas-6e572f1/arrasto-encaixe.png) · [Soltura](provas-6e572f1/arrasto-solto.png).

### Equivalência visual e física

As quatro oficiais produziram 384 pares de quadros iguais, com 200 e 1.000 bolinhas, duas câmeras, modos simples e 3D, DPR 1 e 2. A prova usou Chromium 157.0.8103.38 com Canvas 2D acelerado e Vulkan na RTX 4090 do surge. As duas versões receberam os mesmos tempos para os ladrilhos nos quadros frios e aquecidos. [Quadros comparados](provas-6e572f1/pixels-oficiais.jsonl).

O cenário de portal anotou 199 travessias e 193 chegadas. O de Apocalipse derrubou nove blocos e desativou 355 peças. Em uma prova de isolamento, a retirada do bloco 2 apagou o chão em `(800, 0)` apenas daquela simulação. As outras duas corridas da mesma pista conservaram chão, colisores e a assinatura `01bccf02` após 120 passos. [Oficiais](provas-6e572f1/fisica-oficiais.txt) · [Cenários extras](provas-6e572f1/fisica-extra.txt).

```bash
taskset -c 2 node bancada/conferir.mjs comparar . bancada/referencia-6e572f1.json
taskset -c 2 node bancada/conferir.mjs comparar . bancada/referencia-6e572f1-extra.json
taskset -c 2 node bancada/conferir.mjs comparar . bancada/referencia-6e572f1-estresse.json
taskset -c 2 node bancada/editor-f16.mjs igualdade ORIGINAL .
taskset -c 2 node bancada/desenho.mjs --acao pixels --base 6e572f1 --raster gpu --dpr 1,2
```

Nos testes de navegador, `CHROMIUM` aponta para um executável que inicia o Chromium nas CPUs 4–11. As bancadas foram servidas em loopback.

### Página de comparação

A branch `pages-2.0` parte de `pages`. Em `original/`, somente `externo.js` difere de `6e572f1`, com o gancho da demo registrado em `bancada/gancho-original-v2.0.diff` naquela branch. O lado otimizado usa o mesmo gancho e coleta a assinatura no Worker quando ele está ativo.

A bancada da página passou em quatro ensaios de 8 s com um quadro de cada vez, nos dois visuais e nos dois motores. Também passou ao vivo com os dois motores. Os dois quadros saíram da mesma largada e coincidiram no passo 60. [Verificação da página](provas-6e572f1/pagina.jsonl).

A conferência fechou com 26 de 26 casos iguais nas três referências. [Estresse](provas-6e572f1/fisica-estresse.txt).

Também passaram 72 pares de quadros com portais em movimento, Apocalipse em curso e câmera posicionada no canhão, nos modos simples e 3D, em DPR 1 e 2. [Portal](provas-6e572f1/pixels-portal-e-encontro.jsonl) · [Apocalipse](provas-6e572f1/pixels-apocalipse.jsonl) · [Canhões](provas-6e572f1/pixels-canhoes-cruzados.jsonl).

O Worker, a thread principal otimizada e a v2.0 original deram a mesma assinatura em seis casos, inclusive na recriação da Maratona reaproveitando a preparação. A transmissão preservou 2.351 retratos com portal e 19.096 com velocidade de choque. A lista de clarões encolheu à medida que os 419 choques expiravam. [Verificação do Worker](provas-6e572f1/worker.jsonl).


### A/B rápido no surge em 03/12/2026

O Node 26.13.1 rodou na CPU 2. Cada linha da física tem cinco pares de processos novos, A seguido de B, 20 s de corrida e a mesma semente. As assinaturas coincidiram nos cinco pares de cada caso. A tabela mostra a mediana do custo médio por passo. A última coluna é a mediana da redução calculada par a par.

| Pista | Bolinhas | Original (ms/passo) | Otimizado (ms/passo) | Redução por par |
| --- | ---: | ---: | ---: | ---: |
| cima1 | 200 | 1,154 | 0,966 | 18,5% |
| cima1 | 1000 | 5,242 | 4,038 | 24,1% |
| cima2 | 200 | 1,155 | 0,947 | 17,5% |
| cima2 | 1000 | 7,314 | 6,321 | 15,5% |
| cima3 | 200 | 1,513 | 1,115 | 23,8% |
| cima3 | 1000 | 6,963 | 5,016 | 28,0% |
| cima4 | 200 | 2,599 | 1,332 | 48,7% |
| cima4 | 1000 | 12,583 | 5,862 | 55,7% |

Criação fria com 1.000 bolinhas e cinco pares. Cada processo mede da montagem da pista até a simulação pronta, antes do primeiro passo.

| Pista | Original (ms) | Otimizado (ms) | Redução por par |
| --- | ---: | ---: | ---: |
| cima4 | 5.931,8 | 523,5 | 90,7% |
| longa | 3.730,6 | 601,7 | 83,9% |

[Faixas e assinaturas do A/B](provas-6e572f1/ab-fisica.txt) · [Amostras de criação](provas-6e572f1/ab-criacao.jsonl).

## I4 — queda no otimizado

A integração em `509e9da` traz o recorte da sombra, a atualização dos ladrilhos e o reaproveitamento da rampa. O conflito da rampa com os ladrilhos foi resolvido com o patch combinado de `432bf95`. Na física, a integração da F3, F12 e F17 já consultava as formas sob demanda. A adaptação de `cb94c2d` deduplica apenas as células recalculadas, usando o formato compactado da grade fina. A F21 isola as alterações na grade esparsa de paredes por corrida.

### Maratona com 1.000 bolinhas

Em 03/12/2026, duas rodadas por versão e câmera em 3D, a 1.280 × 720 e DPR 1. No surge, Node 26.13.1 na CPU 2 e Chromium 157.0.8103.38 nas CPUs 4–11, com ANGLE/Vulkan na RTX 4090 Laptop e limite de 4 GiB por escopo. O roteiro de cadência da M2, arquivado em `bancada-2.0-queda` (`6e22c80`), executa até quatro passos por quadro com orçamento de 25 ms para a física. O agendador da bancada modela a queda em 3.600 passos a partir do primeiro ganhador. A ordem dos cortes é uma hipótese sobre o jogo fechado.

O lado dos três PRs usa o desenho de `432bf95` e a física de `6e572f1`, com a mesma afinidade da I4. A tabela mostra a mediana das duas rodadas. FPS e p95 do trabalho por quadro usam o primeiro minuto real.

| Câmera | Versão | FPS | p95 (ms) | Tempo até o corte final (s) |
| --- | --- | ---: | ---: | ---: |
| Pista toda | v2.0 | 7,2 | 362,5 | 151,3 |
| Pista toda | v2.0 + três PRs | 17,8 | 107,2 | 71,4 |
| Pista toda | Otimizado I4 | 18,2 | 121,9 | 74,6 |
| Segue a frente | v2.0 | 10,5 | 295,4 | 117,9 |
| Segue a frente | v2.0 + três PRs | 18,4 | 131,5 | 75,1 |
| Segue a frente | Otimizado I4 | 21,3 | 122,5 | 72,6 |

A segunda tomada da I4 na pista toda fez 14,2 FPS e p95 de 147,2 ms, com load1 de 5,61 observado durante a execução. Na rechecagem da mesma vista, os três PRs fizeram 19,7 FPS e p95 de 95,5 ms. A I4 fez 22,9 FPS e p95 de 91,2 ms. Nessa rechecagem, o load1 no início e no fim das amostras ficou entre 2,10 e 3,31.

As 14 corridas completaram os 275 cortes na mesma ordem, com os mesmos eventos e a assinatura final `bb6efabf`.

Para reproduzir, extraia os roteiros `cadencia-sombra*.mjs` do campo `fonte` em `bancada/m2-surge-2026-12-03.jsonl.gz` (branch `bancada-2.0-queda`). Use o modo `tempo-real` com `--lados base,otimizado,candidata --pistas cima4 --bolinhas 1000 --vistas toda,segue --dpr 1 --repeticoes 2 --quadros 3600` e aponte o lado `otimizado` para `509e9da`.

### Provas de equivalência

- Física idêntica à v2.0 nos 42 casos das quatro referências da `bancada-2.0-queda`, incluindo os 16 com queda e as provas de isolamento da grade.
- F21 com 162 quadros RGBA idênticos e 84 de 84 no Worker. A prova cobre a ordem da queda na fila e o reinício do motor. O Worker da cópia da Pages também passou nos 84 quadros.
- F22 com 388 quadros RGBA idênticos. A matriz F24, que inclui os casos da F23, conferiu 626 quadros e a ordem das cópias dos ladrilhos em DPR 1 e 2, com zoom variável e controle sem queda. Cada versão carregou seus próprios módulos de física e desenho com as mesmas entradas.
- F2 com 456 quadros idênticos. F16 com dados, três PNGs de arrasto e fluxos de montagem, código e Testar equivalentes.
- `bancada/pages.mjs` validou quatro ensaios de medição e duas largadas ao vivo, nos modos principal e Worker.
