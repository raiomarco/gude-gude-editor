# F74 · O Worker do Testar bate com a v2.7 nas duas matrizes

Em 07/12/2026 no surge, a revisão local `f792ce3a423721745ef99808569ab68cb1ba1508` em `fix/pr-worker-testar-v27-2` zerou o desvio de `b1aacce` e passou nas matrizes da F52 e da F73b. O push aguarda aprovação desse SHA.

## A sequência até o quadro 78

Tudo Caro, 1.000 bolinhas, 3D, câmera seguindo e depois zoom 0,04, com cortes, 1.280 × 720 CSS, DPR 2, RTX. A fita avança 29,125 ms por quadro na fase de seguir e fixa o custo dos ladrilhos em 2 e 9 ms. A numeração começa em zero. A abertura em Simples é medida à parte, enquanto a física carrega.

| Medida | v2.7 `0741412` | `b1aacce` com Worker | `b1aacce` sem Worker |
| --- | ---: | ---: | ---: |
| Abertura e quadros 3D até o 78 | 1 + 79 | 1 + 79 | 1 + 79 |
| Comandos no Canvas 3D até o 78 | 832.960 | 832.960 | 832.960 |
| Comandos no quadro 78 | 9.081 | 9.081 | 9.081 |
| `clearRect` no Canvas 3D até o 78 | 0 | 0 | 0 |
| Desenhos retomados fora do RAF original até o 78 | 0 | 75 | 0 |
| RGBA igual à v2.7 na fita completa | 90/90 | 89/90 | 90/90 |

O Canvas da tela fica em 2.560 × 1.440 desde a abertura. Os hashes dos comandos de cada quadro, a ordem das fontes de `drawImage` e as identidades e o reuso dos ladrilhos, fotos e atlas coincidem ao longo dos 90 quadros. A assinatura da física, as poses e a transição de câmera também coincidem. O quadro 78 usa o passo 125 e as mesmas 25 fontes. A F73b mediu 288 pixels de diferença, de um nível por canal, para os mesmos hashes RGBA reproduzidos aqui. [Histórico](evidencias-f74/historico-rtx.jsonl.gz)

| Bloco cortado | Passo no corte | Primeiro quadro após o corte | Passo desenhado |
| ---: | ---: | ---: | ---: |
| 130 | 13 | 11 | 15 |
| 129 | 36 | 24 | 38 |
| 73 | 59 | 37 | 61 |
| 131 | 119 | 72 | 120 |

**Causa observada.** A v2.7 síncrona reproduz exatamente o hash divergente do Worker no quadro 78 se ceder uma tarefa com `setTimeout(1)` antes da pintura após Largar, mesmo com o relógio da fita fixo. Adiar a pintura do Worker para um RAF nativo também mantém esse hash. A janela de tempo real entre desenhos altera a composição acelerada. O ponto interno do raster que muda o arredondamento segue indeterminado. [Sondas de agendamento](evidencias-f74/sondas-ritmo-rtx.jsonl.gz)

## Correção

O Testar registra por rodada em `externo.js` se um quadro precisou esperar o Worker depois da largada. Com Worker, `desenho.js` limpa o Canvas imediatamente antes do fundo opaco enquanto a física está no passo zero. Depois do primeiro passo, a limpeza só entra numa cena de queda que já esperou o Worker durante a corrida. A limpeza continua nos quadros seguintes dessa cena, inclusive durante pausas e após cortes.

A primeira tentativa limpou no chamador, em `externo.js`, e ainda reproduziu o hash divergente. Aplicar o mesmo `clearRect` imediatamente antes do fundo, depois da preparação para o reuso dos ladrilhos, zerou o quadro na sonda sobre `b1aacce`. Esse resultado motivou a condição em `desenho.js`. Os passos, cortes e quadros seguem a fita original. [Limpeza no chamador](evidencias-f74/tentativa-externo-rtx.jsonl.gz) · [Limpeza antes do fundo](evidencias-f74/sonda-limpeza-rtx.jsonl.gz)

A limpeza de todo quadro 3D com Worker em `5ce3e71` passou na Tudo Caro. Na F52 ritmada, porém, ela produziu outro RGBA no quadro 11 da Maratona com 1.000 bolinhas e DPR 2, tanto no caso com queda quanto no caso sem queda. Os hashes que apareceram são os da v2.7 sem a pausa real de 200 ms na F47. O A/A ritmado e o modo desligado coincidiram entre si. [Primeira matriz RTX](evidencias-f74/controle-rtx.jsonl)

Restringir a limpeza por cena de queda resolveu o caso sem queda e manteve o desvio no caso com queda. A restrição adicional por espera depois da largada preserva o histórico de desenho quando os retratos já estão prontos e zerou as duas fitas da Maratona. Na Tudo Caro, a primeira espera aconteceu no primeiro quadro após Largar. [Somente queda](evidencias-f74/piloto-rtx.jsonl) · [Queda e espera](evidencias-f74/piloto-espera-rtx.jsonl)

Na Tudo Caro em 1.280 × 720, limpar a partir da primeira espera ainda deixou o quadro 78 diferente. Foi preciso limpar também os três desenhos 3D iniciais. Limpar todos os quadros anteriores à largada trouxe de volta as duas divergências da Maratona. A diferença está no estado inicial. Na Tudo Caro, os três quadros foram no passo zero. Na Maratona, foram nos passos 1, 2 e 3. Limitar a limpeza inicial ao passo zero preservou o RGBA das duas fitas da Maratona. [Sondas da abertura 3D](evidencias-f74/sonda-porteira.jsonl.gz) · [Retoque antes da largada](evidencias-f74/piloto-antes-rtx.jsonl) · [Retoque no passo zero](evidencias-f74/piloto-final-rtx.jsonl)

## Prova da Tudo Caro com cortes

Foram 90 quadros 3D por combinação, com três quadros antes da largada, câmera seguindo, um corte em piso ocupado e zoom com a física pausada. A fita cruza DPR 1 e 2 com 320 × 239, 585 × 464, 911 × 697, 1.280 × 720 e 1.920 × 1.080 CSS. Cada tomada passa pelos mesmos quatro cortes e compara os hashes RGBA, da física e das poses com a referência F73. A abertura em Simples tem hash próprio.

| Raster | Worker ligado | Worker desligado | Aberturas iguais |
| --- | ---: | ---: | ---: |
| RTX | 900/900 | 900/900 | 10/10 por modo |
| Software | 900/900 | 900/900 | 10/10 por modo |

As assinaturas da física e as poses coincidiram em todos os quadros. Na RTX, a revisão final com Worker passou também nos dois tamanhos em DPR 2 onde a F73b encontrou a divergência. O A/A gravado da v2.7 estava estável nesses cenários, incluindo a abertura. As tomadas com Worker desligado vêm da primeira rodada. A condição de limpeza é falsa nesse caminho em ambas as revisões. [Revisão final na RTX](evidencias-f74/queda-final-rtx.jsonl.gz) · [Revisão final em software](evidencias-f74/queda-final-b.jsonl.gz) · [Primeira rodada RTX](evidencias-f74/queda-rtx.jsonl.gz) · [Primeira rodada em software](evidencias-f74/queda-b.jsonl.gz)

## Conferência independente da física

**43/43 assinaturas iguais**, incluindo 16 cenários com cortes. A saída completa é idêntica à da F52. `fisica.js`, `blocos.js` e o módulo do Rapier coincidem byte a byte entre a v2.7, a revisão que rodou o conferidor e a revisão final. [Saída do conferidor](evidencias-f74/fisica.txt)

## Matriz da F52

Cima1 e Maratona, 200 e 1.000 bolinhas, Simples e 3D, com e sem queda induzida, em DPR 1 e 2. São 32 casos de 66 quadros que cobrem Largar, zoom, câmera lenta, pausa, Recomeçar e Voltar. Cada caso compara duas tomadas da v2.7 e duas da candidata, uma por modo do Worker.

| Raster | A/A | Worker ligado | Worker desligado |
| --- | ---: | ---: | ---: |
| Software | 2.112/2.112 | 2.112/2.112 | 2.112/2.112 |
| RTX | 2.112/2.112 | 2.112/2.112 | 2.112/2.112 |

A comparação inclui todos os bytes RGBA, assinatura da física, poses, passo, fração, placar e eventos. Os 16 casos de queda de cada perfil confirmaram o corte e o recuo da previsão. [Matriz em software](evidencias-f74/software.jsonl) · [Matriz na RTX](evidencias-f74/rtx.jsonl)

As 32 tomadas com Worker ligado foram reexecutadas na revisão final em cada perfil. Na RTX, a cadência manteve os 200 ms reais entre quadros. O A/A e o modo desligado usam as tomadas já gravadas na primeira rodada, pois executam o mesmo código com a condição de limpeza inativa. Um cenário da Maratona na RTX ficou sem controle após falha no carregamento do módulo. Na revalidação, ele teve quatro tomadas novas e passou. [Controles em software](evidencias-f74/controle-software.jsonl) · [Controles na RTX](evidencias-f74/controle-rtx.jsonl)

Os quatro testes de ciclo passaram em software. A página voltou a avançar a física após falha na criação do Worker, falha durante a corrida, Recomeçar com uma resposta pendente e Voltar com uma resposta pendente. [Ciclo](evidencias-f74/ciclo.jsonl)

## Ganho no perfil B

Maratona com 1.000 bolinhas, DPR 1, Chromium com janela, raster em software e CPU do renderizador desacelerada 4× via CDP. Cada modo tem cinco pares A/B e cinco A/A com 5 s nominais por tomada, na ordem alternada da F52. O ritmo é a fração do tempo real que a física avançou. O p95 mede o intervalo entre quadros desenhados.

| Modo | FPS v2.7 → Worker | Ganho pareado | Maior diferença A/A | Pares acima do A/A | Ritmo v2.7 → Worker | p95 v2.7 → Worker |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Simples | 8,61 → 11,76 | +3,54 FPS (+40,6%) | 1,54 FPS | 5/5 | 15,3% → 74,2% | 166,6 → 133,3 ms |
| 3D | 2,45 → 3,91 | +1,34 FPS (+65,8%) | 1,11 FPS | 4/5 | 4,6% → 26,1% | 1.883,2 → 300,0 ms |

Cada FPS da tabela é a mediana de um lado do A/B. O ganho é a mediana das diferenças dentro dos pares. No Simples, as 20 tomadas vieram de uma série completa, com load1 entre 26,77 e 33,98. [Tomadas consolidadas](evidencias-f74/tempo-software.jsonl)

No 3D, a v2.7 pausou por lentidão nas duas séries e a bancada interrompeu as medições. A tabela usa os três pares completos da primeira série e os dois da repetição. Cada par tem seu próprio A/A e A/B. O load1 ficou entre 26,75 e 95,83 nas tomadas incluídas e chegou a 99,11 na primeira série. [Primeira série](evidencias-f74/tempo-carga-alta.jsonl) · [Saída da primeira interrupção](evidencias-f74/tempo-carga-alta.txt) · [Repetição](evidencias-f74/tempo-repeticao-3d.jsonl) · [Saída da segunda interrupção](evidencias-f74/tempo-repeticao-3d.txt)

## Conflitos nos heads locais

Simulação com `git merge-tree --write-tree` nos 15 outros PRs abertos no snapshot local de 05/12/2026 às 03h48. Onze combinam. Os PRs 1, 6 e 15 já conflitam com a v2.7, em `editor.js`, `fisica.js` e `desenho.js`, respectivamente. O PR 16 combina com a v2.7 e conflita em `externo.js` com `b1aacce` e com a F74. [Heads e resultado](evidencias-f74/conflitos.txt)

## Reprodução

Na branch `aud/worker-v27-2`, cada etapa roda em uma unidade. O Chromium abre uma janela X11 no Xvfb com limite de 4 GiB. CPUs 4–11 na RTX, 20–27 em software e CPU 28 para o Node. Os lançadores conferem a fila e o load1 antes de executar.

Para a F52, altere o perfil e a etapa conforme a tomada. Use `pixel` nos dois perfis, e `tempo`, `ciclo` e `fisica` em software. O lançador mantém os 200 ms reais por quadro da F52 na RTX.

```bash
sha_f74=f792ce3a423721745ef99808569ab68cb1ba1508
saida_f74=$(mktemp -d /tmp/gude-f74-repro.XXXXXXXX)
systemd-run --user --wait --collect --unit=gude-f74-repro-f52 \
  --working-directory="$PWD" \
  -p "StandardOutput=append:$saida_f74/f52.jsonl" \
  -p "StandardError=append:$saida_f74/f52.err" \
  "$PWD/bancada/worker-v27/executar-2.sh" rtx pixel "$saida_f74/rtx" "$sha_f74"
```

Para repetir a revalidação com A/A e Worker desligado gravados, passe `--setenv="F74_CONTROLES=$PWD/bancada/worker-v27/evidencias-f74/controle-rtx.jsonl"` à unidade. Quando faltar um cenário no arquivo de controle, o lançador roda as quatro tomadas desse cenário.

Para a Tudo Caro, use a fita e as referências estáveis da F73. O perfil `b` roda a prova em software. A candidata com o sufixo `:pagina` abre com a física síncrona.

```bash
git archive spike/canhao-rtx bancada/3d-atlas | tar -x -C "$saida_f74"
perfil_f74=rtx
gzip -dc "$saida_f74/bancada/3d-atlas/evidencias/prova-$perfil_f74.jsonl.gz" \
  > "$saida_f74/referencia-$perfil_f74.jsonl"
systemd-run --user --wait --collect --unit="gude-f74-repro-queda-$perfil_f74" \
  --working-directory="$PWD" --setenv=F73_PREFIXO=gude-f74 \
  --setenv="F73_REFERENCIA=$saida_f74/referencia-$perfil_f74.jsonl" \
  --setenv="F73_CANDIDATAS=$sha_f74,$sha_f74:pagina" \
  --setenv=F73_PROVA_PISO_OCUPADO=1 --setenv=F73_PROVA_DT=29.125 \
  --setenv=F73_TAMANHOS=1280x720,1920x1080,320x239,585x464,911x697 \
  -p "StandardOutput=append:$saida_f74/queda-$perfil_f74.jsonl" \
  -p "StandardError=append:$saida_f74/queda-$perfil_f74.err" \
  /usr/bin/bash "$saida_f74/bancada/3d-atlas/executar.sh" \
  prova "$perfil_f74" "$saida_f74" "$sha_f74" tudo-caro-queda
```

O patch de bancada aplica sobre o diretório extraído com `patch -d "$saida_f74/bancada/3d-atlas" -p1 < bancada/worker-v27/sondas-f74.patch`. Para o histórico, fixe o tamanho em 1.280 × 720, use `F73_DPRS=2`, `F74_HISTORICO=1`, `F73_DIAGNOSTICO_CAMINHOS=1` e `F73_CANDIDATAS=0741412,b1aacce,b1aacce:pagina`. Para as sondas causais, use `F73_CANDIDATAS=0741412:tarefa,b1aacce:raf,b1aacce:limpar` sem a instrumentação de comandos. As sondas da abertura 3D usam `F73_CANDIDATAS=85bcb91:pre,85bcb91:primeiro,130fb73,85bcb91:so-pre`. [Patch das sondas](sondas-f74.patch)
