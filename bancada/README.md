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

## F5 muda a física — só medição

A F5 usa cópias isoladas de `fisica.js` em `bancada/rapier-novo/`. Qualquer troca de versão que mude a corrida precisa do aval do Felps.

Na cima4 com 1.000 bolinhas, o SIMD reduziu o p50 de **16,95 para 7,73 ms** (54,4%) e o p99 de **23,68 para 12,42 ms**. A mediana de passos acima de 16,67 ms caiu de 2.003 para 8. O build estável teve p99 de 12,13 ms nesse cenário. O p99 das três variantes 0.21.0 subiu na cima1 com 200 bolinhas, embora o p50 tenha caído.

### Desempenho em 60 segundos de corrida

Medição em 02/12/2026 no surge (i9-13980HX), único núcleo lógico 22 (E-core), Node v26.13.1. Cinco pares A/B por variante, com o 0.14.0 antes da candidata e um processo novo por matriz. Cada uma das oito combinações usa 3.600 passos e semente 123456789. Um SIGTERM interrompeu o 4º par do SIMD. As duas medições desse par foram refeitas.

p50 e p99 são as medianas dos percentis calculados por processo. Os colchetes mostram mínimo e máximo. O ganho p50 usa a mediana das 20 execuções do 0.14.0 e o ganho pareado usa a mediana das cinco reduções dentro dos pares da variante. Valores positivos indicam redução de latência. O cronômetro cobre o passo completo do jogo, incluindo JS e WASM. [Medições brutas por processo](rapier-novo/medicoes-2026-12-02.jsonl).

| Variante | Pista | Bolinhas | p50 [faixa] ms | p99 [faixa] ms | Passos >16,67 ms [faixa] | Ganho p50 | Ganho pareado p50 |
|---|---|---:|---:|---:|---:|---:|---:|
| 0.14.0 | cima1 | 200 | 1,095 [0,891–1,634] | 7,557 [5,102–10,956] | 12 [4–19] | — | — |
| 0.14.0 | cima1 | 1000 | 6,065 [5,008–9,311] | 13,235 [9,791–21,078] | 22,5 [16–75] | — | — |
| 0.14.0 | cima2 | 200 | 1,058 [0,886–1,529] | 1,813 [1,533–3,507] | 4 [2–8] | — | — |
| 0.14.0 | cima2 | 1000 | 6,193 [5,135–9,281] | 10,513 [8,216–21,880] | 0 [0–81] | — | — |
| 0.14.0 | cima3 | 200 | 1,358 [1,218–2,007] | 8,709 [6,262–14,286] | 13,5 [6–28] | — | — |
| 0.14.0 | cima3 | 1000 | 7,729 [5,778–11,315] | 12,071 [9,512–18,564] | 5 [3–143] | — | — |
| 0.14.0 | cima4 | 200 | 3,306 [2,407–4,834] | 13,194 [10,268–20,022] | 29 [19–43] | — | — |
| 0.14.0 | cima4 | 1000 | 16,946 [13,460–23,749] | 23,676 [17,589–55,796] | 2003 [113–3600] | — | — |
| 0.19.3 | cima1 | 200 | 0,914 [0,825–1,096] | 9,055 [6,278–10,526] | 12 [7–16] | 16,5% | 17,7% |
| 0.19.3 | cima1 | 1000 | 5,598 [4,729–5,777] | 9,141 [7,908–10,776] | 11 [10–13] | 7,7% | 11,3% |
| 0.19.3 | cima2 | 200 | 0,882 [0,747–0,965] | 1,538 [1,340–1,735] | 3 [2–5] | 16,7% | 16,8% |
| 0.19.3 | cima2 | 1000 | 5,344 [4,475–6,643] | 8,487 [7,150–18,286] | 2 [1–51] | 13,7% | 12,1% |
| 0.19.3 | cima3 | 200 | 1,117 [0,955–1,126] | 7,005 [6,900–8,067] | 9 [7–13] | 17,8% | 25,1% |
| 0.19.3 | cima3 | 1000 | 7,067 [6,285–7,645] | 10,123 [9,694–10,892] | 6 [2–7] | 8,6% | 9,9% |
| 0.19.3 | cima4 | 200 | 2,783 [2,405–3,231] | 9,875 [8,044–11,780] | 21 [20–23] | 15,8% | 10,6% |
| 0.19.3 | cima4 | 1000 | 15,656 [12,963–18,891] | 19,787 [17,018–36,286] | 868 [46–3471] | 7,6% | 1,9% |
| 0.21.0 estável | cima1 | 200 | 0,581 [0,555–0,732] | 13,289 [11,826–15,806] | 23 [19–33] | 46,9% | 44,5% |
| 0.21.0 estável | cima1 | 1000 | 3,534 [3,304–5,975] | 7,910 [6,796–12,209] | 12 [11–22] | 41,7% | 36,6% |
| 0.21.0 estável | cima2 | 200 | 0,614 [0,525–0,906] | 2,396 [1,869–7,130] | 5 [1–7] | 42,0% | 46,5% |
| 0.21.0 estável | cima2 | 1000 | 3,530 [3,141–5,076] | 6,562 [6,270–12,324] | 0 [0–7] | 43,0% | 38,3% |
| 0.21.0 estável | cima3 | 200 | 0,734 [0,654–0,987] | 8,420 [7,596–9,922] | 9 [8–19] | 46,0% | 46,3% |
| 0.21.0 estável | cima3 | 1000 | 4,178 [3,866–5,893] | 7,254 [6,839–9,727] | 3 [2–6] | 45,9% | 36,9% |
| 0.21.0 estável | cima4 | 200 | 1,297 [1,196–1,710] | 16,083 [12,222–17,906] | 34 [23–39] | 60,8% | 57,3% |
| 0.21.0 estável | cima4 | 1000 | 8,421 [7,373–11,834] | 12,134 [10,468–18,543] | 9 [6–82] | 50,3% | 48,4% |
| 0.21.0 SIMD | cima1 | 200 | 0,588 [0,466–0,618] | 13,802 [9,909–16,950] | 27 [18–37] | 46,3% | 51,6% |
| 0.21.0 SIMD | cima1 | 1000 | 3,025 [2,467–3,921] | 6,412 [5,620–8,262] | 12 [11–17] | 50,1% | 54,7% |
| 0.21.0 SIMD | cima2 | 200 | 0,529 [0,457–0,658] | 2,314 [1,514–2,637] | 2 [2–5] | 50,0% | 47,9% |
| 0.21.0 SIMD | cima2 | 1000 | 2,996 [2,500–3,854] | 5,074 [4,749–6,510] | 0 [0–1] | 51,6% | 52,2% |
| 0.21.0 SIMD | cima3 | 200 | 0,677 [0,585–0,741] | 7,740 [6,252–10,733] | 10 [7–15] | 50,2% | 53,0% |
| 0.21.0 SIMD | cima3 | 1000 | 4,053 [3,358–4,290] | 6,431 [5,259–7,833] | 4 [3–4] | 47,6% | 57,0% |
| 0.21.0 SIMD | cima4 | 200 | 1,350 [1,151–1,478] | 15,289 [14,250–16,758] | 28 [27–36] | 59,2% | 63,6% |
| 0.21.0 SIMD | cima4 | 1000 | 7,733 [7,160–8,731] | 12,420 [11,742–14,517] | 8 [7–15] | 54,4% | 52,5% |
| 0.21.0 deterministic | cima1 | 200 | 0,612 [0,515–0,693] | 13,091 [12,307–15,375] | 26 [19–30] | 44,1% | 44,4% |
| 0.21.0 deterministic | cima1 | 1000 | 3,747 [3,219–4,547] | 8,066 [6,513–9,622] | 12 [11–13] | 38,2% | 36,5% |
| 0.21.0 deterministic | cima2 | 200 | 0,657 [0,562–0,680] | 2,386 [1,513–2,652] | 3 [2–4] | 37,9% | 39,9% |
| 0.21.0 deterministic | cima2 | 1000 | 3,895 [3,450–4,800] | 6,714 [5,733–8,086] | 0 [0–1] | 37,1% | 30,2% |
| 0.21.0 deterministic | cima3 | 200 | 0,812 [0,735–0,902] | 8,797 [7,348–10,605] | 10 [9–14] | 40,2% | 40,7% |
| 0.21.0 deterministic | cima3 | 1000 | 4,819 [4,255–5,744] | 8,660 [7,100–8,809] | 5 [4–6] | 37,7% | 32,1% |
| 0.21.0 deterministic | cima4 | 200 | 1,545 [1,259–1,647] | 16,669 [14,607–17,839] | 35 [31–39] | 53,3% | 52,1% |
| 0.21.0 deterministic | cima4 | 1000 | 9,352 [7,287–10,357] | 13,127 [11,523–29,959] | 9 [7–67] | 44,8% | 48,4% |

### Como a corrida mudou

Todas as candidatas mudaram a assinatura final nas oito combinações. As três variantes da 0.21.0 produziram as mesmas assinaturas e resultados entre si, por isso dividem as linhas da tabela. Houve chegadas nas pistas cima1 e cima2. Na cima3 e na cima4, nenhuma bolinha completou a corrida na janela de 60 s. As contagens e os tempos da tabela se repetiram entre processos.

| Variante | Pista | Bolinhas | Chegaram | Quedas | Primeira chegada (s) | Vivas e paradas ≥5 s | Assinatura final |
|---|---|---:|---:|---:|---:|---:|---|
| 0.14.0 | cima1 | 200 | 198 | 2 | 36,879 | 0 | `a9dbddff` |
| 0.14.0 | cima1 | 1000 | 586 | 66 | 32,415 | 0 | `882d530b` |
| 0.14.0 | cima2 | 200 | 132 | 67 | 38,265 | 0 | `c27f23de` |
| 0.14.0 | cima2 | 1000 | 510 | 123 | 33,284 | 0 | `5d50e853` |
| 0.14.0 | cima3 | 200 | 0 | 28 | — | 0 | `383d19ec` |
| 0.14.0 | cima3 | 1000 | 0 | 16 | — | 0 | `09d81ae1` |
| 0.14.0 | cima4 | 200 | 0 | 52 | — | 0 | `1638a67c` |
| 0.14.0 | cima4 | 1000 | 0 | 38 | — | 0 | `4540ee44` |
| 0.19.3 | cima1 | 200 | 197 | 3 | 35,057 | 0 | `f3a6ef00` |
| 0.19.3 | cima1 | 1000 | 585 | 72 | 35,330 | 0 | `04d65fc7` |
| 0.19.3 | cima2 | 200 | 122 | 78 | 36,564 | 0 | `e1569c88` |
| 0.19.3 | cima2 | 1000 | 513 | 114 | 33,221 | 0 | `d7ececd7` |
| 0.19.3 | cima3 | 200 | 0 | 34 | — | 0 | `7080d137` |
| 0.19.3 | cima3 | 1000 | 0 | 30 | — | 0 | `13a55215` |
| 0.19.3 | cima4 | 200 | 0 | 69 | — | 0 | `0429dd15` |
| 0.19.3 | cima4 | 1000 | 0 | 23 | — | 0 | `bce7ac3b` |
| 0.21.0 (três variantes) | cima1 | 200 | 194 | 5 | 37,738 | 0 | `7646b76a` |
| 0.21.0 (três variantes) | cima1 | 1000 | 550 | 65 | 36,640 | 0 | `52270ede` |
| 0.21.0 (três variantes) | cima2 | 200 | 142 | 57 | 36,163 | 0 | `e9374c47` |
| 0.21.0 (três variantes) | cima2 | 1000 | 466 | 124 | 36,229 | 0 | `1ff54945` |
| 0.21.0 (três variantes) | cima3 | 200 | 0 | 30 | — | 0 | `2591d0d9` |
| 0.21.0 (três variantes) | cima3 | 1000 | 0 | 24 | — | 0 | `0bbea2d8` |
| 0.21.0 (três variantes) | cima4 | 200 | 0 | 39 | — | 0 | `9280ab0c` |
| 0.21.0 (três variantes) | cima4 | 1000 | 0 | 20 | — | 0 | `66f73f0e` |

A distribuição das chegadas mudou. Na cima2 com 1.000 bolinhas, a 0.21.0 reduziu as chegadas de 510 para 466 até 60 s e a primeira chegada passou de 33,284 s para 36,229 s. Na cima4 com 1.000 bolinhas, as quedas passaram de 38 para 23 na 0.19.3 e para 20 na 0.21.0.

A sonda de paredes encontrou **zero travessias em 40 corridas** no Node. A sonda mede, imediatamente após o passo do Rapier, quando o centro de uma bolinha cruza o interior de uma parede estática ativa e termina do outro lado da espessura no mesmo passo. O teste considera bolinhas no chão. O contador de baixa velocidade do jogo, com limiar de 0,15 m/s, marcou zero bolinhas vivas paradas por 5 s no fim. [Assinaturas por segundo e travessias](rapier-novo/sondas-2026-12-02.json).

### Determinismo do 0.21.0 deterministic

No Node v26.13.1, as oito assinaturas finais bateram entre os cinco processos novos do benchmark. A sondagem seguinte comparou `assinatura()` a cada segundo e encontrou os mesmos **480 checkpoints** no Node e em duas execuções do Chromium 157.0.8103.38.

O teste cobre esses runtimes no surge, com uma semente e as quatro pistas oficiais. A garantia do Rapier exige entradas idênticas. O jogo usa funções como `Math.sin` e `Math.cos`, que o guia do Rapier aponta como possível fonte de diferenças entre motores JavaScript. [Guia oficial de determinismo](https://rapier.rs/docs/user_guides/javascript/determinism/).

As três variantes 0.21.0 também produziram os mesmos 480 checkpoints entre si nas sondagens em Node.

### Versões e tamanho

Em 02/12/2026, a tag `latest` do npm era **0.21.0** para os três pacotes `-compat`. A 0.19.3 é a última versão antes da reescrita do repouso de corpos, do CCD e do broad phase da série 0.20. O carregamento do editor usa o módulo ES com o WASM embutido. A coluna WASM identifica o tamanho binário no pacote, já incluído em base64 no módulo ES.

| Variante | Pacote npm | Publicação | Módulo ES (bytes) | ES gzip -9 (bytes) | WASM (bytes) |
|---|---|---|---:|---:|---:|
| Original | [`@dimforge/rapier2d-compat@0.14.0`](https://www.npmjs.com/package/@dimforge/rapier2d-compat/v/0.14.0) | 20/07/2024 | 1.545.053 | 582.454 | 1.069.893 |
| Intermediária | [`@dimforge/rapier2d-compat@0.19.3`](https://www.npmjs.com/package/@dimforge/rapier2d-compat/v/0.19.3) | 05/11/2025 | 1.694.060 | 633.351 | 1.175.792 |
| Estável | [`@dimforge/rapier2d-compat@0.21.0`](https://www.npmjs.com/package/@dimforge/rapier2d-compat/v/0.21.0) | 25/09/2026 | 3.409.863 | 1.295.185 | 2.404.467 |
| SIMD | [`@dimforge/rapier2d-simd-compat@0.21.0`](https://www.npmjs.com/package/@dimforge/rapier2d-simd-compat/v/0.21.0) | 25/09/2026 | 3.430.459 | 1.297.287 | 2.419.913 |
| Deterministic | [`@dimforge/rapier2d-deterministic-compat@0.21.0`](https://www.npmjs.com/package/@dimforge/rapier2d-deterministic-compat/v/0.21.0) | 25/09/2026 | 3.452.335 | 1.307.703 | 2.436.321 |

O módulo 0.14.0 do fork tem o mesmo SHA-256 de `rapier.es.js` no pacote npm. A 0.19.3 publica `rapier.mjs` na raiz do pacote e, a partir da 0.20, o módulo fica em `dist/rapier.mjs`. O nome de arquivo legado nas cinco pastas da F5 é o ponto de entrada que `bench.mjs` carrega. O pacote SIMD exige Wasm SIMD (`simd128`). [Changelog histórico do rapier.js](https://github.com/dimforge/rapier.js/blob/master/CHANGELOG.md) · [Changelog TypeScript da 0.21](https://github.com/dimforge/rapier/blob/b716d375efc0201003f0cd9ef7168eee0b62c177/bindings/typescript/CHANGELOG.md) · [Changelog do motor Rust 0.36](https://github.com/dimforge/rapier/blob/b716d375efc0201003f0cd9ef7168eee0b62c177/CHANGELOG.md).

### Adaptação de API

- A cópia 0.19.3 roda com o mesmo `fisica.js` do 0.14.0. Nas três cópias 0.21.0, a única alteração foi incluir `mundo.softBodies` entre `mundo.colliders` e `mundo.impulseJoints` em `physicsPipeline.step`. A assinatura passa de 12 para 13 argumentos. O conjunto de corpos moles fica vazio.
- `setNextKinematicRotation(angle: number)` continua aceitando o mesmo ângulo em 2D. `linvel()` mantém `{ x, y }` e ganhou um vetor de destino opcional na 0.21.0, assim como `translation()`. A bancada usa as chamadas existentes. `World.timestep` e `integrationParameters.dt` continuam disponíveis e o passo padrão medido é 1/60 s.
- Os valores padrão lidos em execução foram 4 iterações de solver e 1 subpasso de CCD em todas as versões. A distância normalizada de contato preditivo passou de 0,002 para 0,02 e o erro linear normalizado de 0,001 para 0,005 nas três variantes 0.21.0. `minIslandSize` foi removido na 0.20. O jogo usa os padrões. As mudanças internas na 0.18 (broad phase), 0.19 (solver de contato) e 0.20 (repouso, CCD e contatos) também podem afetar o percurso. [Changelog TypeScript](https://github.com/dimforge/rapier/blob/b716d375efc0201003f0cd9ef7168eee0b62c177/bindings/typescript/CHANGELOG.md).

No editor, a troca técnica seria substituir o módulo e atualizar o import dinâmico em `recomecar`, além do argumento novo para a 0.21.0. A avaliação da mudança de corrida exige validação do dono do jogo. [Carregador do editor](../externo.js#L179).

### Como reproduzir

```sh
taskset -c 24-31 python3 bancada/rapier-novo/baixar.py
python3 bancada/rapier-novo/serie.py /tmp/gude-f5-medicoes
taskset -c 22 node bancada/rapier-novo/sondar-node.mjs deterministic /tmp/gude-f5-node.json
taskset -c 22 node bancada/rapier-novo/chromium.mjs /tmp/gude-f5-chromium.json
```

O último comando usa `playwright` ou o caminho absoluto de seu módulo ES em `PLAYWRIGHT`. Para sondar as paredes das demais versões, passe `original`, `intermediaria`, `estavel` ou `simd` no comando Node. As sondagens são corridas separadas dos cronômetros do benchmark.
