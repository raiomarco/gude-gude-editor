# Rapier 0.21 SIMD na v3.0: o passo alivia em parte e a corrida muda

Recomendação da executora: **guardar**. Com 1000 bolinhas o passo costuma ficar mais leve, mas o A/A ainda é largo, com 200 bolinhas o ganho some, e a troca muda vencedora, ordem e quedas. Não é proposta pronta ao Felps.

## O que entrou no código

Branch `v300/rapier-simd` (`49717428`), base v3.0 pura `4c7ba5b6`. Diff: `fisica.js` (+`mundo.softBodies` no `physicsPipeline.step`) e o arquivo `rapier2d-compat-0.14.0.es.js` substituído pelo módulo publicado.

O pacote **não estava no repositório**. Origem: tarball `https://registry.npmjs.org/@dimforge/rapier2d-simd-compat/-/rapier2d-simd-compat-0.21.0.tgz` (SHA-256 do tarball `754dcc407614f7e980a938f3757522c14bfb9158ba98cd0fa7c1d2df828fe786`). Extraído só `package/dist/rapier.mjs`, sem `npm install` nem script de instalação. SHA-256 do módulo: `a0baac14187103a99b06b2c22d48fa077289742d72ecf057da1c5aba32f84650`, igual ao da `origin/exp/rapier-novo-2.7` (`baixar.py`, variante `simd`).

Os helpers `posicaoEm` / `velocidadeEm` / `anguloSemWrapper` da 0.14 não foram reescritos: a v3.0 já cai em `translation()` / `linvel()` / `rotation()`.

## Tempo por passo (dimensionamento)

Máquina: surge, Node 26.15.0, 27/12/2026 19:33–20:09. load1 da série A/A: 18,0 a 101,0. load1 do A/B/B/A: 21,5 a 63,7. A/B/B/A no mesmo processo, 3 rodadas, 600 passos depois de 360 de aquecimento. Números = medianas das 3 rodadas, ms/passo. Tempos com máquina carregada: só dimensionamento.

A/A da v3.0 contra ela mesma: mediana de `|A1−A2|/média` = **20,3%** (45 pares; máximo 85%).

| Pista | Bolinhas | v3.0 | SIMD | redução pareada | A/A no A/B/B/A | SIMD mais leve |
|---|---:|---:|---:|---:|---:|---:|
| Circuito Espacial | 200 | 0,886 | 0,796 | 10,1% | 12,4% | 2/3 |
| Circuito Espacial | 500 | 3,618 | 3,024 | 14,9% | 12,9% | 3/3 |
| Circuito Espacial | 1000 | 7,449 | 7,186 | 25,8% | 6,0% | 2/3 |
| Salões e Turbos | 200 | 0,634 | 0,586 | 7,6% | 13,4% | 3/3 |
| Salões e Turbos | 500 | 2,945 | 1,687 | 7,8% | 88,7% | 3/3 |
| Salões e Turbos | 1000 | 10,181 | 6,015 | 32,0% | 36,3% | 3/3 |
| Grande Prêmio | 200 | 1,543 | 1,234 | 9,1% | 14,2% | 2/3 |
| Grande Prêmio | 500 | 3,729 | 4,091 | 7,5% | 23,4% | 2/3 |
| Grande Prêmio | 1000 | 9,278 | 7,439 | 24,1% | 7,1% | 3/3 |
| Maratona | 200 | 1,216 | 1,338 | −25,8% | 48,5% | 1/3 |
| Maratona | 500 | 5,073 | 5,087 | 18,7% | 47,6% | 2/3 |
| Maratona | 1000 | 7,358 | 7,497 | −6,3% | 6,1% | 1/3 |
| Tudo Caro | 200 | 1,888 | 1,796 | 4,9% | 26,5% | 3/3 |
| Tudo Caro | 500 | 4,228 | 3,049 | 27,9% | 19,0% | 3/3 |
| Tudo Caro | 1000 | 16,440 | 12,267 | 25,9% | 20,7% | 3/3 |

SIMD mais leve em 36/45 pares. Redução pareada mediana: 7,6% (200), 14,9% (500), 24,1% (1000). Na Maratona com 200 e 1000 a mediana ficou pior, dentro ou abaixo do ruído. Com 1000 bolinhas o ganho lembra a faixa da v2.7 (20–38%), mas o A/A desta série é grande demais para número oficial.

Dados: [tempo-aa.jsonl](dados/tempo-aa.jsonl), [tempo-abba.jsonl](dados/tempo-abba.jsonl).

### Segunda série, carga menor (ainda dimensionamento)

A liderança pediu para fechar; esta série já estava rodando e terminou às 21:46. load1 A/A 9,5–27,4; A/B/B/A 12,5–57,2. A/A mediano **10,1%** (máximo 66%). SIMD mais leve em 32/45 pares. Redução pareada mediana: 6,6% (200), 8,1% (500), **17,7% (1000, 14/15 pares)**. Com 200 bolinhas o SIMD perdeu a mediana em Circuito, Salões e Grande Prêmio. Continua sem valer como medida oficial.

| Pista | Bolinhas | v3.0 | SIMD | redução pareada | SIMD mais leve |
|---|---:|---:|---:|---:|---:|
| Circuito Espacial | 200 | 0,725 | 0,677 | −10,8% | 1/3 |
| Circuito Espacial | 500 | 2,255 | 1,954 | 18,8% | 3/3 |
| Circuito Espacial | 1000 | 4,845 | 2,737 | 31,9% | 3/3 |
| Salões e Turbos | 200 | 0,923 | 0,948 | −0,7% | 1/3 |
| Salões e Turbos | 500 | 1,744 | 1,599 | −7,6% | 1/3 |
| Salões e Turbos | 1000 | 4,369 | 4,226 | 3,3% | 2/3 |
| Grande Prêmio | 200 | 0,696 | 0,743 | −2,0% | 0/3 |
| Grande Prêmio | 500 | 7,418 | 6,519 | 21,8% | 3/3 |
| Grande Prêmio | 1000 | 5,725 | 4,703 | 17,9% | 3/3 |
| Maratona | 200 | 1,034 | 0,899 | 36,4% | 3/3 |
| Maratona | 500 | 1,942 | 1,724 | 8,1% | 2/3 |
| Maratona | 1000 | 3,203 | 2,996 | 6,5% | 3/3 |
| Tudo Caro | 200 | 1,147 | 0,877 | 22,1% | 3/3 |
| Tudo Caro | 500 | 3,077 | 2,908 | −2,4% | 1/3 |
| Tudo Caro | 1000 | 6,555 | 6,148 | 6,2% | 3/3 |

Dados: [tempo-aa-folga.jsonl](dados/tempo-aa-folga.jsonl), [tempo-abba-folga.jsonl](dados/tempo-abba-folga.jsonl).

## O que muda na corrida

20 sementes por pista (`123456789 + i`), teto de 180 s simulados. 200 bolinhas nas 4 oficiais e na Tudo Caro; 1000 só no Circuito e na Tudo Caro.

Nas pistas que terminaram, a vencedora e a ordem mudam em quase todas as sementes:

| Pista | Bolinhas | Vencedora muda | Ordem muda | Chegadas (mediana v3.0 → SIMD) | Quedas (mediana) | Presas ≥5 s |
|---|---:|---:|---:|---|---|---|
| Circuito | 200 | 19/20 | 20/20 | 198 → 197 | 2 → 3 | 0 → 0 |
| Salões | 200 | 20/20 | 20/20 | 141 → 143,5 | 59 → 56,5 | 0 → 0 |
| Grande Prêmio | 200 | 19/20 | 20/20 | 198 → 198 | 2 → 2 | 0 → 0 |
| Maratona | 200 | sem chegada | sem chegada | 0 → 0 | 90 → 78 | 0 → 0 |
| Tudo Caro | 200 | sem chegada | sem chegada | 0 → 0 | 192 → 189,5 | 6 → 10,5 |
| Circuito | 1000 | 20/20 | 20/20 | 933 → 933,5 | 67 → 66,5 | 0 → 0 |
| Tudo Caro | 1000 | sem chegada | sem chegada | 0 → 0 | 869,5 → 869 | 127 → 129 |

Semente `123456789`, Circuito 200: v3.0 vence a 109 (198 chegam, 2 quedas); SIMD vence a 90. Circuito 1000: v3.0 vence a 775; SIMD vence a 50.

Maratona e Tudo Caro não tiveram chegada em 180 s. Uma tomada extra da v3.0 com teto de 600 s também ficou sem chegada: Maratona 200 com 16 vivas ainda em movimento (velocidade mediana 8,7); Tudo Caro 200 com 5 presas e 195 quedas.

Dados: `dados/corrida-*.jsonl`.

## Determinismo

No Circuito, 200 bolinhas, semente `123456789`, 600 passos, `Object.is` em posição, ângulo e velocidade:

- v3.0 Node A = Node B = Chrome (`b4730c55`)
- SIMD Node A = Node B = Chrome (`aa7e329c`)
- v3.0 ≠ SIMD
- controle plantado (`x + 1e−9`) acusou diferença

A corrida repetiu no mesmo processo Node e entre Node e Chrome **neste** caso, nesta máquina.

## Tamanho e navegadores sem SIMD

| | bytes | gzip -9 |
|---|---:|---:|
| Rapier 0.14 da v3.0 | 1 546 336 | 583 015 |
| Rapier 0.21 SIMD | 3 430 459 | 1 297 287 |
| editor v3.0 (JS+HTML, sem ícones) | 2 558 696 | 894 173 |
| editor SIMD | 4 442 837 | 1 608 452 |

O arquivo do motor gzip passa de 583 KB para 1,30 MB.

WASM SIMD de 128 bits (caniuse, consulta em 27/12/2026): Chrome/Edge ≥ 91, Firefox ≥ 89, Safari/iOS ≥ 16.4, Samsung Internet ≥ 16. Sem suporte: IE, Opera Mini, KaiOS 2.5, Chrome ≤ 90, Firefox ≤ 88, Safari ≤ 16.3. Cobertura global ~96,8%. O WASM SIMD desta build não traz relaxed-SIMD.

## O que não foi medido

- Tempo com máquina realmente livre e A/A estreito: as duas séries desta entrega são dimensionamento.
- 20 sementes com 500 bolinhas; 1000 bolinhas em Salões, Grande Prêmio e Maratona.
- Vencedora e ordem na Maratona e na Tudo Caro até o fim da corrida.
- Node contra Chrome fora do Circuito 200 / 600 passos; Firefox, Safari, celular.
- Página real do editor (só o laço da física).
- Queda de blocos, FREIO, BARREIRA e checkpoint com o motor novo.
- Um navegador de fato sem SIMD tentando abrir o módulo.

## Reprodução

Árvores exportadas fora da worktree. Conferência de hash do módulo SIMD antes de medir.

```sh
node bancada/k211/gude-k211-tempo.mjs ARVORE_V300 ARVORE_V300 3 600
node bancada/k211/gude-k211-tempo.mjs ARVORE_V300 ARVORE_SIMD 3 600
node bancada/k211/gude-k211-corrida.mjs ARVORE_V300 v300 cima1,cima2,cima3,cima4,tudo-caro 200 20 180
node bancada/k211/gude-k211-comparar.mjs dados/estado-simd-node-a.json dados/estado-simd-chrome.json
```
