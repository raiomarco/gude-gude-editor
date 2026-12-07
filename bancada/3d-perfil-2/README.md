# F75 · Perfil do Testar 3D após o atlas parcial

Bancada de 07/12/2026 no surge. A versão medida foi `3d3cd1d` (`otimizado-2.7`), com `?worker=1`, 1.000 bolinhas, câmera seguindo a frente da corrida, DPR 1 e 1.280 × 720 CSS. O controle visual e físico foi a v2.7 (`0741412`).

## Como os custos foram atribuídos

A fita reaplica a física gravada pelo Worker. Cada par roda a mesma sequência de 24 quadros medidos, com um intervalo de 100 ms no relógio do desenho. A câmera projeta as bolinhas no caminho da pista, acompanha a mais adiantada e passa por vários zooms. As cenas com queda aplicam cortes pelo Worker.

Cada sonda remove um grupo de comandos. O percentual é a mediana da economia relativa à média das duas tomadas de controle de cada par. O A/A máximo é a maior diferença relativa entre esses dois controles. A leitura de um pixel força o Canvas a terminar a pintura. Uma cópia pode pagar pela pintura pendente na tela de origem. Por isso, os percentuais se sobrepõem.

A parte cronometrada do perfil B usa CDP a 4×. A montagem e a liberação dos grupos ocorrem com taxa 1×. O Node fica na CPU 28. O Chromium em janela X11 roda no Xvfb, com 4 GiB de limite, CPUs 20–27 em software e CPUs 4–11 na RTX.
