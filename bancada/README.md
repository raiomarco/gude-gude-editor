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

### Como reproduzir

```sh
taskset -c 24-31 python3 bancada/rapier-novo/baixar.py
python3 bancada/rapier-novo/serie.py /tmp/gude-f5-medicoes
taskset -c 22 node bancada/rapier-novo/sondar-node.mjs deterministic /tmp/gude-f5-node.json
taskset -c 22 node bancada/rapier-novo/chromium.mjs /tmp/gude-f5-chromium.json
```

O último comando usa `playwright` ou o caminho absoluto de seu módulo ES em `PLAYWRIGHT`. Para sondar as paredes das demais versões, passe `original`, `intermediaria`, `estavel` ou `simd` no comando Node. As sondagens são corridas separadas dos cronômetros do benchmark.
