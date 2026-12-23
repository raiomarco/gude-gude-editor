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
- Depois dos 3 s, a página segue até a grade encher (até 30 s), só para medir esse tempo.
- O bloco é descartado com CPU de terceiros acima de 25% em qualquer tomada, ou se um jogo abrir. O motivo fica em `dados/descartados/`. A régua completa (GPU, tela cheia, WSL) roda antes de cada bloco; durante ele, a CPU e o Roblox são vistos a cada segundo.

**Imagem** (`imagem.mjs`, B0 a B4). O roteiro controla o relógio: 1 quadro = 1/60 s, e a fatia para depois de um número fixo de consultas ao relógio, para encher em ~35 quadros. Compara os 80 primeiros quadros e depois 1 a cada 30, até 10 s. Confere também a câmera recebida pelo desenho e a posição das bolinhas. Reprova a C se ela não ficar com a grade parcial por 10 quadros ou mais. B0 planta dois erros (zona vizinha e 1 pixel), que têm de ser acusados. O RGBA dos quadros diferentes fica em `dados/rgba/`, fora do git; `node pixels.mjs dados` conta os pixels e o tamanho da diferença. A queda chama `derrubarBlocos` direto, porque o Testar não tem esse gesto.

**Página** (`pagina.mjs`, C1). Recomeçar, trocar de checkpoint e sair e voltar, nas fatias 3, 12 e 24. Confere erros, simulação antiga e a grade final, célula a célula, contra a montada de uma vez.

## Origem

`executor.ps1` e `regua/` vêm de `aud/ima-1bloco` (`bancada/arc-2212` e `arc-2112/m139`), com limite de 25% em vez de 20% e parada imediata se um jogo abrir. `pontos.json` guarda os checkpoints (30 bolinhas cabem em todos) e quantas pausas a grade de cada pista oferece.

## O ensaio (22/12/2026, 23h46 às 23h49)

Durou 2 min 47 s, com 1 bloco. Depois dele mudaram: a espera pela grade cheia no tempo, a ordem das tomadas com placa, a gravação do RGBA e o caso do controle. **Essas mudanças ainda não rodaram no Chrome.** As contas foram refeitas sobre os dados do ensaio.

- Tempo: 6 tomadas válidas (Tudo Caro, 3D, checkpoint, placa, 4x). Nas duas da C, a grade não encheu nos 3 s de corrida.
- Página: Recomeçar nas fatias 3, 12 e 24, sem problema. Trocar de checkpoint e sair e voltar não foram ensaiados.
- Imagem com placa: 82 de 82 quadros diferentes entre P e C, de 4 a 17 pixels nos quadros abertos e 1 nível em 255 no máximo. Havia só uma tomada da P: **não dá para dizer se a diferença é da F143 ou da placa.** Física e câmera iguais.
- Controle: o pixel plantado foi acusado nos 35 quadros certos. O erro de zona não, porque o ensaio tinha 90 quadros. Em Node, ele muda a física no passo 2 (canhoes-198) e no 262 (Tudo Caro).
