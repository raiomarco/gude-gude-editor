# F95 · A v2.9 reconstrói a grade fina em cada largada de checkpoint

Na Maratona, **24,50 s dos 25,50 s** do clique perfilado foram atribuídos a `montarCelulas` e suas chamadas pelo CPU Profiler do V8. A versão `a174470` recria a grade de zonas e pisos de 15 px a cada novo mundo Rapier. Com a geometria da pista oficial, a grade cobre 2.495 × 3.465 posições (8.645.175 células, 41,2 MiB de vetores tipados). O laço percorre toda a caixa, inclusive regiões vazias, e nas células com polígonos testa contorno e interior. [Implementação v2.9, a partir de `fisica.js:198`](https://github.com/raiomarco/gude-gude-editor/blob/a174470/fisica.js#L198-L230)

## O perfil localiza o custo na CPU do renderizador

A bandeira e o botão entram em `recomecar` (`externo.js:208`, eventos em :315 e :253), que chama `montarSimulacaoDoTeste` (:224). A simulação é recriada para a mesma pista montada (:233). `criarMundo` (`fisica.js:259`) chama `montarCelulas` incondicionalmente (:325). O trabalho roda de forma síncrona na thread principal do Chromium. [Fluxo do Testar](https://github.com/raiomarco/gude-gude-editor/blob/a174470/externo.js#L208-L253) · [Chamada que monta a grade](https://github.com/raiomarco/gude-gude-editor/blob/a174470/fisica.js#L325)

| Função na v2.9 | Tempo próprio dentro da grade | Tempo inclusivo |
| --- | ---: | ---: |
| `montarCelulas`, `fisica.js:198` | 0,52 s | 24,50 s |
| `preencherCelula`, `fisica.js:211` | 2,99 s | 23,98 s |
| `pertoDoContorno`, `fisica.js:194` | 1,91 s | 15,17 s |
| `distanciaAoSegmento`, `fisica.js:157` | 13,26 s | 13,26 s |
| `dentroDoPoligono`, `fisica.js:78` | 5,82 s | 5,83 s |

A vizinhança do contorno concentra as amostras no `Math.hypot` de `fisica.js:160`. Fora da grade, o perfil mostrou 436 ms em GC, 466 ms na categoria genérica `(program)`, 373 ms no restante de `criarMundo`, 170 ms em `lugaresNoCheckpoint` e 16 ms em desenho JS. A captura CDP cobriu 25,98 s, com 22.856 amostras ponderadas pelo tempo entre elas. Os tempos são de parede amostrados sob CPU 4×. A categoria `(program)` não foi decomposta em código nativo, shader ou espera. Mesmo se ela fosse toda de espera ou de compilação, a grade continuaria responsável pelo bloqueio. [Resumo do perfil e da medição](resumo.json) · [Registro da captura](perfil.log)

## Dois PRs existentes resolvem o trecho caro

- **Preparo reaproveitado.** Na otimizada, `6460671` coloca a preparação em um `WeakMap` por identidade da pista, incluindo o resultado de `montarCelulas`. `criarMundo` ainda monta um mundo Rapier novo e insere os colisores na ordem anterior. Na primeira queda, as grades mutáveis ganham cópias próprias. É o comportamento de `origin/v29/preparar-pista` (`a184a0d`, só `fisica.js`, +138/−57), porte do PR 9 aberto com head `73bbd85`. Ele elimina a reconstrução quente da grade, que é a causa principal dos ~20 s. [Commit integrado](https://github.com/raiomarco/gude-gude-editor/commit/6460671) · [Código na otimizada](https://github.com/raiomarco/gude-gude-editor/blob/fbe8957/fisica.js#L379-L454) · [Cópia na queda](https://github.com/raiomarco/gude-gude-editor/blob/fbe8957/fisica.js#L1891-L1900) · [PR 9](https://github.com/FelpsFelpsFelps/gude-gude-editor/pull/9)
- **Grade mais barata para montar.** `e4b08c0` limita a grade a blocos 8 × 8 com zona ou piso na grade grossa, reaproveita a geometria de contorno por linha e compartilha o cálculo quando piso e zona são o mesmo polígono. `origin/v29/grade-fina` (`63ac6c3`, só `fisica.js`, +146/−36) porta o PR 8 aberto com head `df90801`. Esse porte reduz o custo mesmo ao recriar a grade em cada corrida. [Commit integrado](https://github.com/raiomarco/gude-gude-editor/commit/e4b08c0) · [Código na otimizada](https://github.com/raiomarco/gude-gude-editor/blob/fbe8957/fisica.js#L248-L305) · [PR 8](https://github.com/FelpsFelpsFelps/gude-gude-editor/pull/8)
- **Abertura e desenho.** `7db48e7` reaproveita a montagem na entrada do Testar, e `a650a58` pode antecipar o preparo no editor ocioso. A fita da F95 já abre o Testar e completa a primeira física antes do clique. Os candidatos `montagem-editor` (`054852b`) e `reuso-editor` (`a92af8c`) atuam na montagem da pista editada, e `desenho-cache` (`5bb16ba`) atua no desenho. Nenhum dos três muda a chamada síncrona em `fisica.js:325`. O Worker está desligado no perfil A da F95. [Preparo ocioso](https://github.com/raiomarco/gude-gude-editor/blob/fbe8957/editor.js#L641-L670) · [Entradas de cada porte](https://github.com/raiomarco/gude-gude-editor/blob/296a695/bancada/rodada-v2.9/README.md)
- **F91.** `ff9bc63` acelera a procura das posições das 30 bolinhas usando as grades grossas. A reconstrução fina continua existindo. O resultado coincide com o registro da rodada RTX 4, em que o delta da F91 na v2.9 ficou majoritariamente dentro do A/A. A F34 já media na v2.7 `preparar-pista` no Recomeçar (12,69 s → 60 ms) e `grade-fina` na largada (13,97 → 1,57 s). [F34](../experimentos.md#L28) · [Rodada RTX 4](../experimentos.md#L102) · [Tabela da F91](https://github.com/raiomarco/gude-gude-editor/blob/c7fc845/bancada/f91-checkpoint-grades/rtx/janela/tabela.md)

## Medição em janela na Maratona

| Revisão | Bandeira | Recomeçar | Pares acima do A/A (cada gesto) |
| --- | ---: | ---: | ---: |
| v2.9 `a174470` | 21,171 s | 21,184 s | — |
| Só preparo `a184a0d` | **0,285 s** | **0,207 s** | 2/2 |
| Só grade fina `63ac6c3` | 1,363 s | 1,394 s | 2/2 |
| Otimizada `fbe8957` | 0,277 s | 0,234 s | 2/2 |
| Variação A/A da base | 1,662 s | 5,651 s | — |

A tabela usa as medianas de dois pares, com três tomadas independentes da base. Cada par compara a candidata com a média dos dois controles adjacentes. O A/A é a diferença absoluta entre esses controles. Para `a184a0d`, o delta mediano foi 20,887 s na bandeira (−98,7%) e 20,977 s no Recomeçar (−99,0%). As duas candidatas de física foram servidas dos seus próprios SHAs, ambos filhos diretos de `a174470`.

A unidade de tempos registrou todas as nove tomadas e o `trap` retirou a linha de carga. O shell retornou código 2 após o último registro porque o lançador foi atualizado no disco durante o ensaio. A reprodução arquivada contém o lançador validado com `bash -n`. [Tempos individuais](tempos.log) · [Pares e A/A](resumo.json)

## Escopo e risco

O porte `a184a0d` é o menor dos dois diffs medidos que deixa ambos os gestos abaixo de 1 s nessa pista. Reserva a grade densa enquanto a mesma pista está em uso. A primeira corrida após abrir ou editar ainda monta a grade, e o primeiro corte copia os vetores para isolar as quedas de cada mundo. A grade esparsa do PR 8 também ataca o custo inicial e a memória. Seu custo por clique na F95 ainda inclui a reconstrução. A medição da F95 cobriu a Maratona, no Simples, sem Worker. A prova visual anterior do porte registrou 24 quadros RGBA iguais. [Provas do porte](https://github.com/raiomarco/gude-gude-editor/blob/296a695/bancada/rodada-v2.9/README.md#L14)

`bancada/conferir.mjs` de `240b787` confirmou **44/44** referências sobre `a184a0d`, incluindo as provas de queda e isolamento entre mundos. [Saída do conferidor](fisica.log)

## Reprodução

Os roteiros extraem os quatro SHAs sem modificar os arquivos servidos, salvo os ganchos em memória da fita de janela F91 que marcam o primeiro quadro desenhado e com largada liberada. A abertura e o aquecimento de câmera rodam a 1×. As tomadas usam janela Xvfb própria, CPU 4×, DPR 1, zoom 0,03125, 30 bolinhas e as mesmas três bandeiras inseridas pela F91. Cada tomada usa um contexto novo. A bandeira troca o checkpoint 0 pelo 2, e Recomeçar permanece no checkpoint 2. O CDP confere `ANGLE (NVIDIA, Vulkan …)` e aceleração antes de qualquer gesto. O perfil CDP de 1 ms captura uma bandeira em tomada separada para preservar a comparação de latência.

```bash
bash bancada/f95-checkpoint-v29/roteiros/preparar.sh
systemd-run --user --unit=gude-f95-perfil --collect /bin/bash /tmp/gude-f95-checkpoint/rodar.sh perfil
# Depois que a unidade liberar a carga:
systemd-run --user --unit=gude-f95-tempos --collect /bin/bash /tmp/gude-f95-checkpoint/rodar.sh tempos
# Depois que a unidade liberar a carga:
systemd-run --user --unit=gude-f95-fisica --collect /bin/bash /tmp/gude-f95-checkpoint/rodar.sh fisica
python3 /tmp/gude-f95-checkpoint/resumir.py /tmp/gude-f95-checkpoint
```

Cada execução verifica o load1 e a presença de outra unidade GUDE sob o lock de `carga.tsv`. A própria linha sai no `trap EXIT`. O arquivo bruto do CPU Profiler fica na pasta temporária. [Tempos individuais](tempos.log)
