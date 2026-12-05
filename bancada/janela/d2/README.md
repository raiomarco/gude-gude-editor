# D2 — Os dois candidatos ganham em partes do quadro e têm regressão em janela

Os dois A/B partem de `0741412`. Cada alvo acrescenta um commit à v2.7, `20ef72f` para os caminhos e `7d258f1` para os turbos. O roteiro usa a bancada da F31 e carrega cada jogo dos objetos Git locais.

## Resultado em janela

Os caminhos ganharam no p95 da principal nos três pares de cada um dos oito cenários com queda. Perto, em DPR 1, o p95 foi de 12,8 → 4,0 ms na Maratona e 29,2 → 7,2 ms em Tudo Caro. O p95 de rAF ficou entre 16,7 e 16,8 ms nas medianas dos oito cenários. Os oito controles sem queda ficaram com 0% de intervalos acima de 20 ms na mediana dos pares, sem aumento consistente no p95 da principal.

O primeiro corte da Maratona de perto, DPR 1, passou de 16,0 → 18,3 ms na primeira série, com resultado misto. Na repetição, **piorou nos três pares, de 15,9 → 17,7 ms**. Os pares foram 15,9 → 17,7, 12,5 → 17,0 e 18,7 → 27,0 ms. A preparação dos caminhos ocorre nesse quadro. Essa regressão impede a descrição de PR.

Os turbos reduziram o p95 da principal na Maratona inteira sem queda, DPR 2, de 24,1 → 21,7 ms. Em Tudo Caro inteira com queda, DPR 2, **pioraram nos três pares, de 30,8 → 40,4 ms**. Os pares foram 36,2 → 40,4, 30,8 → 47,7 e 29,5 → 40,1 ms. Nessa cena, o p95 de rAF foi 50,0 → 50,0 ms e os intervalos com vsync perdido foram de 64,3% → 78,6%, com variação entre pares. A regressão impede a descrição de PR. Em Portal e encontro, com zero turbos, os quatro controles tiveram resultado misto ou empate.

No zoom centrado no primeiro turbo, o p95 da principal variou entre os pares nas duas pistas. A cadência ficou em torno de 16,7 ms. [Matriz completa](matriz.md) · [Tempos por quadro](dados/).

No perfil em janela de Tudo Caro inteira, DPR 2 e sem queda, gerar a nova fase dos 18 turbos caiu de 20,6 → 3,4 ms no quadro 7 e 14,5 → 2,3 ms no quadro 29. Na Maratona, com sete turbos, caiu de 2,9 → 1,0 ms e 7,4 → 0,9 ms. São duas trocas medidas em um par instrumentado por pista. O veredito de desempenho vem das tomadas sem instrumentação. [Tempos do perfil por quadro](dados/perfil-turbos.jsonl.gz).

## Provas

**Caminhos.** Os 924 quadros de 22 cenários reproduziram os pixels da v2.7. Os comandos de piso, parede, poste e obstáculo coincidiram nos 54 cortes verificados. Na Cima1, nos dois DPRs, a camada saiu nos quadros 5, 21 e 37 e voltou nos quadros 15 e 31. [Hashes e transições dos caminhos](dados/pixels-caminhos.jsonl.gz).

**Turbos.** Os 1.008 quadros de 24 cenários reproduziram os pixels da v2.7. Os 18 turbos de Tudo Caro e os sete da Maratona trocaram de fase juntos nos quadros 7 e 29 nas vistas inteiras sem queda, nos dois DPRs. Com a câmera fixada no novo zoom após o quadro 18, os dois lados passaram pelos mesmos degraus de escala e mantiveram os hashes. [Pistas com turbo](dados/pixels-turbos.jsonl.gz) · [Controle sem turbo](dados/pixels-sem-turbo.jsonl.gz) · [Zoom em movimento](dados/pixels-zoom-turbo.jsonl.gz) · [Zoom estabilizado](dados/pixels-zoom-estavel.jsonl.gz).

**Física.** Cada candidato reproduziu os 16 casos com queda e as oito corridas de 60 s da v2.7 com o conferidor da `bancada-2.7`. Os estados intermediários e as assinaturas finais coincidiram nos 48 casos comparados. [Saída do conferidor](dados/fisica.log.gz).

## Conflitos locais

O `git merge-tree` apontou conflito entre caminhos e `pr/testar-ciclo` em `externo.js`. O rascunho muda `camadasDoTeste` para `let` para poder reinicializá-la, no mesmo trecho em que o patch de caminhos acrescenta o recorte por simulação. Os demais merges par a par passaram, inclusive entre os dois candidatos. `pr/postes-topos` ainda não estava disponível. [Branches e SHAs do teste](conflitos.tsv).

## Como foi medido

No surge (i9-13980HX, RTX 4090 Laptop), Chromium 157.0.8103.38 em ANGLE/Vulkan e X11 no Xvfb de 2.800 × 1.800 × 24. O navegador e seu processo de GPU ficaram nas CPUs 12–13 e 16–19 dentro do escopo de 4 GiB. Node 26.13.1 na CPU 21. Viewport de 1.280 × 720 CSS, 1.000 bolinhas e DPR 1 ou 2. Cada cenário teve três pares com ordem alternada, 12 quadros de aquecimento e 42 medidos.

Foram 240 tomadas e 10.080 quadros medidos entre 04h28 e 04h38 de 05/12/2026, no horário de Brasília. Load de um minuto entre 5,2 e 18,2. A sonda anterior, feita com o preparo dos caminhos antecipado no aquecimento, ficou fora dos números publicados.

A janela mede a rasterização acelerada e a cadência do compositor. O headless tem outro custo de composição e leitura e serve aqui para comparar pixels. O p95 da principal inclui aplicação do retrato, recorte quando há um corte e desenho. Cada lado gera o próprio retrato de física com a mesma semente antes da medição. O p95 do intervalo vem dos callbacks de `requestAnimationFrame`. Qualquer intervalo acima de 20 ms conta como um intervalo com vsync perdido, seguindo a A7.

A queda é agendada pela bancada. Na v2.7, a bancada aplica o recorte dos blocos caídos no simples. No candidato, o próprio pintor recebe o mesmo conjunto e prepara os caminhos no primeiro corte. Os cortes ocorrem nos quadros 5, 13, 21, 29 e 37. O controle sem queda usa o mesmo roteiro de câmera e o ponto de partida da corrida normal.

As tabelas usam a mediana dos três p95 e das três proporções de intervalos com perda. A coluna de primeiro corte usa a mediana dos três quadros 5. A de demais cortes usa a mediana dos quadros 13, 21, 29 e 37 em cada tomada. O veredito de cada métrica exige o mesmo sinal em todos os pares e uma margem de 1 ms na principal e nos cortes, 15 ms no p95 de rAF ou 10 pontos percentuais nos intervalos com perda. Resultados que passam a margem em parte dos pares aparecem como mistos.

## Reprodução

Execute da raiz do repositório. `PLAYWRIGHT_MODULE` aponta para o Playwright local. O roteiro da janela registra e retira a carga de `~/liderancas/carga.tsv` sob o lock compartilhado.

```bash
export PLAYWRIGHT_MODULE=/caminho/do/node_modules/playwright
roteiro=bancada/janela/d2/rodar.sh
saida=$(mktemp -d)
filtro_turbos='/1000/3d/[12]/(toda/(normal|queda)|zoom/normal)$'
filtro_sem_turbo='/1000/3d/[12]/(toda|zoom)/normal$'
filtro_primeiro='^cima4/1000/simples/[12]/(perto|arrasto)/queda$'
filtro_zoom='/1000/3d/[12]/zoom/normal$'

"$roteiro" --saida "$saida" --alvo 20ef72f --repetir-cenario --repeticoes 3 --quadros 42 \
  --filtro '/1000/simples/[12]/(perto|arrasto)/' > "$saida/caminhos.jsonl"
"$roteiro" --saida "$saida" --alvo 7d258f1 --repetir-cenario --repeticoes 3 --quadros 42 \
  --filtro "$filtro_turbos" > "$saida/turbos.jsonl"
"$roteiro" --saida "$saida" --alvo 7d258f1 --repetir-cenario --repeticoes 3 --quadros 42 \
  --portal --filtro "$filtro_sem_turbo" > "$saida/sem-turbo.jsonl"
"$roteiro" --saida "$saida" --alvo 20ef72f --repetir-cenario --repeticoes 3 --quadros 42 \
  --filtro "$filtro_primeiro" > "$saida/primeiro-corte.jsonl"
"$roteiro" --saida "$saida" --alvo 7d258f1 --repetir-cenario --repeticoes 3 --quadros 42 \
  --foco-turbo --filtro "$filtro_zoom" > "$saida/zoom-turbo.jsonl"
python3 bancada/janela/d2/resumir.py "$saida"/{caminhos,turbos,sem-turbo,primeiro-corte,zoom-turbo}.jsonl
"$roteiro" --saida "$saida/perfis" --alvo 7d258f1 --perfil --repeticoes 1 --quadros 42 \
  --filtro '/1000/3d/[12]/toda/normal$' > "$saida/perfil-turbos.jsonl"

"$roteiro" --saida "$saida" --alvo 20ef72f --prova --headless --repeticoes 1 --quadros 42 \
  --intervalo-corte 16 --pistas cima4,tudo-caro,cima1 \
  --filtro '^((cima4|tudo-caro)/1000/simples/[12]/(.+/queda|perto/normal)|cima1/1000/simples/[12]/toda/queda)$' \
  > "$saida/pixels-caminhos.jsonl"
"$roteiro" --saida "$saida" --alvo 7d258f1 --prova --headless --repeticoes 1 --quadros 42 \
  --filtro "$filtro_turbos" > "$saida/pixels-turbos.jsonl"
"$roteiro" --saida "$saida" --alvo 7d258f1 --prova --headless --repeticoes 1 --quadros 42 \
  --portal --filtro "$filtro_sem_turbo" > "$saida/pixels-sem-turbo.jsonl"
"$roteiro" --saida "$saida" --alvo 7d258f1 --prova --headless --repeticoes 1 --quadros 42 \
  --foco-turbo --filtro "$filtro_zoom" > "$saida/pixels-zoom-turbo.jsonl"
"$roteiro" --saida "$saida" --alvo 7d258f1 --prova --headless --repeticoes 1 --quadros 42 \
  --foco-turbo --fixar-zoom-apos 18 --filtro "$filtro_zoom" > "$saida/pixels-zoom-estavel.jsonl"
bancada/janela/d2/fisica.sh "$saida/fisica" > "$saida/fisica.log"
```

O ensaio de pixels compara o SHA-256 do RGBA de cada quadro. Também compara a transição das camadas no simples e a fase e escala dos turbos em 3D. Os cortes a cada 16 quadros dão tempo à camada do simples para voltar entre cortes quando ela cabe. O conferidor veio da `bancada-2.7` (`d7d9966`). Ele grava a referência da v2.7 e compara cada candidato isolado em 16 casos com queda e oito corridas de 60 s, com estados intermediários e assinatura final.
