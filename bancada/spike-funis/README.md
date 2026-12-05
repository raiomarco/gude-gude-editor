# Spike 10 · Funis com pinos

O [Spike 10b](partes.md) mede os dois cortes deste rascunho separadamente, na v2.7 pura.

O custo que sobrou na v2.7 otimizada vem principalmente dos pares que o Rapier guarda para a fila na boca. Várias centenas de bolinhas ficam na mesma posição, com grupo de colisão zero. O Rapier registra os pares cujas caixas se encostam, rejeita o contato pelo grupo e conserva os pares para o próximo passo.

## Perfil no surge, 1.000 bolinhas

Node 26.13.1, CPU 20, semente 123456789, 1.800 passos após a largada. A base é `otimizado-2.7` em `40fba21`. Os percentuais próprios atribuem cada amostra a uma única função. A coluna inclusiva do pipeline acompanha a pilha de chamadas, incluindo WASM e cola dentro dele.

| Pista | JS da física | Cola JS do Rapier | WASM | GC | Pipeline inclusivo |
| --- | ---: | ---: | ---: | ---: | ---: |
| Funis | 30,09% | 1,68% | 67,69% | 0,54% | 65,59% |
| Funil com pinos | 21,86% | 1,72% | 75,70% | 0,72% | 74,20% |

O tempo próprio de `passo` foi 22,15% e 16,47%. Em Funis, `indiceDaCelula` marcou 1,38%, `ligarPecasPerto` 0,85%, `empurraoDasParedes` 0,70% e `bolinhasPertoDaBoca` 0,23%. No Funil com pinos, `empurraoDasParedes` marcou 0,99%, `indiceDaCelula` 0,62%, `paredeEncostada` 0,41% e `bolinhasPertoDaBoca` 0,26%. A verificação inline da vaga e a closure sorteada fazem parte do custo do laço e das funções anônimas. `marcarEncostadasNoFunil` fica inativa com os ajustes padrão. O pacote original distribui o WASM sem nomes para as funções internas.

A sonda separa tempo de parede, CPU da thread principal e CPU do pipeline. A leitura dos pares ocorre depois do cronômetro. A identificação de pinos usa os 558 postes do Funis e os três do Funil com pinos. “Contatos em pinos” soma os pontos dos manifolds retornados pelo Rapier. “Pares do cano” inclui quem entrou no passo anterior e ainda tinha grupo zero durante o pipeline.

| Pista e passo | No cano | Esperando | Pares candidatos | Pares com alguém no cano | Pares entre dois tubos | Contatos em pinos |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Funis, 1.466 | 446 | 420 | 89.604 | 88.842 | 87.993 | 1 |
| Funis, 1.540 | 372 | 366 | 68.693 | 67.898 | 67.161 | 1 |
| Funil com pinos, 600 | 176 | 39 | 2.475 | 1.304 | 991 | 1 |
| Funil com pinos, 900 | 528 | 409 | 86.766 | 86.574 | 84.885 | 0 |

Em cada passo da tabela, os primeiros 64 pares do cano consultados retornaram zero pontos de contato. A sonda registrou 106,34 tentativas de saída por passo em Funis e 114,81 no Funil com pinos, em média nos 30 s desta v2.7. A auditoria A1 usou outro recorte e registrou 152,33 no Funil com pinos. A duração de uma etapa depende de quantas bolinhas chegam juntas à saída.

Na base otimizada, o primeiro passo de Funis levou 251,92 ms de parede e 60,89 ms de CPU da thread, com o cano vazio. O pipeline ocupou 24,21 ms de CPU nesse passo. No passo 539 do Funil com pinos, a sonda mediu 305,50 ms de parede e 12,90 ms de CPU. A diferença mostra quanto o máximo de parede pode oscilar mesmo fora dos pulsos de processamento da fila.

## O pico histórico de 740 ms

O [log M2](../m2-surge-2026-12-03.jsonl.gz) registra 739,64 ms na v2.0 e a assinatura `031e8125` ao final dos 30 s. Ele guarda apenas o máximo da corrida. Repeti `6e572f1` com a mesma assinatura e registrei cada passo:

| Passo da v2.0 | Parede | CPU da thread | Pipeline (parede / CPU) | GC | No cano / esperando |
| --- | ---: | ---: | ---: | ---: | ---: |
| 749 | 741,60 ms | 644,87 ms | 7,50 / 7,31 ms | 3,23 ms | 1 / 0 |
| 781 | 827,11 ms | 693,75 ms | 7,55 / 7,23 ms | 0,98 ms | 0 / 0 |
| 1.460 | 1.089,60 ms | 824,04 ms | 36,62 / 34,04 ms | 14,29 ms | 431 / 397 |
| 1.480 | 386,87 ms | 103,18 ms | 293,43 / 70,56 ms | 0,56 ms | 412 / 391 |

No passo 749, 660 ms de amostras caíram no próprio `passo`. Em todo o perfil dessa corrida, 85,0% dos registros de linha de `passo` caíram entre 872 e 876, no laço de pinos de todos os funis para cada bolinha no chão. A v2.0 e a otimizada-2.0 ainda faziam essa varredura global. Os picos de 749 e 781 reproduzem o tamanho do soluço histórico com fila ausente. A série também mostra os picos distintos com a fila cheia no Rapier e a diferença entre tempo de parede e CPU. O M2 não identifica o passo original.

Um rastreio separado do V8 confirmou desotimizações do TurboFan nos dois passos. No 749, o offset 8495 aponta para a leitura de `b.semGiro.pino` e o motivo registrado foi `not a JavaScript object`. No 781, o offset 8599 aponta para `sim.toquesNoPino` e o motivo foi `wrong map`. O V8 voltou a otimizar `passo` enquanto ele percorria o laço. Esse rastreio identifica o ramo. Com as flags de rastreio ligadas nas CPUs 24–27, os dois passos duraram 49,46 e 63,86 ms. A série da CPU 20 mede o pico de parede e o tempo de CPU.

## Cortes e invariantes

- A grade JS guarda bacias, buracos e pinos nas células que podem alcançá-los. A sequência dos pinos em cada célula segue a ordem antiga de funil e de pino. Os testes de distância e as regras de giro continuam no mesmo ponto do passo.
- A primeira tentativa da boca continua fixando os membros da lista naquele instante. O índice acompanha as posições ao longo do laço, inclusive a mistura de posições do passo anterior com as que já foram atualizadas. As coordenadas da lista continuam sendo lidas ao vivo, e só quem sai por aquela boca entra na lista já fixada.
- O sorteio da boca calcula diretamente os mesmos dois números Mulberry32 da tentativa e os outros dois apenas quando a bolinha consegue sair. A entrada no cano também usa a sequência escalar.
- No Rapier 2D 0.22.0 que vem no pacote JS 0.14.0, um par rejeitado por grupo e já limpo dispensa novas consultas aos dois corpos. Mudar o grupo de um deles invalida o cache. O grafo mantém as mesmas arestas, os mesmos identificadores e a mesma ordem de iteração. Guardar o elo anterior também acelera a remoção e a troca de índice de uma aresta sem caminhar pela lista de cada ponta.
- Os novos campos Rust são auxiliares e ficam fora do snapshot. Os 14 snapshots amostrados nos dois mapas com 1.000 bolinhas, inclusive com a boca cheia, coincidiram byte por byte. Os 22 imports e 434 exports do WASM também coincidiram.

### Variantes descartadas

Desligar o colisor ou o corpo enquanto espera **muda a física**. Em uma sonda de 30 s por variante, a CPU média do pipeline em Funis passou de 8,87 ms para 5,32 ms sem colisor e 5,26 ms sem corpo; no Funil com pinos, de 9,93 ms para 3,10 e 3,21 ms. As assinaturas mudaram nas duas pistas.

| Pista | Base | Sem colisor | Sem corpo |
| --- | --- | --- | --- |
| Funis | `1099f3c9` | `92a5c412` | `780b9dac` |
| Funil com pinos | `794b61f4` | `0dfcb93f` | `47cc44b8` |

Antecipar só o teste de grupos preservou as duas assinaturas na sonda. Os tempos exploratórios oscilaram e essa variante não isolou ganho consistente.

As duas variantes de desligamento chamam `setEnabled(false)` no colisor ou no corpo no primeiro passo de espera e `setEnabled(true)` no mesmo objeto ao sair da boca. A corrida e a sonda usam as mesmas pistas e a mesma semente.

## A/B integrado

05/12/2026 no surge. Cinco pares intercalados por linha, CPU 20, processo novo em cada tomada, semente fixa. Funis e Funil com pinos rodam 30 s (1.800 passos). Os controles Maratona e Cima1 rodam 12 s (720 passos). A tabela mostra as medianas de cada lado, em ms/passo, e a mediana dos máximos de cada corrida. Todas as assinaturas bateram, inclusive entre repetições da base.

| Pista | Bolinhas | Média | p95 | p99 | Pico | Passos > 16,7 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Funis | 200 | 4,59 → 2,22 | 13,20 → 5,50 | 24,64 → 10,20 | 113,35 → 84,78 | 49 → 3 |
| Funis | 1.000 | 19,08 → 12,19 | 44,02 → 25,60 | 78,01 → 41,29 | 173,28 → 135,58 | 688 → 319 |
| Funil com pinos | 200 | 1,52 → 1,32 | 6,38 → 5,39 | 12,58 → 11,05 | 53,08 → 59,67 | 6 → 8 |
| Funil com pinos | 1.000 | 12,38 → 10,55 | 37,84 → 36,12 | 59,47 → 70,82 | 153,14 → 161,47 | 461 → 329 |
| Maratona | 200 | 2,89 → 2,94 | 8,43 → 7,65 | 15,65 → 14,91 | 107,98 → 98,23 | 7 → 7 |
| Maratona | 1.000 | 11,00 → 10,62 | 22,39 → 19,80 | 43,41 → 30,62 | 164,94 → 145,87 | 65 → 49 |
| Cima1 | 200 | 2,76 → 3,13 | 8,22 → 8,75 | 13,63 → 14,91 | 54,82 → 95,27 | 6 → 5 |
| Cima1 | 1.000 | 10,26 → 9,95 | 22,73 → 21,29 | 33,26 → 29,02 | 117,45 → 110,89 | 81 → 79 |

Funis baixou a média em todos os dez pares, com ganho mediano por par de 55,6% em 200 e 35,0% em 1.000. Funil com pinos baixou a média em quatro de cinco pares com 1.000 e em três de cinco pares com 200. A cauda do Funil com pinos ficou mista, com p99 maior em 1.000. Cima1 com 200 subiu na média mediana, e o ganho mediano por par foi −2,7%. Nos controles de 1.000 apareceram máximos isolados de 481,68 ms na Maratona e 537,70 ms na Cima1 na candidata. As tomadas individuais e as cargas estão em [resultados.json](resultados.json).

Em Funis com 1.000, o pico mediano de RSS do processo foi de 316,9 → 303,1 MiB. O [recibo](resultados.json) guarda a tomada de confirmação do rascunho original sobre a v2.7 pura em `a_b_v27_pura`.

## Provas

As 43 referências reproduzidas em cada versão são oito oficiais, nove extras, dez de estresse e dezesseis com queda. O resultado foi `OK: tudo idêntico ao original` para os quatro arquivos, tanto na candidata integrada quanto no port sobre a v2.7. O [recibo](resultados.json) inclui as assinaturas e os 14 hashes dos snapshots. Os [perfis brutos](perfis.tar.gz) incluem os dois alvos na base otimizada e a reprodução da v2.0.

## Reprodução

Use cópias locais de `40fba21`, `6e572f1`, `0741412` e da candidata da bancada. Os quatro JSONs `referencia-d2f2987*.json` de física e os scripts do conferidor são os mesmos de `bancada-2.7@d7d9966`. A v2.7 reutiliza a referência da v2.5, como registra a [bancada da v2.7](../README.md).

```bash
mkdir -p prof
taskset -c 20 node --cpu-prof --cpu-prof-dir=prof --cpu-prof-name=funis.cpuprofile \
  bancada/bench.mjs BASE funis 1000 30
taskset -c 20 node --cpu-prof --cpu-prof-dir=prof --cpu-prof-name=funil-com-pinos.cpuprofile \
  bancada/bench.mjs BASE funil-com-pinos 1000 30
node bancada/top.mjs prof/funis.cpuprofile --passo
node bancada/top.mjs prof/funil-com-pinos.cpuprofile --passo
taskset -c 20 node bancada/spike-funis/sondar.mjs BASE funis 1000 30 1,1466,1532,1540
taskset -c 20 node bancada/spike-funis/sondar.mjs BASE funil-com-pinos 1000 30 1,600,900,1189
taskset -c 20 node --cpu-prof --cpu-prof-dir=prof --cpu-prof-name=funis-v20.cpuprofile \
  bancada/spike-funis/sondar.mjs V20 funis 1000 30 > funis-v20.json
node bancada/spike-funis/picos.mjs funis-v20.json prof/funis-v20.cpuprofile
GUDE_MARCAR_PASSOS=68,749,781 taskset -c 24-27 node --trace-deopt --trace-opt --trace-osr \
  bancada/spike-funis/sondar.mjs V20 funis 1000 14 > v20-v8.txt 2>&1
taskset -c 24-27 node --no-lazy --print-bytecode --print-bytecode-filter=passo \
  --input-type=module -e 'await import(process.argv[1])' file:///caminho/para/V20/fisica.js

taskset -c 24-27 node bancada/spike-funis/snapshots.mjs BASE CANDIDATA funis
taskset -c 24-27 node bancada/spike-funis/snapshots.mjs BASE CANDIDATA funil-com-pinos
for ref in '' -extra -estresse -queda; do
  taskset -c 24-27 node bancada/conferir.mjs comparar CANDIDATA "bancada/referencia-d2f2987${ref}.json"
done
taskset -c 24-27 node bancada/ab.mjs BASE CANDIDATA 20 funil-com-pinos,funis 1000,200 30 5
taskset -c 24-27 node bancada/ab.mjs BASE CANDIDATA 20 cima4,cima1 1000,200 12 5
taskset -c 24-27 node bancada/ab.mjs V27 CANDIDATA_V27 20 funil-com-pinos,funis 1000 30 1
```

A prova por pixels usou Chromium 157.0.8103.38 em software, no passo 900, com 1.000 bolinhas, DPR 1 e 2, visões simples e 3D e câmeras de perto e da pista toda. As sete composições por caso incluem deslocamento e zoom. A bancada comparou 112 imagens na dobradinha otimizada e outras 112 na v2.7 pura. O script antigo lê as pistas extras de `pistas-teste`. Para incluir Funis, foi usado um link temporário de `bancada/pistas-teste/funis.json` para `../pistas-estresse/funis.json`.

```bash
taskset -c 24-27 node bancada/desenho.mjs --base 0741412 --alvo pr/funis \
  --acao pixels --raster software --pistas funis,funil-com-pinos --bolinhas 1000 \
  --cameras toda,perto --modos simples,3d --passos 900 --dpr 1,2
```

Para recompilar o WASM, prepare a toolchain isolada da F1b, com Rust 1.79.0, wasm-bindgen 0.2.92, Node 16.17.0, npm 8.15.0, wasm-pack 0.12.1 e Binaryen 112. Use a tag `v0.14.0` em `112f688` e rode o `npm ci` da raiz, como no guia obtido com `git show exp/rapier-lote:bancada/rapier-build/README.md`. O [script de compilação](compilar-rapier.sh) aplica o [patch Rust](rapier.patch) ao Rapier 0.22.0 do lock local e produz o WASM. O [script de empacotamento](embutir-rapier.mjs) troca o blob no JS original e confere a ABI antes de escrever. O módulo da medição usou o SHA-256 `22f46fa26175526d74fb052d3fae4a67b291ed42638a678582ee5b5d8f683fa8`. Caminhos absolutos da toolchain entram em mensagens do WASM e podem mudar o hash de outra compilação.
