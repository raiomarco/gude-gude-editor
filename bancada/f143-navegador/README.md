# F143 no navegador: a corrida começa com a grade fina incompleta

**Só preparado. Nenhuma medição valeu ainda; o ensaio em `ensaio/` serve para ver os roteiros funcionando, não para concluir nada.**

V = d0b95eca (v2.97), P = 48c5c53 (`pr/grade-adiada`), C = 3d067854 (F143).

## Rodar

Na raiz da worktree, no PowerShell 7, a partir das 05h00, um lote por vez:

```powershell
pwsh -NoProfile -File bancada/f143-navegador/lote.ps1 -Lote A1 -Iniciar
```

O comando entra na fila `carga-arc` (espera até 60 min), lança o lote por WMI, fora da árvore do T3, faz o commit local e sai da fila. Repetir retoma. Entre 01h30 e 05h00 ele recusa. Resultado em `dados/<lote>.FIM`, andamento em `dados/<lote>.log`.

- Lista e estimativas: `node bancada/f143-navegador/lotes.mjs`
- Completar 8 blocos em um caso: `… -Lote A1 -Blocos 4 -DeBloco 5 -Filtro tudo-caro-3d-checkpoint -Iniciar`
- Hash da C que a P não deu: `… -Lote P30_<caso>_<placa|software>_<1|2> -Iniciar` (`P300_…` se for raro)
- Tabelas: `node bancada/f143-navegador/resumo.mjs`

## O que cada parte mede

**Tempo** (`tempo.mjs`, A1 a A7). Um bloco tem 6 tomadas espelhadas (V P C C P V), cada uma num Chrome novo, e a ordem gira a cada bloco. O clique vai até a leitura de 1 pixel do primeiro quadro **com bolinhas**. O Largar sai na tarefa seguinte. O primeiro intervalo da corrida vai do Largar ao quadro seguinte, então inclui a grade que a P termina ao largar do checkpoint. Cada tomada guarda todos os quadros, passos, fatias e bloqueios (`longtask`, a partir de 50 ms; abaixo disso aparece 0).

- São 200 bolinhas no Início. No checkpoint, o editor usa sempre 30.
- O bloco é descartado com CPU de terceiros acima de 25% em qualquer tomada, ou se um jogo abrir. O motivo fica em `dados/descartados/`. A régua completa (GPU, tela cheia, WSL) roda antes de cada bloco; durante ele, a CPU e o Roblox são vistos a cada segundo.

**Imagem** (`imagem.mjs`, B0 a B4). O roteiro controla o relógio: 1 quadro = 1/60 s, e a fatia para depois de um número fixo de consultas ao relógio, para encher em ~35 quadros. Compara os 80 primeiros quadros e depois 1 a cada 30, até 10 s. Confere também a câmera recebida pelo desenho e a posição das bolinhas. Reprova a C se ela não ficar com a grade parcial por 10 quadros ou mais. B0 planta dois erros (zona vizinha e 1 pixel), que têm de ser acusados. A queda chama `derrubarBlocos` direto, porque o Testar não tem esse gesto.

**Página** (`pagina.mjs`, C1). Recomeçar, trocar de checkpoint e sair e voltar, nas fatias 3, 12 e 24. Confere erros, simulação antiga e a grade final, célula a célula, contra a montada de uma vez.

## Origem

`executor.ps1` e `regua/` vêm de `aud/ima-1bloco` (`bancada/arc-2212` e `arc-2112/m139`), com limite de 25% em vez de 20% e parada imediata se um jogo abrir. `pontos.json` guarda os checkpoints (30 bolinhas cabem em todos) e quantas pausas a grade de cada pista oferece.
