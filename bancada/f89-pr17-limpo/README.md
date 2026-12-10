# F89 — limpeza do Worker do Testar na v2.9

A prova compara a candidata `b0408a664ca9bb97fdaac4adc48465f0fdafe2be` com a v2.9 `a174470d51e4f44d5e3caeb6bd2ff93d963ee6b9`. A limpeza parte do Worker `5595e947cd1c2eb7aa2efa4fd9114a82eda6085f`. O diff de produção está em [diff-stat.txt](evidencias/diff-stat.txt) e a sintaxe dos quatro arquivos em [sintaxe.log](evidencias/sintaxe.log).

## Resultado parcial de 10/12/2026

| Prova | Igual / total |
| --- | ---: |
| Física sem Worker | 44/44 |
| Física com Worker | 44/44 |
| Fita do Testar, RTX DPR 1, sem e com Worker | 214/214 em cada modo |
| Fita do Testar, RTX DPR 2, sem e com Worker | 214/214 em cada modo |
| Fita do Testar, SwiftShader DPR 1, sem e com Worker | 214/214 em cada modo |
| Fita do Testar, SwiftShader DPR 2, sem e com Worker | 214/214 em cada modo |
| Seis cortes, SwiftShader, DPR 1 e 2 e custos de 2 e 9 ms | 1.488/1.488 |
| Seis cortes, RTX | Pendente da recuperação da placa |

As fitas completas e os seis cortes do SwiftShader somam **3.200/3.200 quadros com RGBA, câmera efetiva e estados iguais**. O SwiftShader também passou nas 16 aberturas da F85. [Resumo verificado](evidencias/resumo-parcial.json)

Na Maratona, o Worker levou a mediana de **13,9 a 25,6 FPS**, com ganho pareado mediano de **94,6%** e variação A/A mediana de 12,1%. A rodada histórica de 5595e94 havia medido 20,6 a 39,1 FPS e ganho pareado de 123,8%. [Três pares de FPS](evidencias/fps.jsonl.gz)

A RTX registrou Xid 119 às 05h50 e entrou em estado de reset às 05h51. Na quarta tomada da F85 a 2 ms, Tudo Caro em DPR 2 sem Worker, os 93 hashes da candidata coincidiram com os do segundo controle da v2.9. Os controles da v2.9 divergiram entre si em todos os 93 quadros. O Chromium passou a reportar Intel nos três lançamentos subsequentes, que foram rejeitados antes das capturas. A rodada inteira da F85 na RTX fica pendente de uma nova execução após a recuperação da placa. [Falha da RTX](evidencias/rtx-falha.log) · [Quatro tomadas para diagnóstico](evidencias/extra-rtx-w0-2-interrompida.jsonl.gz)

## O que os roteiros exercitam

- A física usa as cinco referências de `origin/bancada-2.9`. Sem Worker, roda o `conferir.mjs` original. Com Worker, a mesma conferência roda em um `worker_threads` do Node. O adaptador da bancada chama diretamente o manipulador real de `criar`, `largar`, `produzir`, `assinatura` e `liberar`. O acesso ao mundo Rapier permite aplicar as agendas sintéticas do conferidor e ler os mesmos resumos intermediários, grades e contadores. A prova X11 usa o Web Worker real da página e confere os retratos recebidos.
- A fita R5 opera o Testar sem cortes de bloco. Ela passa pela abertura, botão e porta até abrir, largada, zoom, pausa, câmera lenta, Recomeçar, Voltar e reabertura. A captura registra a câmera efetiva de cada quadro de Simples e 3D. A seleção da R5 inclui uma fita 3D de Cima1 e repete a abertura da Maratona na RTX pelo menos cinco vezes.
- Nas seis quedas da F85, a mesma função `cortar` de `pagina-f85.mjs` agenda os mesmos cortes nas duas versões. A v2.9 e a candidata sem Worker acionam `fisica.js` diretamente. Quando a candidata roda com Worker, o servidor da prova fornece o adaptador para acionar a mesma função no mundo Rapier do Worker. O adaptador mantém o histórico de passos da bancada para cortar na fronteira exibida. O desenho do commit roda sem alteração de renderização pelo adaptador. Os ganchos de captura e câmera são da F85 e a referência da v2.9 foi produzida na mesma rodada.
- Cada combinação da F85 inclui Maratona e Tudo Caro com três cortes de câmera seguindo e três de câmera parada por pista. A fita mede início, meio e fim do tremor e cinco quadros depois do corte. O conferidor exige a mesma câmera efetiva, física e hash RGBA quadro a quadro.
- A medição de FPS reaproveita os três pares com A/A da R5. É feita no Simples da Maratona com 1.000 bolinhas, janela X11 em Xvfb, DPR 1, raster SwiftShader e CPU 4× via CDP. Cada tomada mede cerca de 2,5 s de corrida.
- O teste do prazo usa um Worker simulado para provocar o timeout de 20 s, entregar mensagens fora de rodada e confirmar o cancelamento do prazo no fechamento e no `pronto`.

## Reproduzir no surge

A partir do checkout de código, prepare uma pasta vazia em `/tmp` e passe os mesmos commits para os roteiros. Os lançadores conferem a carga e registram a rodada sob o lock compartilhado. Execute uma unidade por vez.

```bash
pasta=/tmp/gude-f89-provas
origem=/caminho/do/checkout-de-evidencias/bancada/f89-pr17-limpo/roteiros
sha=b0408a664ca9bb97fdaac4adc48465f0fdafe2be
mkdir "$pasta"
git archive origin/aud/f85-seis-cortes bancada/f85-seis-cortes/roteiros | tar -x -C "$pasta"
bash "$pasta/bancada/f85-seis-cortes/roteiros/preparar.sh" "$pasta"
for arq in pixels.mjs pagina.mjs; do
  rel=bancada/rodada-v2.9/$arq
  git show "origin/bancada-2.9:$rel" > "$pasta/prova/f81/$rel"
done
cp "$origem/"*.sh "$origem/"*.mjs "$origem/"*.py "$pasta/"
patch -d "$pasta/prova/f81" -p0 < "$origem/adaptacoes.patch"
mkdir "$pasta/fisica"
git archive "$sha" | tar -x -C "$pasta/fisica"
systemd-run --user --unit=gude-f89-fisica-matriz --collect --working-directory="$PWD" \
  --property=StandardOutput=append:/tmp/gude-f89-provas/fisica-matriz.log --property=StandardError=inherit \
  bash "$pasta/unidade.sh" fisica-matriz 'F89 física com e sem Worker' bash "$pasta/fisica-matriz.sh" "$sha"
# Aguarde a unidade de física encerrar antes de lançar a seguinte.
systemd-run --user --unit=gude-f89-imagem --collect --working-directory="$PWD" \
  --property=StandardOutput=append:/tmp/gude-f89-provas/imagem.log --property=StandardError=inherit \
  bash "$pasta/unidade.sh" imagem 'F89 X11 FPS e imagem' bash "$pasta/pixels.sh" "$sha"
# Depois da unidade de imagem
node "$pasta/timeout.mjs" "$pasta/fisica"
F89_EXIGIR=1 node "$pasta/resumir.mjs" "$pasta"
```
