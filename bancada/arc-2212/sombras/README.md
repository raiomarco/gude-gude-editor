# Etapa extra: a F121 no primeiro quadro 3D

Pergunta: a `v297/sombras-direita` (217e8843) deixa mais rápido o primeiro quadro 3D do Testar em pista com muitas pedras? Só tempo, contra a v2.97 (d0b95eca).

```powershell
pwsh -NoProfile -File bancada/arc-2212/sombras/sombras.ps1 -Iniciar
```

Pode ser lançada logo depois da fila principal: ela espera o `fila.FIM` desta janela e nenhum processo da fila vivo. Se a fila for relançada, encerra o que abriu, descarta o bloco e volta a esperar. Para às 04h54, faz commit por cenário e grava `sombras.FIM`. Repetir o comando retoma. Sem nenhuma medição, não faz commit.

- **Principal:** do início do 3D (`inicia3d`) até a leitura de 1 pixel do primeiro quadro (`lido`). Saem também o clique até `lido`, `criarDesenho` e o desenho com a pintura.
- **Desenho:** 6 blocos de 4 por cenário, A/B/B/A e B/A/A/B, um Chrome novo por tomada, 1280×720, DPR 1, 200 bolinhas, semente fixa, sem Worker. Contas e regra de carga iguais às da fila. Os seis cenários estão em `cenarios.json`.
- **Renderizador:** cada tomada grava e confere (SwiftShader com canvas em software, ou a RTX com canvas acelerado); se vier outro, é erro.
- **Cima4:** mede 37.399 × 51.950 e não cabe no campo de 32.000 do editor, que recusa o Testar. A sonda dispensa só esse erro, igual nos dois lados (`foraDoCampo: true` no dado). Ninguém chega a esse estado pelo editor; a tudo-caro é o caso real.
- **Ordem e decisão** (Liderança GUDE, 22/12/2026): 2, 4, 6, 1, 3, 5. A tudo-caro decide a F121; a cima4 é só teste do desenho e sai marcada assim no resumo. Cenário cortado às 04h54 vale pelos blocos completos.

Resumo: `node bancada/arc-2212/sombras/dados.mjs resumir`. Teste do lançador, sem Chrome: `pwsh -NoProfile -File bancada/arc-2212/sombras/testar.ps1`. O `ensaio/` é só de funcionamento e fica fora do resumo.
