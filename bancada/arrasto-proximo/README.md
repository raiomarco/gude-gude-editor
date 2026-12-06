# F61 · F56 e caixa geral reduziram o arrasto da pista mista em 11,8%

A combinação reduziu em **11,8%** o tempo do movimento até o Canvas nos perfis B e C. O maior A/A foi 9,1% no B e 7,0% no C. Nas retas, o ganho de ponta a ponta ficou dentro do A/A. A candidata está em `fix/otimizado-arrasto-2` (`c0dfc97`), com a árvore exata medida em `3d8305a`.

A base de desempenho é a otimizada `6e8594b`. A referência de estado, imagem e física é a v2.7 `0741412`. Os ensaios rodam no surge em 06/12/2026, em Chromium com Canvas 2D e rasterização em software.

## O que foi medido

O perfil B usa CPU 4×, janela X11 de 1.280 × 720 e DPR 1. Reproduz 48 movimentos por pista de 200 peças, em dois gestos. A pista de retas e terminais usa a câmera longe. A mista usa a câmera perto, em zoom 0,19. A terceira tomada repete a mista com **Sentido da Pista** ligado, opção desligada por padrão. A trajetória é a da sonda F49. Cada movimento usa o handler real de `pointermove`, o RAF real e o tempo real da aplicação. O evento é sintético e isola a peça arrastada com Shift, sem incluir a fila de entrada do dispositivo.

A divisão do tempo usa as marcas das funções do editor e a trace do Chromium. A janela começa no despacho do movimento. O fim vem da apresentação do primeiro envio durante o desenho do compositor associado ao commit daquele quadro. As fatias de GC e de layout/pintura DOM são retiradas das fases onde ocorrem para evitar contagem dupla. O código do Testar usa ladrilhos. O editor de cima desenha diretamente durante o gesto. Uma análise nova reinicia a espera de 150 ms das camadas, e zooms que fariam a imagem passar de 2.048 px em algum eixo também impedem o uso delas.

`montarPista` refaz encaixes, agrega geometria, resolve portais e caminho, gera avisos, recorta paredes quando habilitado, delimita a pista e acha cruzamentos. `reanalisarRapido` ainda valida o campo do editor e atualiza choques no ar. O painel de opções é escondido durante o arrasto. A atualização dos contadores e da lista DOM de avisos ocorre na análise completa, fora do `pointermove` desta fita. Destaques, avisos no mapa, alças e botões continuam no Canvas.

## Distribuição do tempo no perfil B

Médias de 48 movimentos por cenário. As porcentagens usam o tempo de parede do despacho à apresentação. O trace usa eventos de Skia e do compositor para incluir a rasterização que roda depois do callback do editor. O custo da instrumentação faz parte desta tomada. Os ganhos são medidos à parte, sem trace.

| Fase | Retas longe | Mista perto | Mista perto com setas |
| --- | ---: | ---: | ---: |
| Desenho do editor | 64,03 ms · **58,6%** | 107,91 ms · **64,4%** | 193,53 ms · **73,0%** |
| ↳ Canvas após o RAF, incluído no desenho | 52,64 ms · 48,2% | 84,74 ms · 50,6% | 130,98 ms · 49,4% |
| Análise rápida inteira | 12,30 ms · 11,3% | 29,80 ms · 17,8% | 31,72 ms · 12,0% |
| ↳ `montarPista`, incluída na análise | 11,03 ms · 10,1% | 26,04 ms · 15,5% | 27,07 ms · 10,2% |
| Manipulação do evento, incluindo ímã | 5,85 ms · 5,4% | 4,45 ms · 2,7% | 4,49 ms · 1,7% |
| DOM e UI | 0,96 ms · 0,9% | 1,24 ms · 0,7% | 1,77 ms · 0,7% |
| GC da thread principal | 0,85 ms · 0,8% | 2,41 ms · 1,4% | 3,36 ms · 1,3% |
| Composição ativa e raster de camadas do Chromium | 3,38 ms · 3,1% | 3,20 ms · 1,9% | 3,57 ms · 1,3% |
| Espera pelo RAF e após a thread principal | 8,34 ms · 7,6% | 6,63 ms · 4,0% | 8,79 ms · 3,3% |
| Pós-RAF na thread principal sem fatia identificada | 13,13 ms · 12,0% | 11,31 ms · 6,7% | 15,88 ms · 6,0% |
| Controle do quadro | 0,43 ms · 0,4% | 0,56 ms · 0,3% | 1,96 ms · 0,7% |
| **Tempo médio até apresentar** | **109,27 ms** | **167,51 ms** | **265,07 ms** |
| Mediana até acabar o callback / até apresentar | 30,50 / 100,87 ms | 57,95 / 163,68 ms | 102,40 / 227,67 ms |

A etapa entre o fim do callback e o commit contém o replay do Canvas em Skia. O maior custo observado foi esse desenho em software. A trace identifica esse replay em bloco. A tabela abaixo detalha as etapas dentro do callback, em que os comandos são preparados e emitidos. As etapas podem incluir o custo das próprias marcas.

| Desenho dentro do RAF, em ms | Retas | Mista | Mista com setas |
| --- | ---: | ---: | ---: |
| Fundo e grade | 1,03 | 0,85 | 0,88 |
| Consulta da camada em cache | 0,14 | 0,18 | 0,23 |
| Ladrilhos do Testar | 0 | 0 | 0 |
| Caminhos, emissão do piso e paredes | 2,08 | 10,08 | 11,07 |
| Turbos e peças especiais | 0,43 | 3,42 | 3,90 |
| Conexões | 2,97 | 1,10 | 1,73 |
| Seleção, destaques e controles no Canvas | 3,05 | 3,74 | 5,21 |
| Avisos e terminais | 0,35 | 1,38 | 1,29 |
| Preparação e emissão das setas | 1,37 | 2,42 | **38,25** |

A tabela de análise usa tempos brutos nas marcas JS e inclui GC que tenha ocorrido dentro da função. No quadro geral acima, GC aparece separado. O recorte dos encontros passou pelo atalho de tempo nas duas tomadas mistas.

| Fase da análise, em ms por movimento | Retas | Mista | Mista com setas |
| --- | ---: | ---: | ---: |
| Validação e preparação | 0,08 | 0,26 | 0,10 |
| Pontas e encaixes | 2,04 | 2,34 | 2,45 |
| Geometria e paredes | 4,85 | 7,65 | 7,67 |
| Portais e caminho | 0,17 | 0,30 | 0,22 |
| Avisos da montagem | 0,83 | 1,22 | 1,28 |
| Encontros e recorte | 0,21 | 0,01 | 0,02 |
| Caixa geral e limite do campo | 0,91 | 4,06 | 4,30 |
| Cruzamentos | 2,14 | **12,00** | **11,60** |
| Fecho da montagem e estado de colisões | 1,21 | 1,17 | 1,43 |
| Campo no editor | 0,05 | 0,07 | 0,06 |
| Choques no ar | 0,01 | 2,61 | 3,09 |
| **Análise bruta** | **12,48** | **31,69** | **32,22** |

[Perfil por fase](perfil.jsonl.gz) · [Eventos usados no cálculo](trace.jsonl.gz) · [Resumo de atribuição](perfil-resumo.jsonl)

## Alvos de otimização

1. **Registro e raster do desenho direto.** O chão, as paredes e os postes entram como caminhos compostos e mantêm a ordem entre camadas. O protótipo `1c46d99` retirou subcaminhos fora da vista, com margem para traço e antialiasing. A prova reprovou essa abordagem no recorte e nos choques mesmo com estado igual. Em DPR 1 e custo de 2 ms, 17/20 quadros divergiram em cada um desses dois cenários, inclusive com a F56 somada. Conservar a geometria, a ordem e a forma do caminho entregue ao Canvas é o próximo ponto a isolar antes de testar reaproveitamento de caminhos. [Prova do recorte descartado](recorte-reprovado.jsonl.gz).
2. **Cruzamentos e encaixes.** A F56 evita consultas entre tipos que já abrem encontros, reaproveita interseções de formas paradas e busca pontas por faixa. Foi portada sem conflito para `6e8594b` em `8edf13b`. A ocupação das pontas e a ordem dos erros seguem as da referência.
3. **Caixa geral da pista.** O protótipo `41da18c` usa as caixas que a análise já calculou por bloco e percorre as paredes que sobraram do recorte. Elimina a lista temporária de todos os pontos e a segunda visita à geometria dos blocos. Preserva caixas vazias, extremos e o valor usado para pista sem geometria.
4. **Setas do sentido da pista.** A preparação repassa todos os polígonos e consulta a mesma regra de direção da física quando a opção está ligada. Um futuro cache teria de considerar a prioridade das zonas, seus limites e as células afetadas pela peça movida.
5. **Geometria restante e avisos de choque.** A F49 já guarda as formas do piso e das paredes. Ainda há transformações de peças especiais, agregação de arranjos e alocação de avisos. Os choques usam o intervalo de 120 ms da v2.7. Reutilizar trabalho exigiria invalidar também quando o piso relevante para um canhão muda.

A combinação da F56 e da caixa está em `3d8305a`. A variante de recorte foi revertida em `4b38cc6`. A montagem isolada comparou **280 casos por candidata** contra `6e8594b` com `deepStrictEqual`. Incluiu todos os tipos públicos, pistas vazias, entrada inválida, posições com sinal de zero, cache a quente, encontros ligados e desligados e montagem completa. O único campo fixado nesse oráculo é a duração interna de encontros. [Oráculo](conferir-montagem.mjs).

## Fita determinística F49/F60

O perfil B usa CPU 4× e o C usa CPU 6×. A fita tem cinco pares por candidata, pista e perfil. A1, A2 e a candidata rodam em três iframes e alternam a ordem a cada posição da fita. Cada rodada faz três replays, com mediana por posição. O controle é a média de A1 e A2 por posição. O ganho da série é a mediana dos ganhos pareados das cinco rodadas. A coluna A/A traz o maior desvio mediano entre os controles por rodada. A métrica primária é do evento até a leitura de um pixel que sincroniza o Canvas. O quadro síncrono mede o callback que roda a análise e emite os comandos de desenho. O relógio do editor é controlado pela fita. O cronômetro do ensaio é real.

| Candidata | Perfil e pista | Evento → Canvas | Ganho · A/A · pares melhores | Quadro síncrono · A/A |
| --- | --- | ---: | ---: | ---: |
| `3d8305a` | B · retas | 73,40 → 69,10 ms | 4,1% · 6,8% · 5/5 | 15,3% · 12,1% |
| `3d8305a` | B · mista | 134,10 → 106,70 ms | 11,8% · 9,1% · 5/5 | 20,8% · 11,5% |
| `3d8305a` | C · retas | 70,68 → 65,25 ms | 6,5% · 8,7% · 5/5 | 15,8% · 12,6% |
| `3d8305a` | C · mista | 148,77 → 133,50 ms | 11,8% · 7,0% · 5/5 | 21,4% · 8,5% |
| `41da18c` | B · retas | 58,75 → 57,15 ms | 2,1% · 7,7% · 5/5 | 5,6% · 16,3% |
| `41da18c` | B · mista | 125,78 → 119,20 ms | 4,9% · 11,3% · 5/5 | 8,0% · 13,9% |
| `41da18c` | C · retas | 62,92 → 62,35 ms | 1,7% · 9,0% · 5/5 | 5,6% · 13,9% |
| `41da18c` | C · mista | 135,35 → 132,20 ms | 3,6% · 11,3% · 5/5 | 7,6% · 13,8% |
| `8edf13b` | B · retas | 56,23 → 52,90 ms | 5,5% · 10,9% · 5/5 | 11,8% · 16,1% |
| `8edf13b` | B · mista | 107,20 → 98,75 ms | 8,6% · 8,6% · 5/5 | 17,4% · 11,8% |
| `8edf13b` | C · retas | 70,28 → 69,30 ms | 4,9% · 7,6% · 5/5 | 6,2% · 12,4% |
| `8edf13b` | C · mista | 151,57 → 137,70 ms | 10,4% · 6,7% · 5/5 | 19,1% · 10,6% |

A carga de um minuto na hora de registrar cada rodada foi de 12,9 a 40,3. [Cinco pares e controles A/A](pares.jsonl.gz).

A combinação passou o maior A/A no tempo de ponta a ponta da mista nos dois perfis, com 5/5 pares positivos em cada um. Nas retas, superou o A/A no callback síncrono nos dois perfis. O efeito no tempo total das retas ficou dentro do ruído.

A F56 isolada passou o A/A da mista C. Na mista B, o ganho de ponta a ponta foi de 8,606% e o maior A/A de 8,634%. A caixa isolada ficou dentro do A/A nas quatro combinações. A diferença entre os valores absolutos nas colunas de tempo pode produzir uma porcentagem diferente do ganho pareado, que é calculado por posição e depois por rodada.

## Provas de estado, RGBA e física

A prova da F50 usa a mesma ordem de movimentos na v2.7 e nas candidatas. Compara o rascunho, a câmera, a seleção, a análise, o código e os textos dos painéis a cada quadro de entrada, com `assert.deepEqual`, e calcula SHA-256 do RGBA bruto em DPR 1 e 2. Os custos de 2 e 9 ms exercitam os dois lados do limiar de 8 ms de encontros. As pistas cobrem retas, peças mistas e setas, recorte de paredes, choques de canhão, campo, mudança de largura e erros de sobreposição. O controle A/A usa duas execuções separadas de `0741412`.

| Configuração | F56 | Caixa | F56 + caixa | A/A v2.7 |
| --- | ---: | ---: | ---: | ---: |
| DPR 1, 2 ms | 140/140 | 140/140 | 140/140 | 140/140 |
| DPR 1, 9 ms | 140/140 | 140/140 | 140/140 | 140/140 |
| DPR 2, 2 ms | 140/140 | 140/140 | 140/140 | 140/140 |
| DPR 2, 9 ms | 140/140 | 140/140 | 140/140 | 140/140 |
| **Total** | **560/560** | **560/560** | **560/560** | **560/560** |

A prova de física clica em **Testar** após o arrasto e depois em **Largar**. Usa o Testar padrão, com o Worker opcional desligado. Compara o hash dos 361 estados, do passo 0 ao 360, com 200 bolinhas. Cada estado inclui posições, velocidades, rotações e a assinatura da simulação.

As três candidatas e o A/A tiveram a mesma assinatura final `9a30f086` e o mesmo SHA-256 dos estados, `458291094942800393f869843413a4d686c959b7f113de4c7db983f0279b096e`. A prova RGBA na RTX segue pendente. [Paridade quadro a quadro e física](paridade.jsonl.gz).

## Reprodução

O roteiro reaproveita as adaptações da F56 sobre F49 e F50. O Chromium 159.0.8154.6 roda nas CPUs 20–27, com a thread principal do renderizador fixada na CPU 20 na fita e no perfil. Node 26.13.1 e Xvfb usam a CPU 28. O Chromium fica num escopo systemd com limite de 4 GiB. Cada unidade registra e remove sua linha no controle de carga do surge.

```bash
export F42_TEMP=$(mktemp -d /tmp/gude-f61.XXXXXX)
roteiros="$PWD/bancada/arrasto-proximo"
"$roteiros/preparar.sh"

systemd-run --user --wait --unit=gude-f61-perfil --collect --working-directory="$PWD" \
  --setenv="F42_TEMP=$F42_TEMP" --setenv=F49_CUSTO=real \
  --setenv=F42_CASOS=longe,mista,mista-setas --setenv="F61_TRACE=$F42_TEMP/trace.jsonl" \
  "$roteiros/executar.sh" perfil "$F42_TEMP/perfil.jsonl"

systemd-run --user --wait --unit=gude-f61-fita-b --collect --working-directory="$PWD" \
  --setenv="F42_TEMP=$F42_TEMP" --setenv=F42_BASE=6e8594b --setenv=F42_TAXAS=4 \
  "$roteiros/executar.sh" fita "$F42_TEMP/pares.jsonl" 8edf13b 41da18c 3d8305a

systemd-run --user --wait --unit=gude-f61-fita-c --collect --working-directory="$PWD" \
  --setenv="F42_TEMP=$F42_TEMP" --setenv=F42_BASE=6e8594b --setenv=F42_TAXAS=6 \
  "$roteiros/executar.sh" fita "$F42_TEMP/pares.jsonl" 3d8305a 8edf13b 41da18c

systemd-run --user --wait --unit=gude-f61-provas --collect --working-directory="$PWD" \
  --setenv="F42_TEMP=$F42_TEMP" --setenv=F42_BASE=0741412 \
  "$roteiros/executar.sh" matriz "$F42_TEMP/provas.jsonl" 8edf13b 41da18c 3d8305a 0741412

python3 -I "$roteiros/resumir-perfil.py" "$F42_TEMP/trace.jsonl"
python3 -I "$F42_TEMP/resumir.py" "$F42_TEMP/"{pares,provas}.jsonl
taskset -c 28 node "$roteiros/conferir-montagem.mjs" "$F42_TEMP/"{6e8594b,8edf13b,41da18c,3d8305a}
```
