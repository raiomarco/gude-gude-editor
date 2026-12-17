# R8c · Revisão corrigida

**Encerrada em 16/12/2026.** As 48 séries passaram. Consulte o [veredito e o roteiro de conferência](README.md). Os registros abaixo descrevem o andamento na época de cada coleta.

16/12/2026 às 17h08 de Brasília. Produto cea94e10 e página d5ab8728 conferidos no remoto. Não publicar até a conclusão de todas as provas. Não mudar a origem do Pages. A [primeira revisão](primeira/README.md) está arquivada em separado com os dois resultados negativos, os RGBA e as contagens da base. Em /tmp/gude-r8c, os dados antigos da matriz ficaram em visual/reprovada. O diretório visual/e é exclusivo da nova revisão.

Os pilotos dos dois casos que reprovaram passaram em 370/370 comparações. O quadro 42 da Maratona coincidiu com 13/13 controles e a janela a 759 px no Recomeçar com 10/10. No índice 0 da Maratona a candidata repetiu a variante de 12/13. Os cinco cenários de recuperação e a lista passaram. Os diretórios da página passaram pelo diff integral. A fila ativa começou por pages e segue para fisica, reinicios e extras. A matriz ainda não começou nesta revisão. Assim que terminar a fila, rodar `bash r/fila.sh "$PWD" matriz` em /tmp/gude-r8c. Conferir a carga, as unidades e os arquivos antes de repetir etapas.

## Reprodução a partir da raiz da auditoria

Use o histórico do fork, incluindo 4b6a906 e 885435e, Node 26, Chromium 159 do Playwright, Xvfb, Vulkan NVIDIA, jq e Python 3. As etapas pesadas rodam em unidades systemd do usuário, em série e sob a trava da carga.

```bash
t=$(mktemp -d /tmp/gude-r8c.XXXXXXXX)
bash bancada/r8c/roteiros/montar.sh "$t"
cd "$t"
bash r/conferir-pages.sh "$t" > e/pages.txt
bash r/fila.sh "$t" dirigida2 pages fisica reinicios extras matriz
python3 -I r/pilotos.py visual/e
python3 -I r/resumir-fisica.py e
cp visual/e/{lista,recuperacao}.jsonl e/
grep '^{' pages.log | jq -c 'if .modo then {modo,original:(.original|{passo,hash}),otimizado:(.otimizado|{passo,hash})} else . end' > e/pages-ensaio.jsonl
bash r/arquivar.sh "$t" --final
```

O histórico de cada perfil está em visual/e/etapas.tsv. A fila preserva os JSONL e pula casos com prova já registrada, inclusive negativos. Antes de retomar após uma falha, conferir o registro, a causa e o estado da carga. A conferência final recusa hash exclusivo mesmo que haja retomada. Na F52, os controles extras podem terminar no último índice investigado. No ciclo da pista Longa, a fita pode encerrar depois do primeiro 3D se todos os índices investigados estiverem nesse trecho. O estado e a câmera precisam coincidir no prefixo inteiro.

Às 17h21 da mesma data, refeitas em cea94e10 as provas da demo, os 57 casos e dois diagnósticos por motor e todos os 869.400 passos de Recomeçar. Os registros por caso e cenário coincidiram com os anteriores. A unidade gude-r8c-extras está nos checkpoints RTX. O processo de fila `bash r/fila.sh /tmp/gude-r8c matriz` aguarda a liberação da carga para lançar a unidade gude-r8c-matriz. Não repetir se a fila ou a unidade já estiver em andamento.

Às 17h52, passaram 512 quadros de arrasto e 1.856 de checkpoints na revisão corrigida. O controle de 300 extras nos dois casos do Circuito Espacial deu 99/302 e 256/302 sem Worker, 97/302 e 254/302 com Worker para os quadros 16 e 31 respectivamente. A unidade gude-r8c-matriz começou às 17h52min16 em r5-rtx-1-2-w0. Os ensaios da primeira revisão estão arquivados. Só a matriz de cea94e10 entra no veredito final.

Às 18h51, concluídas 12/48 séries da revisão corrigida. Na RTX, DPR 1, passaram 10.384/10.384 comparações, incluindo o índice 42 da Maratona, sem divergências de câmera ou estado e sem hash exclusivo. Na pista Longa a 9 ms com Worker, os índices 4 a 6 repetiram os hashes da candidata em 194/302 controles cada. A matriz segue em SwiftShader DPR 1.

Às 19h36, passaram 24/48 séries e 20.768/20.768 comparações em DPR 1. SwiftShader repetiu todos os hashes da base sem variantes, inclusive o relógio depois de Recomeçar a 759 px. A unidade da matriz entrou em DPR 2, RTX, às 19h33min50. A nova revisão não produziu hash exclusivo até aqui.

Às 20h31 de 16/12, 27/48 séries completas, 23.364/23.364 quadros aprovados. A unidade original gude-r8c-matriz segue ativa, agora em r5-rtx-2-2-w1, janela de 759 px. Em f73-rtx-2-2-w0 a base repetiu os índices 1, 2 e 3 de Tudo Caro com queda a 911×697 em 295, 295 e 299 de 302 tomadas. Os lotes extras rodam em trios. Os 43 arquivos das duas árvores da demo, os dois motores, reinícios, pilotos, lista, recuperação, arrasto e checkpoints foram reconferidos. A revisão corrigida segue sem hash exclusivo nas séries completas.

Na retomada, conferir a unit e a fila antes de qualquer lançamento. Em /tmp/gude-r8c, `bash acompanhar.sh 40` observa por até 20 minutos e arquiva as séries concluídas. O comando `bash r/arquivar.sh "$PWD" --concluidas` exclui a série em andamento da contagem. Se a unidade sair, conferir etapas.tsv, os logs e o motivo. Só relançar a matriz se incompleta, pelo roteiro de fila, mantendo os JSONL. No fim usar --final para incluir também os controles independentes e os extras.

Às 21h41 de 16/12, 30/48 séries, 25.960/25.960 comparações aprovadas. Em DPR 2 na RTX com Worker e 2 ms, a janela a 759 px repetiu o índice 2 em 86/302 tomadas da base. Na Maratona 1920×1080 sem queda, índices 22 e 28 em 89/302 e 100/302. A matriz passou para r5-rtx-2-9-w0 na mesma unidade. A [verificação A34](ALCANCE.md) não encontrou cenário adicional acessível na interface.

Às 22h23 de 16/12, 35/48 séries completas, 29.482/29.482 comparações aprovadas. A R5 na RTX com DPR 2, 9 ms e Worker parou às 22h10 no índice 88 de editor/zoom/9. A candidata deu ef6cb7df, ausente das 305 tomadas originais. O segundo lote de 300 controles da base em trios sincronizados, sem espera extra, reproduziu ef6cb7df nas tomadas 49 e 291. Estado e câmera iguais nos 89 quadros. Frequências acumuladas no último quadro de zoom, 600 f0f9f762, 3 bf19b2b2 e 2 ef6cb7df. Contra f0f9f762, o RGBA de ef6cb7df difere em 5.121 pixels de 1920×1280, com diferença máxima de 22 níveis de canal.

Para repetir esse segundo lote, após a interrupção e antes de retomar a matriz, execute na raiz do ensaio `bash r/lancar.sh "$PWD" zoom python3 -I "$PWD/r/controles.py" "$PWD/visual" r5-rtx-2-9-w1 editor/zoom/9 88 300 0`. Espere a saída da unidade, confira o total e arquive com `bash r/arquivar.sh "$PWD"` para incluir os controles. A retomada às 22h21 preservou os 24 casos e mediu só os dois restantes, 26 casos distintos. O histórico inclui uma linha de falha seguida da saída zero da mesma série. Conte séries únicas com saída zero. A fila agora está em f73-rtx-2-9-w1. A unidade leve gude-r8c-observar arquiva as séries fechadas e sai ao terminar a matriz.

Às 23h34min54, a matriz terminou em SwiftShader com 48 séries aprovadas. Às 23h37, dois trios da base recuperaram as cópias RGBA que faltavam dos índices 57 do zoom e 19 da Maratona. O comando usado antes do arquivamento final foi `bash r/lancar.sh "$PWD" copias /usr/bin/bash "$PWD/r/copias.sh" "$PWD"`. Os trios entram na contagem final. O índice 88 do zoom ficou em 2/608.
