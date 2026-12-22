# Ensaios no arc (Windows)

Os arquivos `ensaio*` são ensaios, feitos com outra carga ativa na máquina: não são resultados da bateria e não servem para concluir ganhos ou regressões. A base é `d0b95eca`. Dados brutos de cada bloco e seus roteiros ficam nas respectivas pastas; sem push.

Quando a liderança confirmar a janela, use PowerShell 7 na raiz de uma worktree da branch local `aud/arc-ganhos`:

```powershell
pwsh -NoProfile -File bancada/arc-2112/iniciar-bateria.ps1
```

O comando devolve PID, log e `.FIM` de um processo oculto independente. Por padrão, cada execução dura no máximo 180 minutos (`-Minutos` aceita 1 a 300). A ordem é M139; PR 33 com um bloco; PR 31 Cima4 desfazer/refazer e partida; restante do PR 33; restante do PR 31; PR 35; PR 34. O roteiro de PR 31 mede todas as operações de edição nas mesmas tomadas de Cima4 usadas para desfazer/refazer. Ao concluir cada etapa, o lançador faz commit local dos dados; também registra os dados completos acumulados ao parar. Não faz push.

Cada trio é uma unidade validada em `bateria-unidades/`, dentro da pasta do respectivo bloco. Execute o mesmo comando na janela seguinte para continuar: unidades prontas são verificadas e puladas; um trio interrompido é preservado em `bateria-incompletos/` no mesmo bloco e refeito inteiro. O arquivo temporário de uma unidade em andamento fica em `%TEMP%\gude-marc-bateria`; não o apague entre uma interrupção abrupta e a retomada. Um lock impede duas baterias simultâneas, e uma verificação recusa reiniciar se sobrar Node desta bancada. O `.FIM` informa `COMPLETO`, `PAUSADO_JANELA` ou `ERRO`; verifique também os logs. Uma espera de carga de cinco minutos ou uma espera de jogo de uma hora termina a execução e permite retomada posterior. Uma nova janela tem seu próprio limite de tempo.

O plano pode ser verificado sem medir: `pwsh -NoProfile -File bancada/arc-2112/bateria.ps1 -IdExec teste -Verificar`. Os lançadores por bloco são úteis para ensaio; séries cujo nome começa com `ensaio` não esperam CPU baixa, por orientação da liderança, mas mantêm o controle de jogo.

Estimativas grosseiras obtidas extrapolando os intervalos dos ensaios sob carga, não previsões para a máquina quieta: M139 ~2h20; PR 33 de um bloco ~4h15; PR 31 prioritário ~1h55; restante do PR 33 ~3h30; restante do PR 31 ~55 min; PR 35 ~10 min; PR 34 ~12 min. O reinício de Node por trio e as esperas definitivas podem alterá-las. Uma janela de três horas pode não alcançar todos os itens; o lançador para e retoma pelos arquivos concluídos.

O controle mede CPU total com `GetSystemTimes`, CPU do `vmmemWSL` com duas leituras dos contadores brutos do Windows e estima a CPU de terceiros subtraindo a CPU de Node e do verificador. Para o limite, usa CPU total, conservadora, de até 15%, e até um núcleo do `vmmemWSL`. Em caso de carga acima do limite durante cinco minutos, a bateria termina com erro; em caso de jogo, espera até uma hora. Durante os ensaios esses limites de duração ainda não contam. Os contadores de GPU são somados por PID, e leitura incompleta de processo ativo bloqueia a próxima tomada. Janela ativa em tela cheia também bloqueia, por precaução. O Roblox é verificado por memória e CPU em cinco segundos.

Cada tomada grava hora, CPU total e, nas versões atuais do controle, CPU estimada de terceiros e núcleos do `vmmemWSL`. As primeiras tomadas de M139 antecedem essa última instrumentação. Na chamada de Chrome, o Job Object impõe prioridade BelowNormal e afinidade de 24 processadores; o verificador confere prioridade e afinidade dos processos existentes, antes e depois do carregamento da página. A primeira tentativa do PR 31 detectou um processo do Chrome com afinidade dos 32 processadores e foi encerrada antes de registrar tomada; o limite de afinidade no Job Object foi acrescentado em seguida. O perfil Chrome fica em `gude-marc-chrome`, dentro de `%TEMP%`, e todas as janelas são ocultas ou headless.

O Windows substitui os mecanismos Linux de lançamento, limitação e carga (`xvfb`, `systemd`, `taskset`, `flock` e `loadavg`). O Chrome informado usa Direct3D11/ANGLE para o perfil nativo: no ensaio de M139, o canvas 2D ficou acelerado na RTX 5090. O PR 31 usa o perfil software original. O PR 33 abre Chrome novo por tomada, conforme pedido; o aquecimento original é executado na página de cada tomada antes da região cronometrada. No PR 31, a nova sonda de partida registra o intervalo do evento de clique ao fim do primeiro desenho com bolinhas, antes da apresentação física do quadro.

O sinal dos ganhos é positivo quando a candidata é mais rápida: `M=(A+A′)/2`, `ganho=100*(M-B)/M` e `ruído=100*abs(A-A′)/M`. As ordens são alternadas por trio.

Para consolidar arquivos completos, execute `node bancada/arc-2112/resumir.mjs <bloco> <arquivo.jsonl>...`. Três tomadas completas são necessárias por trio; trios incompletos são omitidos com aviso. A classificação compara o ganho mediano ao ruído mediano; a CPU exibida é a faixa das tomadas usadas. Para M139, `node bancada/arc-2112/m139/curta-longa.mjs <arquivo.jsonl>...` compara curta diretamente com longa: o sinal positivo favorece a curta, e tanto a diferença como o ruído da base são normalizados pelo tempo da longa. Ensaios interrompidos do PR 33 podem ser consolidados em ordem cronológica para que as tomadas retomadas substituam as parciais anteriores.
