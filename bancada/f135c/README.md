# F135c • Lados em lotes no editor

Provas adaptadas de origin/aud/f135 (988b20b6). Node 26.15, Playwright Core 1.66.1, Chromium 159 no Xvfb, DPR 1. Execute na raiz da bancada. Confira o resultado de ganho500 antes de prosseguir.

```bash
npm install --no-save --no-package-lock playwright-core@1.66.1
f=bancada/f135c
bash "$f/mescla.sh" v297/lados-ociosos arvores
bash "$f/serie.sh" arvores ganho500
node "$f/resumo.mjs" "$f/dados/ganho500.log"
# Somente se o Testar aos 500 ms passar nas duas pistas
bash "$f/serie.sh" arvores ganho0 lados fisica corrida0 corrida500 software rtx
node "$f/resumo.mjs" "$f"/dados/{ganho0,ganho500,corrida0,corrida500,software,rtx}.log
```

A é a árvore da mescla de reuso-editor e lados-faixas. B é a candidata. V é d0b95eca. W indica mescla com worker-testar. Cada tomada abre outro Chromium e registra load1. Na medição de tempo o relógio é real, os quadros ficam na fila e o clique mede o trecho síncrono. Após girar e desfazer/refazer, o último desfazer restaura uma geometria válida. A espera começa após essa edição. A sonda envolve o callback lote e registra sua duração de parede, incluindo pausas do navegador. As colunas do resumo são medianas independentes dos sete trios, em ordem M, B, B−M (ms), ganho e ruído (%).

Para imagens e corridas, os quadros são manuais e o relógio do jogo fica fixo, exceto dentro dos lotes. A prova de imagem lê RGBA só na bancada. A oficial Cima4 excede o campo. O roteiro exige a recusa e só então libera a área na instrumentação das duas versões para alcançar o Testar. A corrida muda também o tema e verifica o checkpoint após os 3600 passos.

## Resultado • parada pelo critério (i)

Produto 94e492d82a67c497b42be37c21b8de73d2aa2343. Dependências reuso-editor 389067ee e lados-faixas b1b9fe0d. As 17 mesclas isoladas e a conjunta passaram. A árvore conjunta está em dados/mescla.log. Nenhum push ou PR.

| Pista | Operação | M ms | B ms | B−M ms | Ganho % | Ruído % |
|---|---|---:|---:|---:|---:|---:|
| Tudo Caro | Abrir | 260,65 | 240,40 | −63,25 | 19,85 | 13,62 |
| Tudo Caro | Girar | 174,85 | 123,20 | −67,80 | 35,57 | 8,69 |
| Tudo Caro | Desfazer e refazer | 234,85 | 162,50 | −63,15 | 34,42 | 20,45 |
| Tudo Caro | Testar 500 | 15,10 | 17,20 | +0,80 | −6,06 | 6,62 |
| 198 canhões | Abrir | 491,75 | 456,20 | −43,50 | 8,06 | 16,30 |
| 198 canhões | Girar | 432,45 | 397,40 | −18,50 | 4,22 | 32,97 |
| 198 canhões | Desfazer e refazer | 690,20 | 697,10 | +5,25 | −0,76 | 16,20 |
| 198 canhões | Testar 500 | 233,45 | 225,40 | +20,80 | −11,67 | 10,15 |

Nas 14 tomadas B a pista já estava pronta e foi reutilizada. A mediana das diferenças por trio foi +20,80 ms nos 198 canhões, mesmo que a diferença entre as medianas isoladas tenha outro sinal. Load1 de 22,76 a 26,16. O orçamento de 0,8 ms com consulta a cada 16 paredes e espera inicial de 32 ms produziu máximos de 2,9 e 2,4 ms. Isso não garante um teto contra preempção ou coleta de lixo. Os ganhos da Tudo Caro ficaram abaixo dos relatados para F135b e nos 198 canhões não superaram o ruído.

| Ensaio | Commit | Maior lote ms | Testar Tudo Caro ganho / ruído % | Testar 198 ganho / ruído % |
|---|---|---:|---:|---:|
| inicial.jsonl | fd1aa1f4 | 5,0 | 4,24 / 12,47 | 2,71 / 10,38 |
| segunda.jsonl | 3649fce4 | 4,4 | −1,65 / 12,54 | −1,11 / 3,16 |
| terceira.jsonl | 8d2849f4 | 8,8 | −3,77 / 10,99 | 3,01 / 9,73 |
| ganho500.log | 94e492d8 | 2,9 | −6,06 / 6,62 | −11,67 / 10,15 |

A série final excedeu o ruído nos 198 canhões. Conforme a regra de parada, não rodei 0 ms, física, interrupções, corrida nem imagens. Os roteiros dessas provas ficam sem validação. A correção da Cima4 retira a garantia antecipada do editor e deixa a escolha da pista em externo.js. Também ficou sem prova de execução.
