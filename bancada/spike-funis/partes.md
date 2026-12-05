# Spike 10b · O JS reduz o custo dos funis sem recompilar o Rapier

O spike separa as [mudanças em JS](../prs/funis-js.md) e a [troca do Rapier](../prs/funis.md) do [rascunho original](README.md). A matriz de quatro variantes usa a v2.7 pura (`0741412`) como base.

## Medição na CPU 20

Surge (Core i9-13980HX), Node 26.13.1, semente 123456789. Cinco rodadas por cenário com a ordem das quatro versões intercalada. Cada corrida usa um processo novo na CPU 20.

O cronômetro começa depois de criar a simulação e largar as bolinhas. Funis e Funil com pinos têm 1.800 passos (30 s simulados), Maratona (`cima4`) e Cima1 têm 720 passos (12 s).

Cada célula de tempo é a mediana de cinco corridas, em ms. O pico é o máximo de cada corrida, seguido da mediana desses máximos. A última coluna conta os passos acima de 16,7 ms. O ganho percentual usa a mediana das diferenças percentuais de cada rodada contra a base da mesma rodada.

A primeira sessão recebeu SIGTERM depois de 13 rodadas completas. O ensaio retomou com o mesmo Node e os mesmos arquivos, repetindo a quarta rodada inteira de Funis com 1.000 bolinhas.

Ganho mediano por par na média do passo, com 1.000 bolinhas. Cada bloco vale cerca de 2 pontos percentuais. O sinal indica a direção da diferença.

```text
              Funis                              Funil com pinos
Só JS         ██████████████      +28,3%        █            +2,1%
Só Rapier                          −0,2%        ███          +6,8%
JS + Rapier   ██████████████████  +36,0%        █████████   +17,3%
```

Em Funis com 1.000 bolinhas, o JS e a combinação baixaram a média em todos os cinco pares contra a v2.7. O Rapier sozinho oscilou de 22,5% de piora a 22,5% de ganho. Mantendo o JS e trocando só o Rapier, a diferença mediana foi de 0,5% de piora em Funis e 6,1% de ganho no Funil com pinos, com ganho em todos os cinco pares da pista com pinos.

### Tempos por versão

| Pista | Bolinhas | Versão | Média | p95 | p99 | Pico | Passos > 16,7 ms |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| Funil com pinos | 1.000 | v2.7 | 14,93 | 46,91 | 73,99 | 211,18 | 561 |
| Funil com pinos | 1.000 | Só JS | 13,44 | 38,10 | 59,58 | 222,77 | 502 |
| Funil com pinos | 1.000 | Só Rapier | 13,02 | 37,36 | 62,63 | 219,11 | 441 |
| Funil com pinos | 1.000 | JS + Rapier | 11,41 | 35,21 | 57,34 | 159,70 | 353 |
| Funil com pinos | 200 | v2.7 | 1,75 | 7,42 | 14,18 | 59,95 | 10 |
| Funil com pinos | 200 | Só JS | 1,27 | 4,97 | 10,02 | 56,49 | 5 |
| Funil com pinos | 200 | Só Rapier | 1,68 | 6,86 | 13,03 | 65,20 | 7 |
| Funil com pinos | 200 | JS + Rapier | 1,35 | 5,32 | 11,11 | 62,41 | 5 |
| Funis | 1.000 | v2.7 | 21,67 | 46,81 | 88,78 | 185,29 | 889 |
| Funis | 1.000 | Só JS | 15,54 | 35,41 | 54,92 | 148,56 | 473 |
| Funis | 1.000 | Só Rapier | 23,17 | 52,67 | 95,74 | 244,02 | 863 |
| Funis | 1.000 | JS + Rapier | 13,52 | 26,11 | 50,38 | 161,99 | 314 |
| Funis | 200 | v2.7 | 4,68 | 13,34 | 22,96 | 114,63 | 51 |
| Funis | 200 | Só JS | 2,57 | 6,18 | 9,25 | 90,87 | 3 |
| Funis | 200 | Só Rapier | 5,74 | 15,81 | 26,90 | 108,97 | 81 |
| Funis | 200 | JS + Rapier | 2,96 | 7,02 | 11,75 | 92,65 | 4 |
| Maratona | 1.000 | v2.7 | 14,66 | 30,32 | 55,51 | 179,79 | 123 |
| Maratona | 1.000 | Só JS | 13,78 | 26,13 | 40,96 | 193,76 | 108 |
| Maratona | 1.000 | Só Rapier | 16,81 | 39,04 | 63,92 | 293,29 | 183 |
| Maratona | 1.000 | JS + Rapier | 14,33 | 28,33 | 42,89 | 177,61 | 88 |
| Maratona | 200 | v2.7 | 3,72 | 8,70 | 16,16 | 127,74 | 7 |
| Maratona | 200 | Só JS | 3,62 | 8,97 | 18,16 | 107,16 | 10 |
| Maratona | 200 | Só Rapier | 3,76 | 9,02 | 17,89 | 123,70 | 8 |
| Maratona | 200 | JS + Rapier | 3,33 | 7,74 | 16,05 | 107,27 | 6 |
| Cima1 | 1.000 | v2.7 | 16,09 | 32,16 | 50,58 | 176,63 | 156 |
| Cima1 | 1.000 | Só JS | 13,29 | 29,78 | 46,00 | 147,70 | 109 |
| Cima1 | 1.000 | Só Rapier | 12,54 | 28,38 | 40,72 | 147,69 | 111 |
| Cima1 | 1.000 | JS + Rapier | 12,73 | 28,69 | 41,47 | 144,81 | 107 |
| Cima1 | 200 | v2.7 | 2,65 | 7,25 | 13,65 | 49,31 | 3 |
| Cima1 | 200 | Só JS | 2,77 | 6,77 | 12,68 | 45,92 | 4 |
| Cima1 | 200 | Só Rapier | 2,74 | 7,34 | 15,09 | 47,28 | 4 |
| Cima1 | 200 | JS + Rapier | 2,47 | 6,96 | 12,21 | 43,88 | 4 |

### Ganho percentual por par

| Pista | Bolinhas | Só JS | Só Rapier | JS + Rapier |
| --- | ---: | ---: | ---: | ---: |
| Funil com pinos | 1.000 | 2,1% | 6,8% | 17,3% |
| Funil com pinos | 200 | 33,1% | 4,2% | 14,7% |
| Funis | 1.000 | 28,3% | -0,2% | 36,0% |
| Funis | 200 | 49,5% | -11,9% | 43,9% |
| Maratona | 1.000 | 6,0% | -6,6% | -1,4% |
| Maratona | 200 | -8,3% | -17,1% | 7,8% |
| Cima1 | 1.000 | 8,2% | 4,2% | 7,2% |
| Cima1 | 200 | -5,1% | -9,9% | 4,3% |

Os controles ficaram mistos. Com 200 bolinhas, o JS teve piora mediana por par de 8,3% na Maratona e 5,1% em Cima1. Com 1.000, teve ganho mediano nas duas. A comparação por par pode apontar outra direção que a razão entre as medianas de cada versão, como na Maratona com 200.

As 160 corridas preservaram a assinatura nos oito cenários. [Tempos, ordem, carga e assinaturas de cada corrida](medidas-partes.jsonl)

## O ramo do pino e o V8

O JS inicializa `semGiro` na bolinha e `toquesNoPino` no mundo. A reação ao pino roda numa função própria. Assim, uma desotimização da escrita de `semGiro` pode voltar ao interpretador só nessa função.

Em uma corrida rastreada por versão, o rascunho antigo registrou 42 bailouts em `passo`, incluindo dois `wrong map` na escrita de `semGiro`. A combinação nova registrou 33 em `passo` e 12 na função do pino, incluindo um `wrong map` nessa escrita. Ainda houve bailouts em `passo`, inclusive na consulta aos buracos. As contagens incluem transições de OSR. [Offsets e motivos](rastreio-partes.json)

No A/B direto entre o rascunho original e a combinação revisada, mantive o mesmo WASM. No Funil com pinos com 1.000 bolinhas, o p99 melhorou nos cinco pares da CPU 20 e a mediana caiu de 53,57 para 50,39 ms. A mediana do pico subiu de 153,93 para 175,42 ms. [Cinco pares e suas assinaturas](pinos-antes-e-depois.json)

## Física e ABI

As três variantes passaram nas 43 referências de física. Os quatro arquivos são byte a byte os de `bancada-2.7` (`d7d9966`). Comparam as assinaturas e os resumos intermediários de posição, rotação, velocidade, eventos e queda. [Saída dos conferidores](referencias-partes.txt)

Cada variante também reproduziu 14 snapshots do mundo Rapier, sete por pista, nos dois funis com 1.000 bolinhas. [Hashes dos snapshots](snapshots-partes.txt)

O commit JS acrescenta ao arquivo medido apenas a anotação com o resultado dos cinco pares do Funil com pinos. O recibo da medição guarda o SHA-256 do arquivo antes dessa anotação.

O pacote Rapier tem a mesma cola JS, com um aviso de licença e o blob novo. Os 22 imports e 434 exports do WASM coincidem. O SHA-256 do WASM v2.7 é `17b4bbcbeaea3908df5d4ac39cd287d7e37f2587838ca39ff58a799cc875cfe3`. O WASM recompilado é o `22f46fa26175526d74fb052d3fae4a67b291ed42638a678582ee5b5d8f683fa8` do spike original, com [receita de compilação](README.md#reprodução).

## Como reproduzir

Exporte cada versão localmente a partir de `spike/funis-2` e use os comandos abaixo. O procedimento serve para uma rodada com a CPU 20 reservada e a carga registrada em `~/liderancas/carga.tsv`.

```bash
ensaio=$(mktemp -d)
mkdir -p "$ensaio"/{base,js,rapier,ambos,antigo}
git archive 0741412 | tar -x -C "$ensaio/base"
git archive pr/funis-js | tar -x -C "$ensaio/js"
git archive pr/funis-rapier | tar -x -C "$ensaio/rapier"
git archive pr/funis-rapier | tar -x -C "$ensaio/ambos"
git archive 938af14 | tar -x -C "$ensaio/antigo"
cp "$ensaio/js/fisica.js" "$ensaio/ambos/fisica.js"

taskset -c 24-27 node bancada/spike-funis/medir-partes.mjs \
  "$ensaio"/{base,js,rapier,ambos} > "$ensaio/medidas.jsonl"
taskset -c 24-27 node bancada/ab.mjs "$ensaio/antigo" "$ensaio/ambos" \
  20 funil-com-pinos 1000 30 5 > "$ensaio/pinos-antes-e-depois.txt"

for v in js rapier ambos; do
  for ref in '' -extra -estresse -queda; do
    taskset -c 24-27 node bancada/conferir.mjs comparar "$ensaio/$v" \
      "bancada/referencia-d2f2987${ref}.json"
  done
done
for v in js rapier ambos; do
  for pista in funis funil-com-pinos; do
    taskset -c 24-27 node bancada/spike-funis/snapshots.mjs "$ensaio/base" "$ensaio/$v" "$pista"
  done
done

for v in antigo ambos; do
  taskset -c 24-27 node --trace-deopt --trace-opt --trace-file-names \
    bancada/bench.mjs "$ensaio/$v" funil-com-pinos 1000 30 > "$ensaio/$v.v8.txt" 2>&1
  taskset -c 24-27 node --no-lazy --print-bytecode --print-bytecode-filter=passo \
    --input-type=module -e 'await import(process.argv[1])' \
    "file://$ensaio/$v/fisica.js" > "$ensaio/$v.passo.txt"
done
taskset -c 24-27 node --no-lazy --print-bytecode --print-bytecode-filter=escorregarEmPinoDoFunil \
  --input-type=module -e 'await import(process.argv[1])' \
  "file://$ensaio/ambos/fisica.js" > "$ensaio/ambos.pino.txt"
taskset -c 24-27 node bancada/spike-funis/conferir-encaixes.mjs
```

Se uma sessão terminar no meio da matriz, use os mesmos diretórios e acrescente `--retomar "$ensaio/medidas.jsonl"` ao comando de medição. Redirecione a saída com `>>` para o recibo existente. Só as rodadas com as quatro tomadas gravadas são reaproveitadas.
