# F137 — choques no ar

Base direta d0b95eca (v2.97), grade dd4bd869, grade com cache 638a44b9.
Execute na raiz de aud/f137 com esses objetos Git disponíveis. A bancada tem
arquivos do jogo de outra revisão. O roteiro de Chromium lê a v2.97 por
git show e troca apenas editor.js, único arquivo modificado nas candidatas.
O Playwright intercepta a origem local inteira. Não precisa de servidor.
Use PLAYWRIGHT_CORE para indicar o index.mjs do playwright-core e CHROMIUM
para outro executável.

## Reprodução em série

```bash
bash bancada/f137/mescla.sh 638a44b9
bash bancada/f137/carga.sh limites node bancada/f137/limites.mjs
bash bancada/f137/carga.sh fisica bash bancada/f137/fisica.sh /caminho/da/candidata
bash bancada/f137/rodar.sh
```

Para baterias longas, use systemd-run --user --collect com --working-directory
apontando à raiz desta bancada, MemoryMax=4G e saída em arquivo. rodar.sh
exige imagem.jsonl e ganho.jsonl ausentes para não misturar séries.
Cada linha é uma tomada com o load1 inicial. Para conferir os resultados,
rode `node bancada/f137/resumo.mjs imagem imagem.jsonl` ou
`node bancada/f137/resumo.mjs ganho ganho.jsonl`. A comparação exige
igualdade estrita, inclusive entre as cinco repetições da base. Em caso de
divergência, interrompa a aprovação e investigue antes de aceitar variantes.

## O que mede

- A sequência usa semente 137, histórico real, seleção de canhões e quadros
  explícitos a cada 500 ms. Registra SHA-256 dos bytes UTF-8 de JSON.stringify
  de avisos e choques completos e do RGBA do ed-tela em software, DPR 1.
  O teste cria um cruzamento, move o começo por cima e para longe do par
  e depois sorteia a ordem das edições e os alvos em cinco ciclos.
- O ganho mede o tempo síncrono da ação no editor (montagem, análise e
  atualização da interface, sem o quadro agendado). Há um Chromium novo por
  pista e tomada. Abre a pista original, gira um canhão, copia, apaga um
  canhão, cola de verdade e desfaz/refaz a colagem. A Cima4 tem 276 blocos.
  Após girar, uma remoção auxiliar fora do cronômetro preserva todos os
  canhões e reduz a pista a 200 blocos. A remoção medida libera a vaga de
  colagem nas três pistas.
- Cada candidata tem sete trios próprios. Os ímpares usam A/B/A′ e os pares
  A′/B/A, invertendo também a ordem das candidatas. As colunas do resumo
  são as medianas independentes de M=(A+A′)/2, B, 100×(M−B)/M e
  100×|A−A′|/M. Ganho positivo indica redução do tempo.

## Dependências do cache

blocos.js transforma gatilho, de e dir. tartaruga.js define altura e a área
de pouso. Com área, a projeção usa perto, longe e lado. Sem área, usa
velocidade e duração. A chave copia os valores transformados, comparados
com Object.is. RAIO, ELEVACAO_DO_CANHAO e a amostragem são constantes.
O par é orientado e depende das identidades dos dois voos. Apenas a última
montagem é retida. Tema e paredes não entram diretamente na interseção.
Os pisos atuais são testados a cada análise e o contorno usa os IDs atuais.
A abertura e o fechamento descartam os voos.

## Série do surge em 21/12/2026

Chromium 159.0.8154.58 (Arch Linux), Node 26.15.0, viewport 1280 × 900.
Em resultados/ estão as séries brutas, as medianas (M e B em ms, ganho e
ruído em %), a física, os casos de limite e a mescla. A saída e os pixels
coincidiram nos 53 estados de Tudo Caro, 54 de Cima4 e 53 de Canhões 198,
com cinco tomadas de cada uma das três versões. A mudança do chão no
cruzamento controlado trocou “continuam” por “caem da pista” na Cima4 e em
Canhões 198. Em Tudo Caro o par continuou sobre piso.

O ganho mais consistente apareceu nos 198 canhões. Com ambas as mudanças,
as medianas de ganho das edições ficaram entre 40,63% e 52,24%. Nas outras
pistas prevaleceu o ruído. Na Cima4, desfazer e refazer juntos tiveram
ganho de −4,54% com ruído de 4,19%.
