# Bancada de desempenho (fork do raiomarco)

Roda o motor da corrida do editor (`fisica.js`, Rapier 2D 0.14) sem tela, em Node. A bancada aceita as quatro pistas oficiais e as pistas de teste.

```
node bancada/bench.mjs <pasta-do-repo> [pistas] [bolinhas] [segundos]
node bancada/bench.mjs . cima1,cima2,cima3,cima4 200,1000 60
```

Cada linha sai em JSON: ms por passo (média, p50, p95, p99, máx), passos acima de 16,7 ms e a `assinatura()` final.

**Regra de ouro:** toda otimização tem de dar a MESMA assinatura do original (mesma pista, mesma semente 123456789, mesmo número de passos). A física é aprovada pelo Felps e não pode mudar.

Perfil de CPU: `node --cpu-prof --cpu-prof-dir=prof bancada/bench.mjs . cima4 1000 20 && node bancada/top.mjs` (rodar de dentro da pasta onde está `prof/`).

## Como medir desenho

Meça desenho com o Chromium em janela X11 sob `xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp'`. Use `GUDE_JANELA=1` nos roteiros de desenho, queda e Worker. A opção abre o Chromium sem `--headless` e com `--ozone-platform=x11`. Para ativar a GPU, use `--enable-gpu --use-gl=angle --use-angle=vulkan --enable-features=Vulkan,VulkanFromANGLE --disable-vulkan-surface`.

No surge, use `bancada/janela/chromium.sh` como executável do Chromium. O wrapper roda o navegador nas CPUs 4–11 em um scope systemd de 4 GiB. Rode o Node na CPU 2 e registre a carga em `~/liderancas/carga.tsv` sob o lock `~/liderancas/carga.tsv.lock`.

Antes da coleta, confirme no CDP a RTX 4090 via ANGLE/Vulkan e os recursos `2d_canvas`, `rasterization` e `gpu_compositing` habilitados. No trace da cena, procure `RasterDecoderImpl::DoRasterCHROMIUM` e `SkiaRenderer::SwapBuffers`. A contagem de `SoftwareRenderer::DoDrawQuad` precisa ser zero. `SystemInfo.getInfo` pode indicar `gpu_compositing: enabled` também no headless, mesmo quando a saída compõe em software.

Use headless só para provas de pixel. Os ensaios históricos de desenho abaixo usaram headless. A [rechecagem M3](janela/README.md) registra o controle histórico em headless e os resultados em janela.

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

O modo `gravar-queda` e a prova de pixels com tremor e fade estão descritos na [bancada de queda](queda/README.md).

## Medição oficial — v2.0, 03/12/2026, surge CPU 14

Base `6e572f1`, confirmada com `git fetch upstream` antes da bateria, e
`otimizado-2.0` em `e7cde66`. Surge, Intel Core i9-13980HX e Node 26.13.1.
Os blocos e as amostras correram em série. [Amostras e carga](m2-surge-2026-12-03.jsonl.gz).

### Física nas quatro pistas

Sete pares intercalados por pista e lotação, com 3.600 passos de 1/60 s por
processo e semente 123456789. A afinidade do Node foi a CPU 14. A bateria
deixou a CPU irmã 15 livre. A tabela mostra mediana [mín–máx], v2.0 → otimizado.
Load de 1/5/15 min nos inícios das amostras 1,60–3,55 / 2,23–3,82 / 2,58–3,38.

A primeira rodada de cima1 pegou carga externa, com load1 até 7,54.
Os sete pares de cada lotação foram refeitos e as tabelas usam a repetição.
As amostras originais permanecem no arquivo de dados.

| Pista | Bolinhas | Média (ms) | p50 (ms) | p95 (ms) | p99 (ms) | Máx. (ms) | Passos > 16,7 ms | Assinatura |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| cima1 | 200 | 0,569 [0,557–0,580] → 0,437 [0,428–0,453] | 0,549 [0,546–0,556] → 0,388 [0,384–0,390] | 0,823 [0,786–0,874] → 0,640 [0,614–0,719] | 2,699 [2,587–3,977] → 2,551 [2,296–2,847] | 19,200 [14,860–45,620] → 35,000 [16,890–45,620] | 1 [0–1] → 2 [1–3] | `84f7e366` |
| cima1 | 1.000 | 3,031 [2,977–3,178] → 2,259 [2,224–2,281] | 2,817 [2,780–2,949] → 2,029 [2,018–2,051] | 4,349 [4,279–4,555] → 3,462 [3,408–3,527] | 9,763 [8,931–10,367] → 8,085 [7,440–9,202] | 46,740 [43,560–58,360] → 64,060 [43,920–68,030] | 17 [14–21] → 11 [9–12] | `11e16fac` |
| cima2 | 200 | 0,597 [0,592–0,640] → 0,465 [0,459–0,486] | 0,558 [0,549–0,573] → 0,398 [0,391–0,406] | 0,930 [0,871–1,211] → 0,690 [0,666–0,757] | 3,429 [2,811–4,441] → 3,569 [3,243–3,972] | 37,700 [20,730–52,130] → 20,800 [16,470–25,520] | 1 [1–2] → 2 [0–2] | `b1f954fe` |
| cima2 | 1.000 | 3,042 [2,985–3,141] → 2,285 [2,248–2,433] | 2,879 [2,857–2,984] → 2,056 [2,044–2,157] | 4,544 [4,288–4,755] → 3,648 [3,494–4,011] | 8,030 [7,098–8,955] → 7,309 [6,532–8,031] | 52,770 [47,670–76,380] → 43,180 [39,400–62,730] | 13 [12–14] → 9 [6–12] | `996f1945` |
| cima3 | 200 | 0,867 [0,849–0,899] → 0,647 [0,639–0,653] | 0,709 [0,701–0,727] → 0,520 [0,509–0,521] | 1,199 [1,117–1,438] → 0,933 [0,893–0,977] | 5,136 [4,228–5,555] → 3,151 [2,945–4,532] | 48,940 [20,650–51,650] → 40,550 [22,720–58,130] | 2 [1–4] → 2 [1–3] | `0c150bce` |
| cima3 | 1.000 | 3,984 [3,877–4,255] → 2,953 [2,911–2,987] | 3,676 [3,630–3,768] → 2,674 [2,657–2,699] | 5,068 [4,654–6,037] → 4,019 [3,788–4,274] | 13,380 [11,722–14,775] → 11,799 [9,990–12,587] | 73,980 [51,590–86,010] → 72,330 [44,710–79,390] | 29 [26–34] → 22 [21–24] | `e1ffe6b9` |
| cima4 | 200 | 1,799 [1,759–1,880] → 0,948 [0,916–0,994] | 1,454 [1,443–1,509] → 0,667 [0,651–0,688] | 2,708 [2,600–2,989] → 2,126 [2,007–2,314] | 10,205 [9,694–10,610] → 7,914 [6,741–8,574] | 58,510 [55,500–70,440] → 54,550 [35,320–69,240] | 9 [8–12] → 6 [4–6] | `64aea0a2` |
| cima4 | 1.000 | 8,327 [7,487–9,642] → 3,553 [3,336–4,262] | 7,445 [7,000–8,254] → 3,166 [2,862–3,689] | 10,636 [8,774–17,036] → 4,788 [4,436–6,364] | 24,630 [23,213–26,744] → 17,099 [14,902–22,440] | 95,570 [80,780–113,820] → 79,910 [70,880–115,990] | 56 [49–189] → 39 [30–46] | `bc0792d9` |

### Estresse e criação

Cinco pares intercalados por pista de estresse, 1.000 bolinhas e 1.800
passos cada. Load de 1/5/15 min 1,47–4,87 / 2,32–3,46 / 2,72–3,12. O bloco começou
com load1 de 3,68 e chegou a 4,87 em amostras isoladas.

| Pista | Bolinhas | Média (ms) | p50 (ms) | p95 (ms) | p99 (ms) | Máx. (ms) | Passos > 16,7 ms | Assinatura |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| tudo-caro | 1.000 | 12,588 [11,880–12,913] → 6,550 [6,271–7,240] | 10,694 [10,527–11,388] → 5,366 [5,054–5,611] | 17,795 [16,595–21,236] → 11,190 [10,386–12,999] | 45,055 [44,589–49,819] → 42,291 [40,079–49,125] | 109,240 [91,240–123,960] → 96,270 [84,530–111,810] | 107 [88–200] → 66 [63–72] | `5a77ebcc` |
| longa | 1.000 | 3,585 [3,270–3,915] → 2,639 [2,524–3,601] | 3,335 [3,100–3,596] → 2,437 [2,312–3,663] | 4,806 [3,895–5,392] → 3,812 [3,107–4,793] | 6,940 [5,441–7,437] → 4,749 [4,557–6,117] | 67,790 [55,730–82,620] → 60,020 [54,740–69,320] | 5 [4–6] → 4 [4–4] | `b9e5207a` |
| diagonal | 1.000 | 3,147 [3,134–3,561] → 2,400 [2,366–2,500] | 2,979 [2,951–3,104] → 2,212 [2,205–2,344] | 3,713 [3,670–5,267] → 2,877 [2,842–3,226] | 5,557 [5,394–5,955] → 5,097 [4,670–5,158] | 66,120 [63,980–82,120] → 61,280 [48,370–65,680] | 6 [5–6] → 5 [4–5] | `46a7a69a` |
| roletas | 1.000 | 25,797 [25,493–26,185] → 4,376 [4,269–4,791] | 26,000 [25,786–26,402] → 3,980 [3,916–4,023] | 37,304 [35,788–37,683] → 5,982 [5,585–7,529] | 48,003 [47,104–49,810] → 16,319 [14,245–16,830] | 102,940 [100,470–107,050] → 72,530 [68,490–77,420] | 1.466 [1.459–1.498] → 17 [15–18] | `83d20468` |
| funis | 1.000 | 14,813 [14,488–17,409] → 13,001 [12,958–13,332] | 13,008 [12,771–14,494] → 11,167 [10,991–11,462] | 21,709 [21,306–32,323] → 19,606 [18,823–19,844] | 64,055 [60,679–74,594] → 60,979 [59,894–61,401] | 739,640 [673,330–801,790] → 683,320 [303,380–714,290] | 249 [199–560] → 132 [116–170] | `031e8125` |

A criação inclui montar o mundo e colocar 1.000 bolinhas. A segunda
criação reaproveita a pista montada depois de liberar o primeiro mundo
e rodar GC. O cronômetro exclui a montagem da pista e o GC. Cinco pares
por pista. Load de 1/5/15 min 1,57–1,94 / 2,36–2,56 / 2,68–2,77.

| Pista | 1ª criação (s) | 2ª criação (s) |
| --- | ---: | ---: |
| cima4 | 3,206 [3,173–3,379] → 0,226 [0,212–0,243] | 3,152 [3,111–3,237] → 0,039 [0,037–0,051] |
| longa | 2,478 [2,441–2,521] → 0,316 [0,283–0,324] | 2,411 [2,397–2,417] → 0,046 [0,043–0,052] |

### Navegador com GPU

Chromium headless 157.0.8103.38 nas CPUs 12–15, em escopo systemd com
MemoryMax de 4 GiB. O CDP informou os recursos de GPU habilitados na RTX
4090 Laptop, com ANGLE/Vulkan. O trace da M3 verificou composição em software
nesse modo de saída. Viewport 1.280 × 720, pista toda,
DPR 1 e 2, 2 s de aquecimento e 8 s de coleta. Cinco rodadas alternadas
por caso, com medianas na sequência v2.0 → otimizado → otimizado com Worker.
Load de 1/5/15 min 0,92–5,46 / 1,60–3,27 / 1,90–2,91. A coleta de DPR 2 começou após a
correção de uma checagem de flags na abertura do navegador.

O custo na principal inclui mensageria do Worker e a contagem acima de
16,7 ms usa a mesma métrica. Os intervalos de rAF estão no arquivo de
dados. 100% do tempo real equivale a 60 passos por segundo.

| Pista | Bolinhas | Visual | DPR | FPS | Principal p50/p95/p99 (ms) | Quadros > 16,7 ms | Tempo real (%) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| cima1 | 200 | simples | 1 | 60,0 → 60,0 → 60,0 | 2,60/3,40/3,70 → 2,10/2,90/3,40 → 0,50/0,80/0,90 | 0 → 0 → 0 | 100,0 → 100,0 → 100,0 |
| cima1 | 200 | 3d | 1 | 60,0 → 60,0 → 60,0 | 2,30/3,30/3,80 → 2,30/3,00/3,70 → 1,50/1,90/2,30 | 0 → 0 → 0 | 100,0 → 100,0 → 100,0 |
| cima1 | 1.000 | simples | 1 | 60,0 → 60,0 → 60,0 | 4,90/6,50/8,10 → 4,80/6,00/7,80 → 0,50/1,20/1,40 | 0 → 0 → 0 | 100,0 → 100,0 → 100,0 |
| cima1 | 1.000 | 3d | 1 | 60,0 → 60,0 → 60,0 | 5,80/8,00/10,00 → 5,30/7,40/9,20 → 2,40/3,70/4,80 | 0 → 0 → 0 | 100,0 → 100,0 → 100,0 |
| cima4 | 200 | simples | 1 | 30,0 → 43,0 → 45,4 | 11,10/13,20/14,50 → 1,90/3,10/3,90 → 1,00/1,20/1,30 | 0 → 0 → 0 | 100,0 → 100,0 → 99,8 |
| cima4 | 200 | 3d | 1 | 60,0 → 60,0 → 60,0 | 5,00/6,50/7,90 → 4,60/5,90/7,20 → 4,10/4,90/6,10 | 0 → 0 → 0 | 100,0 → 100,0 → 100,0 |
| cima4 | 1.000 | simples | 1 | 21,0 → 35,1 → 43,0 | 25,80/30,90/35,40 → 8,30/10,20/12,10 → 1,10/1,30/1,50 | 166 → 0 → 0 | 99,6 → 100,0 → 100,0 |
| cima4 | 1.000 | 3d | 1 | 46,2 → 59,9 → 60,0 | 18,20/27,30/31,80 → 8,50/10,90/13,00 → 4,80/7,70/9,10 | 302 → 0 → 0 | 100,0 → 100,0 → 100,0 |
| cima1 | 200 | simples | 2 | 60,0 → 60,0 → 60,0 | 1,70/2,40/2,90 → 1,50/2,30/2,60 → 0,40/0,50/0,60 | 0 → 0 → 0 | 100,0 → 100,0 → 100,0 |
| cima1 | 200 | 3d | 2 | 60,0 → 60,0 → 60,0 | 8,60/10,50/12,00 → 8,40/9,90/11,10 → 8,20/9,50/10,30 | 0 → 0 → 0 | 100,0 → 100,0 → 100,0 |
| cima1 | 1.000 | simples | 2 | 60,0 → 60,0 → 60,0 | 4,40/6,10/8,10 → 4,10/5,80/6,70 → 0,60/0,90/1,10 | 0 → 0 → 0 | 100,0 → 100,0 → 100,0 |
| cima1 | 1.000 | 3d | 2 | 50,0 → 52,1 → 59,9 | 13,30/18,30/21,20 → 12,80/17,10/19,10 → 9,90/11,80/13,80 | 58 → 29 → 0 | 100,0 → 100,0 → 100,0 |
| cima4 | 200 | simples | 2 | 24,9 → 34,1 → 35,3 | 11,70/13,80/15,40 → 2,50/3,60/4,30 → 1,00/1,20/1,50 | 0 → 0 → 0 | 100,0 → 100,0 → 100,0 |
| cima4 | 200 | 3d | 2 | 55,6 → 57,6 → 59,0 | 8,10/10,70/13,70 → 7,00/10,60/12,90 → 6,40/8,70/10,90 | 0 → 0 → 0 | 100,0 → 100,0 → 100,0 |
| cima4 | 1.000 | simples | 2 | 16,4 → 25,0 → 31,6 | 28,80/38,60/41,10 → 9,70/17,60/21,60 → 1,20/1,50/1,90 | 131 → 13 → 0 | 92,5 → 99,4 → 100,0 |
| cima4 | 1.000 | 3d | 2 | 30,7 → 40,1 → 52,1 | 28,40/41,70/47,10 → 13,30/19,90/23,80 → 8,20/11,20/14,50 | 245 → 47 → 2 | 99,2 → 100,0 → 100,0 |

### Cadência da queda de blocos

**Hipótese da bancada.** O editor público fornece física e desenho. A
ordem dos cortes é uma suposição sobre o `corrida.js` fechado. A Maratona
usa 1.000 bolinhas, uma delas em checkpoint perto da chegada. A coleta
começa no primeiro vencedor. O agendador percorre a pista em 60 s de
simulação e preserva o Final.

Três rodadas por variante e câmera, em 3D, 1.280 × 720, DPR 1 e
20 quadros de aquecimento. A combinação dos três PRs usa `desenho.js` de `432bf95` e física da v2.0.
O otimizado foi medido com os arquivos de `e7cde66`. A vista que segue
aponta para o próximo bloco a zoom 0,55.

A adaptação de `bancada/queda/cadencia-sombra.mjs` da `exp/queda-rampa`
desenha em rAF com até quatro passos por quadro e orçamento de 25 ms
de física, como o Testar. As medianas cobrem o primeiro minuto real.
O tempo até o corte final usa os 3.600 passos completos. A contagem acima
de 16,7 ms mede o trabalho dentro do quadro.
Load de 1/5/15 min 1,55–8,73 / 1,98–4,78 / 2,11–3,50. A primeira tomada da terceira rodada foi
interrompida quando o load1 externo chegou a 6,99. Os dados dessa tomada
ficaram no arquivo de amostras. A tabela usa a repetição completa da rodada.
Na repetição, a amostra da combinação na vista inteira começou com load1 de
2,51 e terminou em 8,73. O maior tempo dessa amostra foi acompanhado pelo
aumento de carga, e a mediana considera os três valores observados.

| Vista | Versão | FPS | Trabalho p50/p95/p99 (ms) | rAF p50/p95/p99 (ms) | Quadros > 16,7 ms | Tempo real (%) | Cortes no 1º minuto | Tempo até o corte final (s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| toda | v2.0 | 8,2 | 80,80/300,20/377,90 | 83,40/300,00/383,30 | 491 | 44,8 | 123 | 136,1 |
| toda | v2.0 + três PRs | 17,6 | 46,20/109,80/143,40 | 50,00/116,60/150,00 | 1.040 | 81,4 | 223 | 72,3 |
| toda | otimizado-2.0 | 8,7 | 69,20/326,40/399,80 | 66,70/333,40/400,00 | 469 | 44,0 | 120 | 128,7 |
| segue | v2.0 | 10,6 | 48,90/279,70/367,10 | 50,00/283,30/366,70 | 633 | 51,6 | 141 | 111,6 |
| segue | v2.0 + três PRs | 19,6 | 37,60/122,30/153,30 | 33,40/133,30/150,10 | 1.102 | 80,9 | 222 | 73,7 |
| segue | otimizado-2.0 | 10,3 | 44,50/341,90/406,20 | 50,00/349,90/416,70 | 606 | 48,3 | 132 | 115,8 |

A assinatura final, os eventos e a ordem dos cortes coincidiram nas execuções completas.

### PRs isolados

Cada PR foi comparado com a v2.0. O roteiro, os controles e as condições
de cada caso estão nas 15 descrições de `prs/descricoes` (`1a88a42`).

| PR isolado | v2.0 → PR | Load 1/5/15 min |
| --- | ---: | ---: |
| `diagnostico-testar` | reinício durante a carga 2 → 1 simulações, sem WebAssembly 1 → 0 importações do Rapier | 3,65–4,94 / 3,88–4,16 / 3,50–3,59 |
| `leituras-rapier` | cima1 4,77 → 3,93 ms/passo, cima4 9,19 → 4,76 ms/passo | 3,34–4,17 / 3,83–4,02 / 3,51–3,56 |
| `pas-rapidas` | roletas 38,65 → 7,61 ms/passo | 3,21–3,54 / 3,69–3,82 / 3,50–3,52 |
| `grade-fina` | grade na 1ª criação 3.384,2 → 214,5 ms e 43,23 → 6,86 MB, mundo 3.537,2 → 363,5 ms | 3,00–3,30 / 3,60–3,65 / 3,47–3,49 |
| `preparar-pista` | 1º mundo 3.354,9 → 3.213,9 ms, 2º mundo 3.237,4 → 30,8 ms | 2,79–3,42 / 3,50–3,65 / 3,44–3,49 |
| `portais` | 10 portais 4,39 → 4,00 ms/passo, 100 portais 7,39 → 4,09 ms/passo | 2,65–3,01 / 3,45–3,49 / 3,43–3,44 |
| `codificar` | 141,9 → 14,3 ms na geração do código | 3,01 / 3,48 / 3,44 |
| `montagem-editor` | 10,1 → 4,0 ms na montagem sem calcular lados | 3,01 / 3,48 / 3,44 |
| `reuso-editor` | 12,90 → 7,60 ms para ler e abrir | 2,85–3,01 / 3,44–3,48 / 3,43–3,44 |
| `ima-editor` | 4,47 → 0,14 ms por chamada do ímã | 2,85–3,10 / 3,44–3,47 / 3,43–3,44 |
| `desenho-cache` | simples 8,52 → 0,95 ms/quadro, 3d 11,03 → 10,81 ms/quadro | 2,43–3,10 / 3,22–3,47 / 3,35–3,44 |
| `worker-testar` | 3D 60,0 → 60,0 FPS e 6,00 → 2,40 ms/quadro na principal, simples 5,20 → 1,00 ms/quadro | 1,51–2,43 / 2,68–3,22 / 3,13–3,35 |
| `queda-sombra` | p95 do desenho, toda 228,0 → 93,4 ms, segue 243,2 → 85,0 ms | 1,57–3,72 / 1,89–2,79 / 2,28–3,13 |
| `queda-ladrilhos` | p95 do desenho, toda 228,0 → 225,3 ms, segue 243,2 → 237,2 ms | 1,57–3,62 / 1,89–3,31 / 2,28–3,13 |
| `queda-rampa` | p95 do desenho, toda 228,0 → 185,3 ms, segue 243,2 → 209,8 ms | 1,60–3,95 / 1,89–3,12 / 2,28–3,13 |

## Rodada 3 — v2.5

As medições, SHAs e saídas dos conferidores estão no [recibo da rodada](provas-d2f2987/README.md).

As referências `referencia-d2f2987*.json` usam os módulos de um `git archive d2f2987`, com a semente `123456789`. São 8 casos oficiais, 9 casos extras e 10 de estresse, além dos 16 casos e 162 quadros da queda. A prova de física compara resumos de posições, velocidades, rotações, eventos e grades, além da assinatura final. A prova visual compara o RGBA com o mesmo relógio e câmera.

- **Física.** A Divisão tem ramos colados no nariz, com uma faixa de força que leva a bolinha para o lado e inibe o pulo na ponta. O corredor de 40 px amortece movimento lateral. Os pinos têm atrito zero e dão impulso tangencial a bolinhas paradas. Pousar atrás da entrada azul também aciona o portal. O limiar de pulo nas roletas passou de 20 para 23 m/s.
- **Desenho.** O Final tem quatro faixas. No Arco, as faixas ficam para dentro do chão e usam outra paleta. No Testar, os avisos de pausa e câmera lenta ficam acima da pista.
- **Editor.** A Roleta e o Funil 3D ganharam alças laranja para ajustar as conexões. O Arco voltou à biblioteca, o Funil 3D aceita bacias menores e o encaixe do Final abre paredes ao lado e atrás. A detecção de sobreposições aceita até 10 px de encosto. Pistas maiores que o campo abrem para edição. A escrita tenta o formato 8 aritmético e só o escolhe se for menor e a leitura voltar igual. O alfabeto novo usa `.` e a leitura ainda aceita `_`.
- **Otimizações do Felps.** Bumpers, caixas, canhões, pinos e funis ganharam índices de peças próximas. A varredura das pás guarda posições do Rapier e as reaproveita depois do passo. O atrito lateral reutiliza a velocidade quando nenhum impulso intermediário a muda. No corte, as células afetadas passam à consulta exata e voltam a ser preenchidas em lotes de até 250 por passo. O 3D reaproveita telas de ladrilhos, limita sua reconstrução durante a queda e indexa as regiões já caídas. O módulo também exporta `liberarDesenho` e `guardarPistaToda` para liberar memória e pré-carregar a pista no modo M. No editor público, o Testar usa os ladrilhos sob demanda. Essas duas APIs ficam disponíveis para o fluxo da corrida.

A pista `pecas-v25` acrescenta corredor de 40 px, Divisão, Salão com pinos, Funil 3D de 400 px e chegada em Arco. O conferidor põe quatro bolinhas nesses trechos para exercitar as regras novas na mesma prova. O ensaio de portais põe uma bolinha no fundo do portão, em outra célula da grade, sem cruzar a linha. As cinco pistas de estresse mantêm o traçado da v2.0 para o A/B. A geração atualiza os códigos e fixa o raio das bacias em 600 px na pista de estresse Funis, que era o valor efetivo na v2.0.

```sh
taskset -c 2 node bancada/conferir.mjs gravar ORIGINAL bancada/referencia-d2f2987.json --v2
taskset -c 2 node bancada/conferir.mjs gravar-extra ORIGINAL bancada/referencia-d2f2987-extra.json --v2 \
  portal-e-encontro/200/25/6 apocalipse/200/8/6 bumper-e-caixa/100/35/6 \
  funil-com-pinos/200/90/6 canhoes-cruzados/200/60/6 cima3/200/180 cima4/200/180 \
  cima4/30/15@final pecas-v25/200/90/6
taskset -c 2 node bancada/conferir.mjs gravar-extra ORIGINAL bancada/referencia-d2f2987-estresse.json --v2 estresse
taskset -c 2 node bancada/conferir.mjs gravar-queda ORIGINAL bancada/referencia-d2f2987-queda.json
taskset -c 2 node bancada/queda/pixels.mjs gravar ORIGINAL bancada/referencia-d2f2987-queda-pixels.json
taskset -c 2 node bancada/editor-f16.mjs igualdade ORIGINAL ALVO
taskset -c 2 node bancada/portais-pr.mjs ORIGINAL ALVO
```

Use `comparar ALVO` no lugar de `gravar ORIGINAL` para conferir os arquivos de referência já gerados. A execução com GPU no surge usou Chromium 157.0.8103.38, ANGLE/Vulkan, RTX 4090 Laptop e Chromium nas CPUs 4–11 em escopo systemd com `MemoryMax=4G`. O Node 26.13.1 rodou na CPU 2. O agendador da queda continua sendo uma hipótese sobre o jogo fechado da live.

O A/B curto da queda usa 180 quadros na Maratona com 1.000 bolinhas, vista toda e seguindo a frente. As versões alternam a ordem entre os dois pares. Use `--fisica-da-candidata` para medir desenho e física juntos na integração. `--guardada --prova` pré-carrega os ladrilhos da pista toda, compara RGBA durante os cortes e confere a liberação dos canvas fixos.

```sh
taskset -c 2 node bancada/queda/cadencia-sombra.mjs --base d2f2987 --candidata ALVO \
  --saida queda-ab.jsonl --pistas cima4 --bolinhas 1000 --quadros 180 --repeticoes 2
taskset -c 2 node bancada/desenho.mjs --base d2f2987 --alvo ALVO --acao pixels \
  --raster gpu --pistas cima1,cima4 --bolinhas 1000 --cameras toda,perto --dpr 1,2
taskset -c 2 node bancada/queda/pixels.mjs comparar ALVO bancada/referencia-d2f2987-queda-pixels.json --worker
```

## Rodada 4 — v2.7

A bancada parte de `0741412`, a v2.7 pura do Felps. `blocos.js`, `codigo.js`, `desenho.js`, `fisica.js` e `tartaruga.js` são idênticos à v2.5. O conferidor continua usando os quatro arquivos de referência de física da v2.5.

O editor guarda os caminhos de chão, paredes, obstáculos e postes por montagem. Quando a pista está estável e a imagem cabe no limite, o editor reutiliza duas camadas rasterizadas. O Testar 2D usa essas mesmas funções e agrupa as bolinhas no chão por cor. A roda atualiza um alvo de zoom que a câmera segue quadro a quadro. A caixa tracejada acompanha os puxadores da peça girada.

O [recibo da rodada](provas-0741412/README.md) traz as amostras e o resultado de cada prova. Os hashes de imagem usam o relógio e a câmera fixados. O ensaio de cadência do editor usa os eventos de arrastar e de rolar e conta as chamadas que desenharam um quadro.

```sh
taskset -c 2 node bancada/editor-f16.mjs medir-cadencia V25 V27
taskset -c 2 node bancada/desenho.mjs --base d2f2987 --alvo 0741412 \
  --raster gpu --pistas cima4 --bolinhas 200,1000 --cameras toda --modos simples \
  --dpr 1,2 --quadros 90 --aquecer 25 --repeticoes 3
taskset -c 2 node bancada/desenho.mjs --base 0741412 --alvo c772c8a --acao preparo \
  --raster gpu --pistas cima1,cima4 --bolinhas 1000 --cameras perto --modos 3d \
  --dpr 1 --quadros 20 --aquecer 5 --repeticoes 3
F16_SO_FOTOS=1 F16_REFERENCIA=bancada/referencia-0741412-editor.json \
  taskset -c 2 node bancada/editor-f16.mjs navegador V27 ALVO
taskset -c 2 node bancada/desenho.mjs --alvo ALVO --acao conferir-pixels \
  --referencia bancada/referencia-0741412-desenho.json --raster gpu \
  --pistas cima1,cima4,pecas-v25,portal-e-encontro --bolinhas 200,1000 \
  --cameras toda,perto --modos simples,3d --dpr 1,2
taskset -c 2 node bancada/queda/pixels.mjs comparar ALVO bancada/referencia-0741412-queda-pixels.json
```

Para regravar os hashes de desenho, use `--acao gravar-pixels --alvo 0741412` com a mesma matriz. Na prova do editor, use os caminhos de dois arquivos extraídos com `git archive 0741412` e grave o campo `visual` da saída no JSON de referência. `F16_FOTOS` guarda os PNGs para inspeção. Use o mesmo Chromium e backend para comparar as imagens.

No surge, `CHROMIUM` aponta para um executável que inicia o navegador com `systemd-run --user --scope -p MemoryMax=4G -- taskset -c 4-11`. Passe um endereço D-Bus sem socket apenas ao processo do Chromium para mantê-lo no escopo, por exemplo com `env DBUS_SESSION_BUS_ADDRESS=unix:path=/tmp/gude-sem-barramento` antes do binário. O Node recebe o próprio `taskset -c 2`.
