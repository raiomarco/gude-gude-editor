# R6c · Porte da otimizada para a v2.95

A base do Felps é b340a533a79563364de8735aaa85bf66395daf67. As otimizações vieram de ad3970fbfad830a624c7cbb2f41cfcb91eff49da. O porte parte das resoluções da R6a; usa o codificador da v2.95 f96512a e reaproveita os prazos de resposta do Worker A4. A candidata identifica a versão na montagem, na geometria do portal, na miniatura e nos avisos de canhões. Nos snapshots, cada parede mantém um índice lógico e os handles das cápsulas em ordem.

A sonda em janela Xvfb confirmou Chromium 159, canvas 2D e raster acelerados no ANGLE (NVIDIA, Vulkan 1.4.357). O fork serve Pages a partir de `pages-2.9`, na raiz, com build do tipo `legacy`. [GPU](evidencias/gpu.log) · [Ref conferida](evidencias/refs.tsv)

## Física

| Motor da candidata | Bateria | Sondas v2.95 |
| --- | ---: | ---: |
| Principal | 44/44 | 6/6 |
| Worker | 44/44 | 6/6 |

A referência é a série publicada em `origin/bancada-2.95` para b340a53. A unidade de oito processos completou a série do motor principal que começou em fila única e rodou a do Worker pela interface de mensagens do produto no Node. [Série inicial](evidencias/fisica-principal.log) · [Série final](evidencias/fisica.log)

A sonda de recuo avançou a previsão além dos cortes e voltou pelos marcos 12 e 29, preservando as três cápsulas da parede 5. Em ambos os recuos, os handles apontaram para os colisores do mundo restaurado. As três cápsulas ficaram desligadas após o corte. O estado conferido coincidiu com o motor principal da base nos passos 17, 31 e 52. [Recuo do Worker](evidencias/recuo-worker.log)

## Checkpoints e Recomeçar

As 23 pistas repetiram 20 reinícios em cada cenário de largada, checkpoint e mudança de ajuste. A prova conferiu o passo zero e 300 passos por rodada contra um mundo novo de b340a53. A comparação por `Object.is` abrangeu estado cinemático, CCD, resultados, handles e estado de cada cápsula. Nas sete pistas acima da guarda, cada motor executou 427 restaurações do snapshot vazio. A sonda que combina portal em S, bumper espelho e parede segmentada ganhou postes distantes para ativar a guarda real.

| Motor | Pistas | Cenários | Reinícios | Passos iguais |
| --- | ---: | ---: | ---: | ---: |
| Principal | 23 | 69 | 1.380 | 434.700/434.700 |
| Worker | 23 | 69 | 1.380 | 434.700/434.700 |

A primeira passagem da fita comparava campos booleanos e ausentes com os valores que o vetor numérico havia convertido. A fita foi corrigida para comparar a mesma representação nos dois lados. O produto permaneceu no mesmo SHA. [Tomadas por cenário](evidencias/recomecar.jsonl) · [Contagem](evidencias/recomecar-resumo.json) · [Diagnóstico da fita](evidencias/recomecar-ajuste-fita.log)

## Sondas de imagem em janela

As tomadas de controle usam b340a53. Quando o modo Worker está ativo, quem usa o Worker é a candidata. Os dois lados recebem as mesmas poses, câmera e entradas. As fitas fixam os custos internos nos ramos de 2 e 9 ms. A RTX, o canvas 2D acelerado e os DPRs foram conferidos dentro das fitas.

| Sonda RTX com Worker | DPR | Custo interno | Resultado |
| --- | ---: | ---: | --- |
| F73 · Maratona, 1.280 × 720, sem cortes | 1 | 2 ms | 75/75 quadros e abertura |
| R5 · portal, funil, abertura e Maratona com cortes | 2 | 2 ms | 85/85 quadros |
| F85 · pista v2.95 com portal em S, bumper e parede segmentada | 2 | 9 ms | 93/93 quadros, seis cortes e abertura |

As sondas tiveram A/A estável. A primeira combinação da matriz completa está registrada abaixo. [F73](evidencias/sonda-f73-rtx.jsonl.gz) · [R5](evidencias/sonda-r5-rtx.jsonl.gz) · [F85](evidencias/sonda-cortes-rtx.jsonl.gz)

## Montagem e primeira rodada da F73

A sonda da montagem alternou a versão nos mesmos objetos de bloco e com o mesmo cache de arrasto. O portal mediu 136,5 → 710 → 136,5 px nas versões v2.9 → v2.95 → v2.9. Os pisos, as paredes, os portais, o bumper, o caminho e a geometria usada pelos avisos coincidiram com a montagem de b340a53. [Sonda da montagem](evidencias/sonda-geo.log)

Na RTX, sem Worker e a 2 ms, 39 dos 40 casos coincidiram. Houve 40/40 primeiros quadros de carregamento e 3.299/3.300 quadros da fita. Em Tudo Caro, 1.920 × 1.080 e DPR 1, o quadro 79 teve duas variantes nas duas tomadas da base. A candidata repetiu uma delas.

A rodada parou pela regra da bancada na **Maratona, 911 × 697, DPR 1, sem cortes e sem Worker**. O primeiro quadro com a porteira, ainda no passo físico 0, produziu `6d60dedf…` na candidata. As duas tomadas completas iniciais e as 300 extras de b340a53 produziram `0f05a1db…` nesse quadro. As 305 amostras da abertura de carregamento repetiram o hash da candidata, e os outros 74 quadros coincidiram. A câmera efetiva, as poses, o placar e a assinatura física foram iguais. [Tomadas e hashes](evidencias/f73-a-w0-2.jsonl.gz) · [Resumo](evidencias/f73-a-w0-2-resumo.json)

## Publicação

A matriz visual restante e os ganhos em janela com A/A ficaram pendentes após a reprovação. A ref `pages-2.95` ficou pendente. O Pages continua na raiz de `pages-2.9`, build `100c702`. A troca de origem, quando a candidata passar, exige:

```bash
gh api --method PUT repos/raiomarco/gude-gude-editor/pages \
  --input - <<< '{"source":{"branch":"pages-2.95","path":"/"}}'
```

[Origem consultada](evidencias/pages-origem.json) · [Build servido](evidencias/pages-build.json)

## Reprodução

Os roteiros de preparo foram reexecutados em uma nova pasta. O produto e os roteiros da F73, F85 e R5 repetiram os bytes utilizados na prova.

```bash
pasta=/tmp/gude-r6c-repro
r=/caminho/para/aud/r6c/bancada/r6c/roteiros
bash "$r/preparar-provas.sh" "$pasta" 5299be87ce43086fd786c780f135676cb8c8be94
systemd-run --user --unit=gude-r6c-repro-f73 --collect --working-directory="$PWD" \
  --setenv=R6C_TAMANHOS=911x697 --wait --pipe \
  bash "$pasta/carga.sh" repro-f73 bash "$pasta/navegador.sh" "$pasta" f73 a 0 2 1 '^cima4-normal-1$'
```

A reprodução isolada usa o mesmo cenário e pode voltar a produzir o hash comum na candidata. A reprovação acima segue a regra para um hash de uma tomada da candidata ausente no conjunto observado de b340a53.
