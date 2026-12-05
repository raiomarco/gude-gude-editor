# F35 · A queda de ritmo da F34 não se sustentou com a largada sincronizada

**Resultado no surge, 05/12/2026.** Com largada sincronizada, o ritmo foi de **47,7% para 66,2%** nos cinco pares. O recorte de textura mudou o RGBA. O descarte de cópias inteiras passou em **720/720 quadros** e ficou dentro da variação do A/A.

## Ritmo da Maratona sem queda

Maratona inteira, 1.000 bolinhas, modo 3D e perfil A da F34. A base é `0741412` e a otimizada é `96ccda2`. Todos os ensaios correram na thread principal. As duas cópias da v2.7 usadas em A/A são idênticas.

| Tomada | Ritmo mediano | Variação pareada em pontos percentuais | FPS mediano |
| --- | ---: | --- | ---: |
| F34, 1,5 s | 53,9% → 45,1% | 3/3 quedas | 12,1 → 12,3 |
| F35, 1,5 s, A/B | 52,8% → 49,1% | +5,5 · +8,1 · −20,0 · −7,8 · −6,2 | 12,7 → 11,3 |
| F35, 1,5 s, A/A | 51,2% → 56,0% | +0,8 · +0,1 · +13,3 · +6,8 · +9,3 | 12,2 → 12,9 |
| F35, 4,2 s, A/B sincronizado | 47,7% → 66,2% | +17,9 · +9,5 · +17,9 · +18,9 · +19,1 | 13,2 → 16,2 |
| F35, 4,2 s, A/A sincronizado | 48,6% → 49,8% | +0,9 · −5,9 · +6,7 · −3,5 · −3,9 | 13,9 → 13,5 |

Cada série teve cinco pares em ordem AB, BA, AB, BA, AB, com contextos novos. A F35 repetiu primeiro o roteiro da F34. Na série instrumentada, o clique acionou a largada e a bancada pausou a simulação no mesmo evento. Um callback de animação zerou o acumulador e marcou o início da tomada. Todas as amostras começaram no passo zero.

**Onde o quadro gasta o tempo.** Na janela sincronizada, o p95 de física ficou em **37,5 → 37,2 ms**. O p95 de desenho caiu de **49,0 para 21,1 ms** e o trecho dos topos dos postes caiu de **30,0 para 3,6 ms**. O p95 dos ladrilhos no cenário sem queda ficou em 0,9 ms nos dois lados.

| Amostras CDP na pilha por função | v2.7 | Otimizada |
| --- | ---: | ---: |
| Física, dentro de `passo` | 38,7% | 48,8% |
| Desenho, dentro de `desenharQuadro` | 52,1% | 23,7% |
| Coleta de lixo | 0,3% | 0,3% |

Os percentuais são medianas das cinco tomadas por versão. A amostragem cobre a thread principal, e o tempo atribuído a chamadas do Canvas pode incluir espera síncrona. No A/A sincronizado, a participação do desenho ficou em 52,1% e 51,9%. [Amostras curtas](ritmo.jsonl.gz) · [Amostras sincronizadas](ritmo-perfil.jsonl.gz) · [Perfis do CDP](perfis-cpu.tar.gz).

**Como o teto afeta o ritmo.** Os dois lados mantêm o mesmo passo fixo e o mesmo limite de quatro passos e 25 ms por quadro. O teto foi atingido em 288/288 quadros na base e em 329/345 na otimizada. O número de quadros que fizeram três passos foi de 37/288 para 129/345. Na janela curta, os três pares em que a otimizada perdeu ritmo tiveram p95 de física entre 112,6 e 117,6 ms, contra 33,9 a 36,5 ms na base. Três tomadas do próprio A/A passaram de 84 ms de p95 em um lado.

**Decisão de bancada.** A série curta reproduziu um sinal variável, com perda pareada mediana de 6,2 pontos e uma diferença de 13,3 pontos no A/A. A série sincronizada teve ganho em todos os pares. A redução de desenho dos topos dos postes entrou na integração `59fd0f2`, a partir do trabalho de `c552db2`. O resultado sustenta a correção da bancada, com largada sincronizada e controle A/A.

## Queda de blocos

O tremor reaplica os ladrilhos dentro do `Path2D` do bloco. O fade desenha uma foto própria do bloco com alpha decrescente. O primeiro protótipo encolhe os retângulos de origem e destino com folga para o filtro. O segundo pula somente cópias inteiras fora da caixa da região visível e mantém a chamada original quando há interseção.

O recorte de textura preservou **277/360** quadros no Apocalipse, 200 bolinhas, DPR 1 e 2. Houve 22 diferenças antes do primeiro corte, quando só havia tremor. A assinatura de física foi `a340d5f2` nos dois lados. [Patch do recorte](recorte.patch) · [Prova quadro a quadro](pixel-recorte-apocalipse.jsonl).

O descarte de cópias inteiras preservou **720/720** quadros. Foram 360 quadros do Apocalipse com 200 bolinhas e 360 da Maratona com 1.000. As assinaturas de física coincidiram em `a340d5f2` e `5143a439`, respectivamente. O `conferir.mjs` também repetiu o estado a cada passo por 3 s na Maratona de 1.000 bolinhas, com assinatura `8ec8e629`. [Prova quadro a quadro](pixel-descarte.jsonl) · [Conferidor de física](fisica.log).

### v2.7 com janela, Maratona com 1.000 bolinhas

| Variante | A · p95 do desenho | B · p95 do desenho | A · tremor e fade | B · tremor e fade |
| --- | ---: | ---: | ---: | ---: |
| Recorte da textura | 172,5 → 169,8 ms | 2.587,5 → 2.512,1 ms | 3,1 → 2,6 ms | 131,5 → 164,8 ms |
| Só cópias fora da região visível | 172,5 → 183,9 ms | 2.587,5 → 2.618,5 ms | 3,1 → 2,7 ms | 131,5 → 160,4 ms |
| A/A | 172,5 → 478,6 ms | 2.587,5 → 2.466,6 ms | 3,1 → 3,2 ms | 131,5 → 139,6 ms |

Cada célula é a mediana de três p95. O recorte da textura baixou o desenho total em 1,6% no A e 2,9% no B, com dois pares melhores no A e um no B. O descarte de cópias inteiras aumentou o p95 em 6,6% no A e 1,2% no B. O A/A variou até 336,0 ms no A e 453,4 ms no B. O descarte poupou o trecho do tremor e fade em dois pares do A e custou 18,1 a 47,0 ms a mais nos três pares do B. [Patch de descarte](descarte.patch) · [Amostras da v2.7](queda-original.jsonl.gz).

O roteiro em janela usou a queda simulada da F34, com câmera mostrando a pista inteira e cortes a partir do passo 1. A duração nominal foi 2,5 s, estendida quando necessário para observar dois quadros. As tomadas em software da v2.7 têm poucos quadros e o p95 fica perto do pico. A carga do host variou durante a série. A comparação pareada e o A/A dão a escala dessa variação.

### Otimizada com janela, mesmo cenário

| Variante | A · p95 do desenho | B · p95 do desenho | A · tremor e fade | B · tremor e fade |
| --- | ---: | ---: | ---: | ---: |
| Recorte da textura | 57,2 → 61,7 ms | 479,9 → 466,3 ms | 3,0 → 2,9 ms | 267,8 → 235,7 ms |
| Só cópias fora da região visível | 57,2 → 62,1 ms | 479,9 → 469,9 ms | 3,0 → 3,6 ms | 267,8 → 260,8 ms |
| A/A | 57,2 → 61,0 ms | 479,9 → 485,8 ms | 3,0 → 2,8 ms | 267,8 → 267,3 ms |

No A, os p95 do quadro subiram 7,9% no recorte de textura e 8,6% no descarte. No B, baixaram 2,8% e 2,1%. A maior diferença do A/A foi 14,4 ms no A e 80,0 ms no B, acima dos deltas pareados de ambos os protótipos. [Amostras da otimizada](queda-otimizada.jsonl.gz).

**Destino.** Os dois patches ficaram na bancada do spike. O recorte de textura falhou na prova visual e o descarte de cópias não mostrou ganho acima do controle. A condição para preparar `pr/ladrilhos-queda` não foi atingida.

## Reprodução

Chromium 159.0.8154.6 em 4–11, Node 26.13.1 na CPU 2 e escopo systemd de 4 GiB. Xvfb de 2800 × 1800 × 24, viewport de 1280 × 720 e DPR 1 nas medidas em janela. CDP 4× nos dois perfis. O CDP confirmou Canvas 2D e rasterização acelerados no A com NVIDIA RTX 4090 Laptop, e desabilitados em software no B. As versões e a pista são locais.

A prova headless lê o RGBA inteiro a cada quadro e compara SHA-256, com relógio, fracionamento da física e sequência de câmera idênticos. Cada vista percorre os passos 1–41, além do aquecimento. Os cortes acontecem nos passos 8, 18, 28 e 38. As vistas incluem toda a pista, zoom fracionário, arrasto fracionário e os dois movimentos juntos. O primeiro e o segundo fade têm janela completa no roteiro.

```bash
export F34_TEMP="$(mktemp -d /tmp/gude-f35.XXXXXX)"
pasta=bancada/ritmo-ladrilhos
"$pasta/preparar.sh"
F34_MS=1500 F34_PARES=5 "$pasta/executar.sh" janela \
  "$F34_TEMP/bancada/pc-fraco/rodar.mjs" a ritmo.json > "$F34_TEMP/ritmo.jsonl"
F34_MS=4200 F34_PARES=5 F35_PROFILER=1 F35_SINCRONIZAR=1 F34_ETAPAS=1 \
  "$pasta/executar.sh" janela "$F34_TEMP/bancada/pc-fraco/ritmo.mjs" a ritmo.json \
  > "$F34_TEMP/ritmo-perfil.jsonl"
F34_MS=2500 F34_PARES=3 F34_ETAPAS=1 F34_CONTROLE_COMUM=1 \
  "$pasta/executar.sh" janela "$F34_TEMP/bancada/pc-fraco/rodar.mjs" a,b queda.json \
  > "$F34_TEMP/queda-original.jsonl"
F34_MS=2500 F34_PARES=3 F34_ETAPAS=1 F34_CONTROLE_COMUM=1 F35_BASE=otimizado \
  "$pasta/executar.sh" janela "$F34_TEMP/bancada/pc-fraco/ritmo.mjs" a,b queda-otimizada.json \
  > "$F34_TEMP/queda-otimizada.jsonl"
export F35_WRAPPER="$F34_TEMP/bancada/pc-fraco/chromium.sh"
"$pasta/executar.sh" pixel "$pasta/quadros.mjs" original,original-recorte apocalipse
"$pasta/executar.sh" pixel "$pasta/quadros.mjs" original,original-descarte apocalipse,cima4
taskset -c 2 node bancada/conferir.mjs gravar-extra "$F34_TEMP/versoes/original" \
  "$F34_TEMP/fisica.json" cima4/1000/3/1 --v2
taskset -c 2 node bancada/conferir.mjs comparar "$F34_TEMP/versoes/original-descarte" "$F34_TEMP/fisica.json"
python3 "$pasta/resumir.py" "$F34_TEMP"
```

O primeiro comando headless retorna código 1 devido às diferenças medidas. Os ganchos de medição entram apenas nas respostas do servidor local.
