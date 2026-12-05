# A8 · A queda de Tudo Caro em DPR 1 ainda passa de 16,7 ms

**1 de 18 confirmado acima do ruído.** Tudo Caro inteira, com 1.000 bolinhas e queda, deu 21,9 ms de p95 na principal em DPR 1. O DPR 2 também ficou acima em 6/6 pares, com margem insuficiente no controle A/A. Os topos dos postes respondem pela maior parte individual do desenho nos três cenários mais lentos.

## Os 18 cenários em janela

`cima4` é a Maratona. O p95 na tabela mede a principal. Cada célula A/A lista o lado A seguido do lado B na mesma repetição. Os dois lados executam `96ccda2`.

| Cenário | p95 dos seis pares A/A (ms) | Mediana | Δ A/A med. / máx. | Pares acima | Veredito |
| --- | --- | ---: | ---: | ---: | --- |
| `tudo-caro/1000/3d/1/toda/queda` | 21,2/21,7 · 22,2/22,5 · 33,7/20,9 · 25,4/19,6 · 21,2/25,0 · 20,1/24,4 | 21,9 | 4,1 / 12,8 | 6/6 | **Real** |
| `tudo-caro/1000/3d/2/toda/queda` | 21,1/21,8 · 20,9/19,7 · 28,3/21,4 · 35,9/20,8 · 20,1/24,3 · 17,2/128,8 | 21,2 | 5,6 / 111,6 | 6/6 | Ruído / sem excesso confirmado |
| `tudo-caro/1000/3d/2/toda/normal` | 16,5/15,7 · 18,2/18,2 · 19,1/29,1 · 19,3/19,3 · 21,5/16,7 · 15,0/15,4 | 18,2 | 0,6 / 10,0 | 3/6 | Ruído / sem excesso confirmado |
| `tudo-caro/1000/3d/1/toda/normal` | 13,6/16,6 · 17,5/20,6 · 15,7/22,8 · 14,2/13,9 · 16,8/18,3 · 14,7/14,3 | 16,2 | 2,3 / 7,1 | 2/6 | Ruído / sem excesso confirmado |
| `cima4/1000/3d/1/toda/queda` | 12,9/14,7 · 14,5/13,7 · 14,8/12,6 · 12,7/15,1 · 15,6/11,5 · 15,0/11,2 | 14,1 | 2,3 / 4,1 | 0/6 | Ruído / sem excesso confirmado |
| `tudo-caro/200/3d/1/toda/queda` | 11,0/11,8 · 15,5/14,5 · 14,0/14,5 · 11,9/14,8 · 12,3/13,6 · 11,2/11,3 | 13,0 | 0,9 / 2,9 | 0/6 | Ruído / sem excesso confirmado |
| `cima4/200/3d/1/toda/queda` | 13,8/11,7 · 10,6/11,6 · 13,9/16,7 · 10,6/13,2 · 11,1/11,3 · 14,5/15,2 | 12,5 | 1,6 / 2,8 | 0/6 | Ruído / sem excesso confirmado |
| `cima4/200/3d/2/toda/queda` | 16,0/7,7 · 12,8/10,7 · 19,0/9,2 · 12,0/12,9 · 10,9/13,1 · 8,4/12,7 | 12,4 | 3,2 / 9,8 | 0/6 | Ruído / sem excesso confirmado |
| `cima4/1000/3d/2/toda/queda` | 11,1/14,8 · 13,0/11,4 · 13,5/11,6 · 10,9/11,3 · 11,0/10,9 · 15,1/11,5 | 11,4 | 1,8 / 3,7 | 0/6 | Ruído / sem excesso confirmado |
| `tudo-caro/200/3d/2/toda/queda` | 10,1/14,0 · 10,2/15,0 · 12,1/9,5 · 10,2/9,5 · 10,3/10,4 · 10,1/8,6 | 10,2 | 2,1 / 4,8 | 0/6 | Ruído / sem excesso confirmado |
| `tudo-caro/1000/3d/1/zoom/normal` | 7,2/7,3 · 8,3/9,8 · 8,7/9,7 · 8,2/7,7 · 8,7/7,9 · 7,1/8,7 | 8,2 | 0,9 / 1,6 | 0/6 | Ruído / sem excesso confirmado |
| `cima1/1000/3d/1/zoom/normal` | 9,2/10,1 · 8,2/7,9 · 7,3/7,9 · 7,6/8,0 · 8,9/8,2 · 8,1/10,3 | 8,2 | 0,6 / 2,2 | 0/6 | Ruído / sem excesso confirmado |
| `tudo-caro/200/3d/2/toda/normal` | 7,9/7,2 · 5,8/6,1 · 8,1/7,4 · 8,2/6,8 · 5,7/5,4 · 9,0/12,7 | 7,3 | 0,7 / 3,7 | 0/6 | Ruído / sem excesso confirmado |
| `tudo-caro/200/3d/1/toda/normal` | 5,2/7,4 · 7,1/5,5 · 12,3/8,3 · 11,2/9,7 · 6,1/6,2 · 5,6/5,3 | 6,6 | 1,5 / 4,0 | 0/6 | Ruído / sem excesso confirmado |
| `cima1/1000/3d/2/zoom/queda` | 7,9/6,4 · 6,5/6,8 · 8,0/6,1 · 5,7/7,5 · 6,1/6,8 · 5,3/6,6 | 6,5 | 1,4 / 1,9 | 0/6 | Ruído / sem excesso confirmado |
| `cima1/1000/3d/2/toda/queda` | 7,6/5,4 · 6,8/6,3 · 7,7/8,4 · 5,9/6,0 · 6,5/5,7 · 5,6/5,8 | 6,1 | 0,6 / 2,2 | 0/6 | Ruído / sem excesso confirmado |
| `cima4/1000/3d/2/zoom/normal` | 5,9/7,2 · 4,1/6,1 · 5,2/5,8 · 5,5/5,5 · 5,6/4,6 · 5,0/5,6 | 5,5 | 0,8 / 2,0 | 0/6 | Ruído / sem excesso confirmado |
| `cima4/1000/3d/2/perto/normal` | 5,3/4,9 · 5,3/5,5 · 4,9/6,3 · 5,4/5,0 · 4,9/6,4 · 6,4/5,4 | 5,4 | 0,7 / 1,5 | 0/6 | Ruído / sem excesso confirmado |

O caso com queda em DPR 2 merece acompanhamento. O p95 variou de 17,2 a 128,8 ms com o mesmo SHA. A mediana de 21,2 ms excede o limite em 4,5 ms, ante 5,6 ms de variação A/A típica. A tomada de 128,8 ms ficou fora do lote instrumentado. Sem queda em DPR 2, apenas 3/6 pares ficaram inteiramente acima do limite.

O estado inicial, a pose, as peças, os cortes, as vivas e a assinatura final coincidiram com a F31 nos 18 IDs. O load de um minuto nas tomadas da A8 foi de 2,17 a 4,80. Na F31, os lotes da candidata cobriram 11,11 a 34,60. As afinidades também mudaram. A influência de cada diferença de ambiente ficou em aberto.

## Topos dos postes dominam a chamada de desenho

Nos três casos, Tudo Caro está inteira em 3D com 1.000 bolinhas. As faixas abaixo mostram as duas medianas dos seis quadros mais lentos na principal. Tempos em ms.

| Cena | Topos | Bolinhas / sombra de contato | Pintor dos canhões | CPU do desenho / relógio | Raster no processo GPU | Comandos no processo GPU |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| DPR 1, queda | 7,0 | 1,8–2,0 / 0,6–0,7 | 1,5–1,8 | 19,6–20,8 / 20,1 | 7,7–7,8 | 20,1–22,1 |
| DPR 2, queda | 6,9–7,7 | 1,7–2,1 / 0,7–0,8 | 1,6–1,8 | 17,4–17,6 / 17,9–18,5 | 9,6–10,4 | 19,3–20,0 |
| DPR 2, sem queda | 6,1–7,3 | 1,4–2,4 / 0,6–0,8 | 2,1 | 12,9–15,2 / 13,1–15,4 | 5,1–7,8 | 14,9–16,5 |

- **Principal.** `drawImage` lidera as amostras do Profiler em todas as tomadas. A passagem de topos consulta 2.070 postes no recorte de Tudo Caro. A principal esteve ocupada durante quase toda a chamada de desenho nos seis quadros da cauda. Placar e DOM tiveram custo pequeno.
- **Queda.** Em DPR 1, os quatro cortes caíram entre os seis quadros mais lentos nas duas tomadas. Cada um gerou um ladrilho. A seleção da plataforma ocupou 1,6–2,0 ms por corte e as paredes chegaram a 3,1 ms. O primeiro quadro gastou 7,0–9,4 ms preparando o efeito de queda. O segundo DPR mostrou o mesmo pico inicial, de 7,4–7,8 ms, e até dois ladrilhos no corte.
- **Raster e GPU.** Na queda de DPR 1, a mediana dos comandos no processo GPU durante o desenho foi de 18,0 ms em ambas as tomadas. Depois do desenho, ficou em 1,7–1,9 ms. Raster workers registraram mediana de 0,0 ms. A composição ficou perto de 0,2 ms. A principal e o processo GPU trabalham em paralelo. A análise localiza trabalho nas chamadas Canvas 2D, no raster e na submissão, com a execução por passe no hardware ainda em aberto.
- **Turbos e leitura.** No quadro 29 da queda em DPR 1, a geração de 17 fases levou 1,2 ms na tomada em que a fase apareceu entre as sete maiores partes. Os seis traces registraram zero eventos de leitura de pixels pela família monitorada. Os blurs da queda já estão em superfícies próprias. `willReadFrequently` merece teste dirigido em uma superfície com leitura recorrente medida.

## Três protótipos descartáveis com a mesma imagem na amostra

- **Topos** (`be5f182`). Guarda a projeção e o teste de recorte dos postes em uma pose fixa. Reaplica o tremor com o cálculo de origem e conserva a ordem e as imagens do Canvas. O protótipo economiza preparo em JavaScript. A quantidade de cópias dos topos continua a mesma.
- **Queda** (`74ed33f`). Indexa pisos e paredes por bloco na primeira consulta. O preparo do caminho e o apagamento da sombra consultam os mesmos índices, na ordem original. A cobertura do blur e os traços continuam com os mesmos parâmetros.
- **Canhões** (`42cdef8`). Reaproveita as cores e os `Path2D` de cada fatia do corpo, pela geometria original. Mantém a ordem de `fill` e `stroke`, a porta, o clarão e o desenho das bolinhas dentro da boca.

Cada candidato igualou `96ccda2` nos 294 quadros comparados em headless, com 42 quadros por cenário. Foram sete cenas incluindo zoom, arrasto, tremor, cortes, dois DPRs e Maratona. A combinação `spike/restantes` (`8ed7e40`) repetiu os mesmos 294 hashes. A prova usa o relógio fixado da F31. Para uma proposta upstream, falta validar a transição de ladrilhos com o orçamento de tempo de produção e comparar diretamente com `0741412`.

No A/B em janela, cada repetição teve dois controles `96ccda2` e os três candidatos isolados. A ordem rodou entre as seis repetições. Cada célula de candidato mostra o p95 mediano e, entre parênteses, a mediana dos seis deltas contra a média dos dois controles da própria repetição. Valores negativos favorecem o candidato. Tempos em ms.

| Tudo Caro, 1.000, 3D, toda | Controle p95 | Δ A/A máx. | Topos | Queda | Canhões |
| --- | ---: | ---: | ---: | ---: | ---: |
| DPR 1, queda | 21,1 | 3,8 | 21,3 (+0,6) | 19,7 (−1,5) | 23,2 (+1,4) |
| DPR 2, queda | 19,5 | 9,2 | 23,5 (+3,9) | 18,6 (−1,6) | 17,2 (−1,0) |
| DPR 2, sem queda | 15,1 | 4,7 | 15,9 (+1,2) | 14,2 (−0,3) | 12,6 (−2,1) |

**Nenhum ganho confirmado acima do A/A.** O módulo de cada delta mediano ficou abaixo do maior Δ A/A correspondente. O melhor sinal no caso real veio da queda, com cinco reduções de pelo menos 1 ms em seis pares e mediana de 1,5 ms. O maior Δ A/A foi de 3,8 ms. Nesse caso, o p95 do rAF do índice da queda foi a 33,3 ms, frente a 25,0 ms do controle, com sinais mistos nas repetições. Em DPR 2 sem queda, o sinal nos canhões teve três reduções e três aumentos na principal. O cache de projeção dos postes manteve as chamadas de cópia e teve deltas medianos desfavoráveis nos três cenários.

## Próximos PRs recomendados

1. **Topos e raster com câmera fixa.** Medir primeiro quantos topos tocam pixels que mudam. Prototipar atualização por retângulos alinhados a pixels físicos, com o fundo opaco e todas as camadas afetadas recompostas na mesma ordem. O dano precisa incluir as regiões antigas e novas de bolinhas, tremores, fades, turbos e demais peças animadas. Num gesto de câmera, pintar o quadro completo pelo caminho atual. A antiga camada transparente agrupada da A2b mudou até um nível por canal, o que descarta essa composição como proposta. Fonte local `aud/desenho-v2:bancada/auditoria/desenho.md`, A2-45.
2. **Ladrilhos após o corte.** Guardar a seleção espacial estável por ladrilho e aplicar o conjunto de blocos caídos sobre essa lista na mesma ordem. Medir os quatro cortes em separado, com controles de câmera e zoom. Para reduzir raster, testar atualização só na região que mudou, com a folga do blur e a origem do recorte preservadas. O caminho do piso, a sombra e o fallback precisam produzir os mesmos pixels inclusive durante a transição.

## Como foi medido

- **Seleção.** Os [18 IDs](cenarios.txt) vêm da coluna da candidata na matriz F31 em `96ccda2:bancada/janela/f31/matriz.md`. A F31 combinou `59818f9` nos casos sem zoom 3D e `8078318` no zoom 3D. A A8 usa `96ccda2` em todos os cenários, a revisão final de `otimizado-2.7`.
- **Controle A/A.** Seis tomadas de `96ccda2` em cada lado, com início de cada par alternado ao longo das repetições e dos cenários. Cada tomada tem 12 quadros de aquecimento e 30 medidos. O p95 é a 29ª amostra na ordem crescente. A principal soma aplicação do replay, preparação do corte e chamada de desenho. rAF acima de 20 ms indica um intervalo alongado segundo a convenção da A7.
- **Regra da A8.** Real quando os dois lados passam de 16,7 ms, a 0,1 ms de precisão, em pelo menos cinco dos seis pares e a mediana geral descontada da mediana das diferenças absolutas A/A ainda passa de 16,7 ms. A coluna de ruído mostra também a maior diferença observada. «Ruído / sem excesso confirmado» é o resultado desse critério nesta sessão. A regra quantifica a repetição no surge e serve para priorizar investigação.
- **Ambiente.** Surge, Chromium 157.0.8103.38, Node 26.13.1 e NVIDIA RTX 4090 Laptop via ANGLE/Vulkan. Chromium nas CPUs 4–11, `MemoryMax=4294967296` bytes confirmado por `systemctl --user show`, Node na CPU 2. Xvfb 2.800 × 1.800 × 24, viewport 1.280 × 720 CSS, DPR por cenário. A carga foi registrada sob `~/liderancas/carga.tsv.lock`. A A8 reproduz o replay, as câmeras e o agendador sintético de queda da F31. O ensaio se restringe ao editor público.
- **Horários.** 05/12/2026, horário de Brasília. A/A às 06h48–06h56, perfis às 06h57 e A/B às 07h00–07h03. O load no A/B ficou entre 3,49 e 4,72.
- **Perfis.** Tomadas próprias com CDP Profiler a 500 µs, Tracing e cronômetros exclusivos no código servido em memória. A tabela de partes usa a mediana de cada etapa nos seis quadros mais lentos na principal, por tomada. Raster do compositor, raster executado no processo GPU, comandos desse processo e composição são ocupações das janelas de rAF. As filas se sobrepõem e podem carregar trabalho de quadros anteriores. Os traces confirmam swap Skia e zero composição por software. O tempo do processo GPU inclui chamadas do driver e submissão. A duração de execução no hardware por passe do jogo ficou fora do alcance do trace.
- **Pixels.** A prova lê RGBA do canvas com relógio fixado, calcula SHA-256 por quadro e compara hashes, fases dos turbos e assinaturas. O p95 e a cadência vêm das tomadas em janela sem essa leitura.

## Reprodução

Execute na raiz de `aud/restantes`. O Playwright é o pacote local e os jogos são servidos dos objetos Git. As requisições do Chromium ficam no localhost da bancada.

```bash
export PLAYWRIGHT_MODULE=/caminho/do/node_modules/playwright
pasta="$PWD/bancada/janela/a8"
saida=$(mktemp -d)
"$pasta/rodar.sh" --saida "$saida/aa" --lista "$pasta/cenarios.txt" \
  --repeticoes 6 --quadros 30 > "$saida/aa.jsonl"
python3 "$pasta/resumir.py" aa "$saida/aa.jsonl"
python3 "$pasta/resumir.py" reais "$saida/aa.jsonl" > "$saida/reais.txt"
python3 "$pasta/resumir.py" topo "$saida/aa.jsonl" > "$saida/topo.txt"
"$pasta/rodar.sh" --saida "$saida/cdp" --lista "$saida/topo.txt" \
  --lados alvo --repeticoes 2 --quadros 30 --perfil > "$saida/perfis.jsonl"
python3 "$pasta/resumir.py" perfis "$saida/perfis.jsonl" --pasta-cdp "$saida/cdp"

variantes=(--alvo 42cdef8 --variante postes=be5f182 --variante queda=74ed33f)
"$pasta/rodar.sh" --saida "$saida/ab" --lista "$saida/topo.txt" \
  --antiga 96ccda2 "${variantes[@]}" --repetir-cenario --repeticoes 6 --quadros 30 > "$saida/ab.jsonl"
python3 "$pasta/resumir.py" ab "$saida/ab.jsonl"
"$pasta/rodar.sh" --saida "$saida/pixels" --lista "$pasta/cenarios-pixels.txt" \
  "${variantes[@]}" --repeticoes 1 --quadros 42 --headless --prova > "$saida/pixels.jsonl"
"$pasta/rodar.sh" --saida "$saida/pixels-juntos" --lista "$pasta/cenarios-pixels.txt" \
  --alvo 8ed7e40 --repeticoes 1 --quadros 42 --headless --prova > "$saida/pixels-juntos.jsonl"
```

Os [108 pares A/A](aa.jsonl.gz) e as [90 tomadas A/B e A/A](ab.jsonl.gz) incluem todos os quadros medidos, a carga e as revisões. Os [perfis por quadro](perfis.jsonl.gz) e o [resumo do CDP](perfis-cdp-resumo.jsonl.gz) ficam junto dos hashes dos [candidatos isolados](pixels.jsonl.gz) e [combinados](pixels-juntos.jsonl.gz). Os seis traces integrais estão na [evidência local do surge](/home/raiomarco/liderancas/evidencias/gude-a8-20261205/traces-cdp.tar).
