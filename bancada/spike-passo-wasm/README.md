# Laço de forças no WASM com 43 referências idênticas

Spike 7 em cima da `otimizado-2.7` (`40fba21`). O `passoDasForcas` roda em uma chamada por passo no WASM do Rapier 2D 0.14. Ele resolve zonas e células, turbo, direção, descida, funil, nariz, rampa, trilho, pinos, atrito lateral e anti-travamento. A geometria entra uma vez por simulação. A queda de blocos envia índices das peças e alterações das células. O JS chama o solver e trata os eventos pós-passo. Os modos de funil com potência arbitrária seguem no laço JS.

A posição usada nas forças é a posição em pixels do JS. O cálculo fica em `f64` até cada impulso entrar no Rapier em `f32`. Dentro de cada bolinha, o turbo e o pino vêm antes do impulso principal. O anti-travamento lê a velocidade já alterada pelo impulso principal. O seno e o cosseno do desvio são constantes calculadas pelo JS. Os ângulos de portais e outras regras pós-passo continuam no JS.

## Identidade física

1. **Build puro.** A tag `v0.14.0` recompilada com a receita da F1b bateu os oito casos oficiais de 60 s, com 200 e 1.000 bolinhas, e os sete casos curtos.
2. **Atrito lateral e impulso principal.** Troquei só essas operações por uma chamada Rust por bolinha, preservando a ordem. Os sete casos curtos bateram.
3. **Laço em lote com `f64::hypot`.** Os sete casos curtos bateram. Bateu 25 de 27 referências. Divergiu na Maratona após 3.900 passos com 200 bolinhas e após 3.420 passos com 1.000, nos primeiros checkpoints diferentes.
4. **Laço em lote com a fórmula do V8 e sincronização da queda.** Bateu **43 de 43 referências** da v2.7, com 4.725 resumos, incluindo 16 cenários com queda. O modo de funil com expoente 1,75 e a queda antes do primeiro passo também bateram o original em ensaios de 240 passos.

O valor de `hypot` nativo em WASM diferiu do `Math.hypot` do Node em **369.050 de 1.000.000** pares finitos pseudoaleatórios. Para `(38943.642005324364, 23982.39537142217)`, os bits foram `40e654f94c77e271` em Rust e `40e654f94c77e270` no V8. A implementação do V8 em Rust bateu todos os pares. Ela normaliza pelo maior operando antes de somar, tirar a raiz e reescalar. O quadrado do funil também bateu `Math.pow(x, 2)` em 1.000.000 de entradas. A validação cobre o V8 do Node 26.13.1. [Implementação de Math.hypot no V8](https://chromium.googlesource.com/v8/v8/+/refs/heads/master/src/builtins/math.tq)

Um build de controle que trocou só `hypot` no código final repetiu as duas divergências. No passo 3.897 da Maratona com 200 bolinhas, a bolinha 115 estava na junção de duas paredes. Uma distância mudou de `38.16704204474131` para `38.1670420447413` px. A normal da parede mudou, e o produto escalar com a segunda normal foi de zero para `−5,55 × 10⁻¹⁷`. O teste estrito `< 0` passou a somar a segunda rampa. A força mudou antes da conversão para `f32`. Com 1.000 bolinhas, as mesmas paredes produziram o inverso no passo 3.361. O `hypot` nativo fez o produto passar de `−5,55 × 10⁻¹⁷` para zero e suprimiu a segunda rampa. A fórmula do V8 manteve a escolha original nos dois casos.

## Custo

A/B contra `40fba21` no surge (i9-13980HX, CPU 20, Node 26.13.1). São medianas de três pares intercalados, 1.200 passos por tomada, com a carga compartilhada da máquina. As 84 tomadas repetiram a assinatura de cada caso. A média caiu em 11 de 14 casos. [Amostras](medicoes.jsonl)

| Pista | 200 média | 200 p50 | 1.000 média | 1.000 p50 |
|---|---:|---:|---:|---:|
| Maratona | 3,672 → 3,632 | 2,597 → 2,517 | 14,577 → 13,983 | 12,723 → 12,848 |
| cima1 | 2,322 → 1,758 | 1,423 → 1,174 | 9,266 → 8,304 | 7,194 → 6,683 |
| Tudo caro | 4,068 → 3,410 | 2,352 → 2,096 | 11,698 → 9,330 | 9,053 → 7,660 |
| Longa | 1,499 → 1,513 | 0,883 → 0,881 | 6,894 → 6,268 | 6,012 → 6,004 |
| Diagonal | 0,965 → 0,912 | 0,648 → 0,556 | 4,400 → 4,734 | 3,852 → 4,227 |
| Roletas | 3,406 → 3,414 | 2,286 → 2,393 | 11,740 → 10,805 | 11,012 → 9,898 |
| Funis | 4,916 → 4,124 | 2,479 → 2,336 | 14,287 → 12,280 | 11,385 → 10,081 |

A Maratona com 1.000 bolinhas ganhou 4,1% na média e teve p50 1,0% maior. A Diagonal com 1.000 piorou 7,6% na média. Na Maratona com 200 bolinhas, a mediana do pico subiu de 130 para 258 ms.

Medi só o laço das forças em outros três pares de 480 passos, com 1.000 bolinhas e descarte dos primeiros 120 passos. O p50 caiu de **0,658 para 0,308 ms** na Maratona e de **0,707 para 0,326 ms** na cima1. Na Maratona, o tempo mediano da primeira chamada subiu de 10,7 para 92,7 ms com o preparo das tabelas. Vale evoluir na bancada para antecipar esse preparo e perfilar a regressão da Diagonal.

| Versão | WASM (bytes) | Módulo ES (bytes) | ES gzip nível 9 (bytes) |
|---|---:|---:|---:|
| `otimizado-2.7` | 1.069.893 | 1.546.336 | 583.015 |
| Tag recompilada | 1.070.566 | 1.545.953 | 582.079 |
| Spike | 1.097.522 | 1.583.912 | 599.057 |

## Repetir

A receita da F1b está em `git show exp/rapier-lote:bancada/rapier-build/README.md`. Use Rust 1.79.0 com `wasm32-unknown-unknown`, Node 16.17.0, npm 8.15.0 e os locks da tag. Depois dos dois `npm ci`, rode `taskset -c 24-31 nice -n 10 bash bancada/spike-passo-wasm/compilar-2d.sh <clone-do-Rapier> <módulo-ES>` com a toolchain isolada da receita. A cola reaplica as três leituras F1 da `otimizado-2.7`. A repetição no mesmo diretório reproduziu o SHA-256 do WASM (`273a3f758f18071fc35218e61d9fcc67a561552d4b24a63fcc53826b9a529ec5`) e o módulo ES byte a byte. Os caminhos absolutos de compilação entram no binário.

Com Node 26.13.1, use `node bancada/conferir.mjs comparar . <referência>` com cada referência `bancada/referencia-d2f2987{,-extra,-estresse,-queda}.json`, as quatro usadas na v2.7. Para o A/B, extraia `git archive 40fba21` em outra pasta e rode `node bancada/spike-passo-wasm/medir.mjs <pasta-A> .`. Cada tomada usa um processo Node novo na CPU 20, com a ordem A/B invertida no segundo par.
