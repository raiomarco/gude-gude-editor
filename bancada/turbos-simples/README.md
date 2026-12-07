# F70 · A página com o recorte ainda não passou na prova de pixels

Em 06/12/2026, a candidata `b387c67` virou a branch local `otimizado-2.7-simples`. A página `b6c7af1` partiu de `59620a4`, inclui o recorte só em `otimizado/editor.js` e `otimizado/externo.js`, e conserva `original/` byte a byte. Nenhuma branch foi enviada.

## Falha da página em software

Na página, Testar, Maratona, o Simples divergiu em **48/64 quadros em DPR 1** (até 4 pixels por quadro) e **16/64 em DPR 2** (até 2 pixels), diferença máxima de 1 nível por canal. As poses coincidiram. Cada DPR cobre Worker ligado e desligado e com e sem queda. O 3D passou em 128/128 quadros. Na página anterior `59620a4`, o primeiro caso passou com 0 diferenças; os demais casos foram validados na F65c. O Chromium 159 usou Canvas e rasterização em software, CPUs 20–27, Node na CPU 2 e limite de 4 GiB. As diferenças também ocorreram depois do primeiro quadro; a exceção de quadro de carregamento instável não se aplica.

O roteiro da F63 foi adaptado só para continuar a coletar depois de uma divergência; seu código de saída não é uma aprovação. [Matriz completa em software](evidencias/pagina-software-testar.jsonl) · [primeira captura](evidencias/pagina-candidata.jsonl) · [controle parcial](evidencias/pagina-controle-parcial.jsonl). Na RTX, o Testar passou em 256/256 quadros, nos dois DPRs, com e sem Worker e queda, em simples e 3D. [Prova RTX](evidencias/pagina-rtx-testar.jsonl). O editor em software passou em 1.784/1.784 quadros nas oito combinações ([amostras](evidencias/pagina-software-editor.tar.gz)). O editor na RTX também passou em 1.784/1.784 quadros nas oito combinações. A coleta foi dividida em duas etapas para priorizar o PR isolado. [Primeira etapa](evidencias/pagina-rtx-editor-parcial.tar.gz) · [etapa restante](evidencias/pagina-rtx-editor-restante.tar.gz).

## Recorte independente

`pr/turbos-simples` está em `d6432dd`, baseado em `0741412`, com autor e committer Marco Antonio Leal Lobão. O recorte precisou extrair a função `porPiso` já embutida na v2.7 para compartilhá-la com o novo caminho. A alteração ficou restrita a `editor.js` e `externo.js`; a física reproduziu **43/43** referências da v2.5 já validadas para a v2.7 ([registro](evidencias/fisica.log)). Em software, os quatro casos Simples de DPR 1 e 2 e relógio 2 e 9 ms passaram, com referências repetidas e 10 quadros por tomada. Na RTX, os oito casos em simples e 3D, DPR 1 e 2 e relógios de 2 e 9 ms, passaram: houve cinco referências nos quatro casos em que o primeiro quadro variou, com a candidata igual a uma delas, e os demais quadros coincidiram. Em software, os quatro casos 3D também foram iguais, com duas referências e dez quadros por tomada. [Amostras RTX](evidencias/pr-rtx.tar.gz) · [3D em software](evidencias/pr-software-3d.jsonl.gz). [Amostras](evidencias/pr-software-parcial.jsonl.gz). A descrição está em [DESCRICAO.md](DESCRICAO.md).

`git merge-tree --write-tree` foi executado contra todas as branches locais `pr/*`, incluindo rascunhos. Deu conflito com `pr/caminhos-simples-queda` em `editor.js` e `externo.js`, com `pr/pas-rapidas` em `fisica.js` e com `pr/queda-ladrilhos` em `desenho.js`. As duas últimas têm ancestral comum anterior à v2.7; os conflitos não demonstram uma sobreposição direta com o recorte. As demais passaram no merge-tree. [Branches e SHAs](evidencias/branches-pr.txt) · [resultados](evidencias/merge-tree.tsv).

## Medição em janela na v2.7

No surge, Chromium 159 em janela X11, software, DPR 1, perfil B (CPU 4×), Maratona, 1.000 bolinhas, sem queda e sem Worker. Cinco pares em ordem alternada, com duas tomadas da base por par e 6,2 s nominais por tomada. A mediana da base foi **11,1 FPS** e a da candidata **13,8 FPS**; o ganho pareado mediano foi **22,9%**, com 5/5 pares favoráveis. O maior A/A foi **34,6%**, acima do ganho: esta medição isolada não distingue o ganho do ruído. O p95 caiu de 110,4 para 80,3 ms, também dentro do A/A. Não há medição de outras pistas nem com queda nesta frente.

O roteiro adapta a janela da F69 à v2.7 sem Worker: as duas bases e a candidata usam o mesmo motor original e a mesma preparação da pista; Node na CPU 2, Chromium nas CPUs 20–27 e escopo de 4 GiB. A coleta foi encerrada após os cinco pares completos desse cenário. [Amostras](evidencias/janela-b.jsonl).

Para reproduzir essa janela, crie um diretório temporário vazio e use um por vez, respeitando a fila da máquina:

```bash
systemd-run --user --wait --collect --unit=gude-f70-janela-b --working-directory="$PWD" \
  --property="StandardOutput=append:$TEMP_F70/janela.jsonl" \
  /usr/bin/bash bancada/turbos-simples/roteiro-janela/executar.sh \
  janela b "$TEMP_F70" d6432dd '^cima4-normal-1$'
python3 -I bancada/turbos-simples/roteiro-janela/resumir.py tempo "$TEMP_F70/janela.jsonl"
```
