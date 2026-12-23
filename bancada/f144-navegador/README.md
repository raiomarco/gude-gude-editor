# F144: a junção com o reuso no arrasto (Node) e o editor no navegador

**Estado em 23/12/2026: dois ensaios, nenhum lote. Ver «O que já rodou», no fim.**

V = d0b95eca (v2.97), P = d3f4d27f (`pr/lados-faixas` + `pr/reuso-editor`), C = ba4cb599 (F144), J = 3a05dd55 (C + `pr/arrasto-reuso` 08c9b2a, branch local `teste/lados-arrasto`).

## Parte 1: a junção, em Node

Árvores, na raiz da worktree: `git archive` de V, P, C e J em `bancada/f144-navegador/arvores/{V,P,C,J}` (fora do git) e depois `node bancada/f144-navegador/arvores.mjs`, que faz VI, JI e as três com erro plantado.

```powershell
pwsh -NoProfile -File bancada/f144-navegador/node.ps1 -Limite 06:30
```

- `juncao.mjs`: sequências sorteadas com semente. O rascunho da J é vivo (os mesmos objetos durante o arrasto, novos ao desfazer). Cada arrasto faz de 2 a 7 montagens rápidas e a completa ao soltar. Compara com a v2.97, por `Object.is`, paredes, lados, pisos, miolos, avisos, erros e o resto da análise. O que a J devolve é congelado, e a completa guardada é conferida de novo depois das rápidas. Uma edição é uma operação que termina em montagem completa.
- `editor-node.mjs`: o `editor.js` de verdade com DOM de mentira (cópia de `origin/aud/f142`, com arrasto de grupo a mais), V contra J.
- Erros plantados: E1 não refaz as paredes vizinhas; E2 reaproveita a peça de um bloco que andou em x; E3 faz a montagem completa escrever na peça guardada pelo arrasto.
- `dados/<modo>.jsonl` é o resultado bruto. A fila roda 4 processos por vez, para na hora limite ou com jogo aberto.

### Em macOS ou Linux, sem `node.ps1`

`node.ps1` é só do Windows: pwsh, afinidade de núcleos, janela quieta e a fila `carga-arc`. Fora dele, chame a fila de processos direto; o segundo argumento é a hora limite local. O aviso de jogo usa `tasklist` e, sem ele, não faz nada.

```bash
B=bancada/f144-navegador; mkdir -p $B/arvores
for x in V:d0b95eca P:d3f4d27f C:ba4cb599 J:teste/lados-arrasto; do mkdir -p $B/arvores/${x%%:*}; git archive ${x#*:} | tar -x -C $B/arvores/${x%%:*}; done
node $B/arvores.mjs
node $B/fila-node.mjs fumaca 23:59
node $B/fila-node.mjs prova 23:59
node $B/fila-node.mjs controle 23:59
node $B/fila-node.mjs editor 23:59
```

**`juncao.mjs` sai com código 0 mesmo quando acha diferença: quem reprova é `diferentes` > 0 na linha do `.jsonl`.** Cada unidade para em 75 s, então confira a soma de `edicoes`. `editor-node.mjs` sai com 1.

## Parte 2: o navegador

Um lote por vez, a partir das 05h00 (entre 01h30 e 05h00 ele recusa):

```powershell
pwsh -NoProfile -File bancada/f144-navegador/lote.ps1 -Lote T1 -Iniciar
```

Entra na fila, roda fora da árvore do T3, grava, faz o commit local e sai da fila. Repetir retoma. Resultado em `dados/<lote>.FIM`. Lista: `node bancada/f144-navegador/lotes.mjs`. Tabelas: `node bancada/f144-navegador/resumo.mjs`.

- **Tempo** (`tempo.mjs`, T1 a T6): blocos de 6 tomadas espelhadas (V P C C P V), Chrome novo em cada, ordem girando. Mouse e teclado são os do Chrome. Vai do `timeStamp` do evento à leitura de 1 pixel do primeiro quadro pintado depois de `reanalisar`. Quatro sítios por tomada, depois de um de aquecimento. No fim, o clique em Testar depois de girar, soltar e desfazer (menos na Cima4). O hash dos blocos, das paredes, dos lados e dos erros tem de ser igual nas três versões, senão a tomada para com erro.
- **Imagem** (`imagem.mjs`, I0 e I1): relógio na mão do roteiro. Depois de cada edição, a tela inteira no quadro da edição e 1 s depois, e o hash da análise. **O 2D do editor não desenha os lados das paredes**: um lado errado só aparece no hash da análise e, talvez, na rampa do Testar 3D, lido no fim. Por isso o controle planta dois erros: lados (tem de ser acusado na análise) e 1 pixel (na imagem).
- **Descarte**: bloco com mais de 25% de CPU de terceiros em qualquer tomada, ou jogo aberto. O motivo fica em `dados/descartados/`.

`executor.ps1`, `lote.ps1` e `regua/` vêm de `aud/f143-navegador`.

### Estimativas

Só os tempos da Tudo Caro e da Cima4 em 4x foram medidos; os outros são extrapolação (ver `lotes.mjs`).

## O que já rodou (23/12/2026)

**Nenhum lote. Só dois ensaios, e os dois falharam.** Os dados estão em `ensaio/`; os tempos de lá são de 1 bloco e não valem como medida.

1. 07h01: o ímã devolvia a peça ao encaixe, então soltar não mudava nada e o Ctrl+Z ficava sem histórico. Corrigido em 1c0782f5. A imagem com placa varia entre tomadas da própria P, por isso entrou a comparação em software.
2. 07h42: tempo e imagem funcionaram, mas os dois controles da Tudo Caro não foram acusados. O pixel plantado foi (17 de 17 fotos). O erro nos lados (Z) não: com 1 sítio, a análise da Z saiu igual à da P em todas as 17 fotos, ou seja, essas edições não mudam o lado de nenhuma parede vizinha. No 1º ensaio, noutro sítio, a mesma Z foi acusada ao girar.

**Pendente antes do I0:** escolher, em Node, um sítio em que a Z muda o lado de alguma parede, e exigir isso no roteiro. **O critério da placa em `imagem.mjs` também não serve ainda:** a Z, com a análise igual, passou da variação da P (44 pixels contra 24), então uma C certa pode ser dada como DIFERENTE. Em software a P foi idêntica nas 30 leituras.