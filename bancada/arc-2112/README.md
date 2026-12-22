# Ensaios no arc (Windows)

Os arquivos `ensaio*` são ensaios, feitos com outra carga ativa na máquina: não são resultados da bateria e não servem para concluir ganhos ou regressões. A base é `d0b95eca`. Dados brutos de cada bloco e seus roteiros ficam nas respectivas pastas; sem push.

Use PowerShell 7 na raiz da branch local. Rode um bloco por vez, aguarde o processo e consulte seu arquivo `.FIM` e os logs antes de iniciar outro. O nome da série deve ser novo; nomes que começam com `ensaio` usam o limite de CPU original de 40%, e outros usam os controles definitivos. Exemplos para a bateria definitiva:

```powershell
pwsh -NoProfile -File bancada/arc-2112/iniciar.ps1 -Bloco m139 -Serie bateria
pwsh -NoProfile -File bancada/arc-2112/iniciar.ps1 -Bloco pr33 -Serie bateria
pwsh -NoProfile -File bancada/arc-2112/iniciar.ps1 -Bloco pr31 -Serie bateria
pwsh -NoProfile -File bancada/arc-2112/iniciar.ps1 -Bloco pr35 -Serie bateria
pwsh -NoProfile -File bancada/arc-2112/iniciar.ps1 -Bloco pr34 -Serie bateria
```

O comando devolve o PID de um processo oculto; aguarde-o por PID, por exemplo `Wait-Process -Id <PID>`, e examine o `.FIM`. O primeiro bloco definitivo grava `bateria-inicio.txt`; os demais compartilham esse início e o limite de cinco horas. Interrupções deixam JSONL parcial; não reutilize o nome de série. `ARC_PULAR_CASOS` existe apenas para retomar o ensaio do PR 33 depois de uma falha, e deve ficar ausente na bateria.

O controle mede CPU total com `GetSystemTimes`, CPU do `vmmemWSL` com duas leituras dos contadores brutos do Windows e estima a CPU de terceiros subtraindo a CPU de Node e do verificador. Para o limite, usa CPU total, conservadora, de até 15%, e até um núcleo do `vmmemWSL`. Em caso de carga acima do limite durante cinco minutos, a bateria termina com erro; em caso de jogo, espera até uma hora. Durante os ensaios esses limites de duração ainda não contam. Os contadores de GPU são somados por PID, e leitura incompleta bloqueia a próxima tomada. Janela ativa em tela cheia também bloqueia, por precaução. O Roblox é verificado por memória e CPU em cinco segundos.

Cada tomada grava hora, CPU total e, nas versões atuais do controle, CPU estimada de terceiros e núcleos do `vmmemWSL`. As primeiras tomadas de M139 antecedem essa última instrumentação. Na chamada de Chrome, o Job Object impõe prioridade BelowNormal e afinidade de 24 processadores; o verificador confere prioridade e afinidade dos processos existentes, antes e depois do carregamento da página. A primeira tentativa do PR 31 detectou um processo do Chrome com afinidade dos 32 processadores e foi encerrada antes de registrar tomada; o limite de afinidade no Job Object foi acrescentado em seguida. O perfil Chrome fica em `gude-marc-chrome`, dentro de `%TEMP%`, e todas as janelas são ocultas ou headless.

O Windows substitui os mecanismos Linux de lançamento, limitação e carga (`xvfb`, `systemd`, `taskset`, `flock` e `loadavg`). O Chrome informado usa Direct3D11/ANGLE para o perfil nativo: no ensaio de M139, o canvas 2D ficou acelerado na RTX 5090. O PR 31 usa o perfil software original. O PR 33 abre Chrome novo por tomada, conforme pedido; o aquecimento original é executado na página de cada tomada antes da região cronometrada. No PR 31, a nova sonda de partida registra o intervalo do evento de clique ao fim do primeiro desenho com bolinhas, antes da apresentação física do quadro.

O sinal dos ganhos é positivo quando a candidata é mais rápida: `M=(A+A′)/2`, `ganho=100*(M-B)/M` e `ruído=100*abs(A-A′)/M`. As ordens são alternadas por trio.

Para consolidar arquivos completos, execute `node bancada/arc-2112/resumir.mjs <bloco> <arquivo.jsonl>...`. Três tomadas completas são necessárias por trio; trios incompletos são omitidos com aviso. A classificação compara o ganho mediano ao ruído mediano; a CPU exibida é a faixa das tomadas usadas. Para M139, `node bancada/arc-2112/m139/curta-longa.mjs <arquivo.jsonl>...` compara curta diretamente com longa: o sinal positivo favorece a curta, e tanto a diferença como o ruído da base são normalizados pelo tempo da longa. Ensaios interrompidos do PR 33 podem ser consolidados em ordem cronológica para que as tomadas retomadas substituam as parciais anteriores.
