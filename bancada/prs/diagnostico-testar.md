# Recupera o Testar quando o canvas ou o 3D falha

O Testar verifica o canvas, usa o 2D se o 3D falhar e cancela a abertura que foi substituída durante o carregamento. Os erros continuam passando pelo painel da v2.0.

**A/B.** No surge (i9-13980HX, RTX 4090 Laptop), Chromium 157.0.8103.38 com Vulkan, CPUs 4–11, viewport móvel de 393 × 852 e DPR 3. Uma execução de cada um dos 14 cenários por lado. Recomeçar durante a carga criou **2 → 1** simulação. Sem WebAssembly, a importação do Rapier caiu de **1 → 0**. O 3D com falha passou a continuar em 2D. Load de cinco minutos de 8,51 no início da rodada.

**Prova.** `bancada/diagnostico.mjs` verificou erros, retorno ao editor, perda de contexto, nova tentativa e recuperação. A mudança fica no fluxo do Testar em `externo.js`.

**Reversão.** `git revert 5433abc`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
