# Bancada de desempenho (fork do raiomarco)

Roda o motor da corrida do editor (`fisica.js`, Rapier 2D 0.14) sem tela, em Node 22, nas 4 pistas oficiais.

```
node bancada/bench.mjs <pasta-do-repo> [pistas] [bolinhas] [segundos]
node bancada/bench.mjs . cima1,cima2,cima3,cima4 200,1000 60
```

Cada linha sai em JSON: ms por passo (média, p50, p95, p99, máx), passos acima de 16,7 ms e a `assinatura()` final.

**Regra de ouro:** toda otimização tem de dar a MESMA assinatura do original (mesma pista, mesma semente 123456789, mesmo número de passos). A física é aprovada pelo Felps e não pode mudar.

Perfil de CPU: `node --cpu-prof --cpu-prof-dir=prof bancada/bench.mjs . cima4 1000 20 && node bancada/top.mjs` (rodar de dentro da pasta onde está `prof/`).

## Linha de base (02/12/2026, container de 2 vCPU, Node 22, commit c0bf620)

| pista | bolinhas | ms/passo médio | p95 | p99 | passos > 16,7 ms | assinatura |
|---|---|---|---|---|---|---|
| cima1 | 200 | 0,94 | 1,83 | 3,36 | 0 | a9dbddff |
| cima1 | 1000 | 5,25 | 7,68 | 9,63 | 0 | 882d530b |
| cima2 | 200 | 0,94 | 1,75 | 2,56 | 1 | c27f23de |
| cima2 | 1000 | 5,29 | 8,26 | 10,32 | 1 | 5d50e853 |
| cima3 | 200 | 1,37 | 2,18 | 4,10 | 1 | 383d19ec |
| cima3 | 1000 | 7,23 | 10,28 | 12,95 | 6 | 09d81ae1 |
| cima4 | 200 | 2,91 | 4,51 | 7,36 | 6 | 1638a67c |
| cima4 | 1000 | 13,88 | 18,64 | 31,74 | 307 | 4540ee44 |

60 s de corrida (3600 passos) depois da largada. Orçamento: 16,7 ms por quadro para física + desenho; o laço do editor faz até 4 passos por quadro quando atrasa, e acima disso a corrida fica em câmera lenta.

## Perfil (cima4, 1000 bolinhas, 20 s)

- 42% em JS do jogo (`fisica.js`): `distanciaAoSegmento` 14%, `dentroDoPoligono` 8%, `varrerPasRapidas` 5%, `passo` 4%
- 21% na cola JS do Rapier (wasm-bindgen): `__wrap` 15%, `__destroy_into_raw` 5% — objetos criados a cada `translation()`/`linvel()`/`rotation()` por bolinha por passo
- 7% coletor de lixo (consequência do item acima)
- só ~28% é a física em WASM de verdade

## F8 parede da morte

### Regra relatada pelo Marco em 02/12, às 01h37 de Brasília

Abra o editor com `?parede=1` e use **Testar → Largar**. Acrescente
`&timer=agora` para disparar o minuto na largada. A semente é 123456789
por padrão. `&semente=91`, por exemplo, repete outra largada.

- **Início e velocidade.** A chegada da primeira bolinha inicia o minuto.
  A parede percorre todo o `pista.caminho` em 3.600 passos de física.
  A velocidade em px/s é o comprimento da polilinha ÷ 60. Em `cima4`,
  são 369.606,73 px e 6.160,11 px/s. Aos 30 s, ela está em 50% da pista.
- **Quem ela pega, a confirmar pelo VOD/Felps.** Ao fim de cada passo, depois de chegadas, quedas e
  pousos, projeta o **centro** da bolinha viva no segmento mais próximo.
  Se esse progresso for estritamente menor que o da parede, chama
  `eliminar`. Bolinhas em voo ou no cano ficam a salvo até voltarem ao chão.
- **Sinal no piso, a confirmar pelo VOD/Felps.** Frente perpendicular de 220 px e rastro vermelho da
  mesma largura, recortado pelos pisos. No modo simples e no 3D, a
  bolinha pega escurece para vermelho em 0,15 s e some em 0,7 s.

Na live, segundo o Marco em 02/12 às 01h46 de Brasília, o engasgo começa
quando a parede surge, com as bolinhas ainda longe, e persiste durante
o avanço. O relato das 01h14 menciona o cálculo da rota. O editor público tem
`distanciaNoCaminho`, a linha do meio, o gancho `antesDasBolinhas` e a
menção ao rastro vermelho. A busca da frente desde o início, o recorte
global por quadro e a invalidação dos ladrilhos são hipóteses avaliadas
neste protótipo. Os números abaixo medem a implementação deste editor.

### Curva do minuto e T0

`bancada/parede/curvas.mjs` usa a regra de 60 s. Prepara 0, 200 ou 1.000
bolinhas em posições válidas à frente, começa a física, mede 5 s antes de
ativar a frente e aborta a prova se a parede pegar alguém nos primeiros 5 s
depois de T0. A largada deslocada dá tempo para medir a parede antes de
contatos e conserva as colisões do Rapier. Os JSON incluem a contagem
de vivas no início e fim de cada segundo.

Chromium headless com ANGLE/Vulkan na RTX 4090 Laptop, CPUs 16–18.
O CDP confirma Canvas 2D, rasterização e composição acelerados. Superfície
de 1280×720 CSS, DPR 1 ou 2, desenho do Testar simples ou 3D, câmera na
pista toda ou acompanhando a frente a zoom 0,55. A física mede todos os
60 passos de cada segundo simulado. O desenho registra uma amostra a
cada 30 passos. O p95 de cada processo pode coincidir com o máximo pelo
número de amostras. Os tempos são da thread principal até entregar os
comandos ao Canvas. O custo exclusivo da faixa/rastro sai em
`desenho_parede_ms`. `quadros_acima_16_7` conta desenho acima de 16,7 ms
e `quadros_soma_acima_16_7` conta o desenho mais o passo associado.
Na câmera que segue, a posição avança os 30 passos entre cada quadro
amostrado. Isso inclui trabalho de ladrilhos da plataforma que entra no
desenho total. A coluna exclusiva mede a faixa e o rastro à parte.

| Candidata | Física | Desenho | Assinatura esperada da hipótese |
|---|---|---|---|
| a | Projeção global de cada viva com `distanciaNoCaminho` | Rastro incremental | 1. Degrau em T0 aumenta com o número de vivas. |
| b | Grade e baldes exatos | Rastro inteiro e recorte de todos os pisos a cada quadro | 2. Componente que cresce com o avanço, inclusive com zero bolinhas. |
| c | Grade e baldes exatos | Rastro incremental com o cache da pista separado | Referência otimizada. |
| d | Grade e baldes exatos | Só a faixa, com recorte global de pisos a cada quadro | 3. Custo do recorte por quadro com zero bolinhas, inclusive em T0. |

O caso a mantém o desenho de c, e b e d mantêm a física de c. Assim cada
comparação muda a parte que a hipótese testa. Os três comportamentos são
suposições sobre o código fechado. O custo de calcular quem está atrás
pode existir com a parede longe das bolinhas. A remoção só ocorre quando
há contato segundo a regra de progresso.

```sh
taskset -c 16-18 node bancada/parede/curvas.mjs "$URL_LOCAL" cima4 1000 a 1 curvas-cima4-1000-a-1.json 30 '^3d/toda/1$'
taskset -c 16-18 node bancada/parede/lote.mjs "$URL_LOCAL" "$PASTA_ESSENCIAL" 3 30 '/1$' '^(cima1|cima4)$'
python3 bancada/parede/resumir.py "$PASTA_ESSENCIAL" bancada/parede --essencial --exigir-completo
```

[Tabela do minuto e de T0](parede/tabelas.md) · [Curva da Maratona](parede/curva-cima4.svg) · [JSON da Maratona](parede/curvas-cima4.json).

O recorte essencial mede `cima1` e `cima4` com três repetições,
DPR 1 e as quatro combinações de modo e câmera. A física é cronometrada
na vista 3D da pista toda. As outras vistas repetem o estado da corrida
com baldes exatos, conferem assinatura final, contagens de vivas e mortes
por segundo e reutilizam as estatísticas da física. O desenho tem
medição nova em cada vista. Os JSON marcam `fisica_reutilizada` nesses casos.

Para estender a quatro pistas, DPR 1 e 2 e cinco repetições:

```sh
taskset -c 16-18 node bancada/parede/lote.mjs "$URL_LOCAL" "$PASTA_MATRIZ_COMPLETA" 5 30
python3 bancada/parede/resumir.py "$PASTA_MATRIZ_COMPLETA" bancada/parede --exigir-completo
```

### Cenários e reprodução

Ensaios complementares de 02/12/2026 no surge, i9-13980HX, Node 26.13.1 na CPU 18 e
Chromium 157.0.8103.38 nas CPUs 16–17 e 19, dentro da faixa reservada.
Processos novos, ordem dos métodos alternada. As tabelas indicam o número
de repetições completas, com a faixa mín–máx entre colchetes quando indicada.

- **Corrida.** 1.000 bolinhas da largada oficial, semente 123456789, 300
  passos. Na bancada a parede anda a 3,65 px/passo até o passo 60 e depois
  a 7,4 px/passo, com mais 350 px de uma vez no passo 137. No Chromium os
  relógios medem um passo e um quadro real do Testar em quatro janelas
  de 25 passos (a largada, a primeira leva, a rajada e o final). Todas
  as variantes dessa prova usam a mesma rota indexada e o mesmo rastro.
- **Consultas.** 32 bateladas determinísticas de 1.000 pontos distribuídos
  pela pista. A primeira mede o custo frio. As 31 restantes dão p50/p99.
  Os pontos andam 1 px para a frente e 2 px de lado entre bateladas, com
  parte deles perto do meio entre fileiras. A verificação compara os
  números com `distanciaNoCaminho` e o lado da parede em cada amostra.
- **Travessia no Chromium.** `cima4` e uma pista de estresse com 31
  fileiras de zigue-zague. Câmera **toda** e **segue**, modos simples e
  3D, com zero ou 1.000 bolinhas. Cinco janelas de 16 quadros, do início
  ao fim. Antes de medir cada janela
  há um quadro de aquecimento na nova posição. Nas provas com 1.000
  bolinhas, a bancada mantém o grupo junto da parede para medir a mesma
  carga de desenho até o final. A corrida de estresse mede o Rapier com
  a largada de verdade. Os tempos no Chromium são do trabalho da thread
  principal, e os intervalos do `requestAnimationFrame` saem à parte no JSON.

```sh
taskset -c 18 node --expose-gc bancada/parede-node.mjs corrida cima4 a
taskset -c 18 node --expose-gc bancada/parede-node.mjs consulta cima4 b
taskset -c 18 node --expose-gc bancada/parede-node.mjs conferir cima4 a
taskset -c 18 node bancada/parede-node.mjs rota longa indice
taskset -c 18 node bancada/parede-node.mjs rajada cima4 remover-300
taskset -c 24-31 node bancada/conferir.mjs comparar . bancada/referencia-c0bf620.json
```

Para o Chromium, sirva esta cópia do editor via HTTP estático no loopback.
Com Playwright instalado ou `PLAYWRIGHT` apontando para seu `index.mjs`:

```sh
taskset -c 16-17,19 node bancada/parede-chromium.mjs "$URL_LOCAL" corrida cima4 3d b
taskset -c 16-17,19 node bancada/parede-chromium.mjs "$URL_LOCAL" rota longa simples a segue 0
taskset -c 16-17,19 node bancada/parede-chromium.mjs "$URL_LOCAL" fade cima4 3d f
```

### Métodos do ensaio de estresse

| Método | Operação |
|---|---|
| a | `distanciaNoCaminho` real do editor para cada bolinha por passo. |
| Acumulada | Mesma busca global, com vetores e comprimentos acumulados em cache. |
| Janela | Primeiro acha o segmento global. Depois consulta só ±8 segmentos a partir do anterior. Um salto longo ou trecho paralelo pode trocar o resultado. |
| b | Grade de 64 px preenchida na primeira visita. Por célula, guarda a faixa mín–máx de progresso e os segmentos que podem ser os mais próximos. Consulta exata na faixa ambígua. |
| c | Mesma grade, com baldes de 128 px ordenáveis pelo limite inferior de progresso. Atualiza a participação de cada bolinha quando ela muda de célula e consulta só baldes que a parede pode ter alcançado. O Top 10 exato ainda precisa resolver a ordem dentro dos baldes e as faixas sobrepostas. |
| Raster | Campo de progresso em amostras de 16 px, em grupos de 64 px nas caixas dos pisos. Consulta o centro da célula. Fora da região preparada, volta à projeção exata. |
| d | Grade, desativação do corpo e seus contatos na hora e fila de até 16 remoções por passo posterior. |
| e | Grade e reserva de corpos desativados até liberar o mundo. Um pool reutilizável serviria a uma corrida com reaproveitamento no mesmo mundo. O Testar cria outro mundo no recomeço. |
| f | Grade e fade pré-renderizado das skins de cor, com uma imagem por morte em cada quadro. Os sprites usam dez gradações de vermelho. Na versão de referência cada camada tem seu próprio alfa, e na versão de sprite o alfa é aplicado à imagem combinada. |

Na grade, a distância a qualquer segmento muda em no máximo meia
diagonal ao sair do centro para um canto. Se um segmento perde no centro
por mais de uma diagonal, ele continua perdendo em toda a célula. A
projeção em cada candidato varia monotonicamente entre dois cantos
opostos, de onde saem o mínimo e o máximo. A resolução exata mantém a
ordem dos segmentos para preservar empates e a ordem das mortes por ID.

O rastro otimizado pinta tinta opaca no cache e usa transparência na
composição. Mantém um mapa reduzido para a câmera distante e ladrilhos
de mundo com recorte por piso para a câmera perto. O cache retém até
64 ladrilhos próximos em condições normais e recupera a tinta se o
usuário voltar a um trecho descartado. O recorte e o cache da plataforma
ficam nos caminhos independentes que já existiam no desenho.

A consulta exata isolada fica em `progresso.js`. Use
`const consultar = criarProgressoNoCaminho(pista)` uma vez e passe
`consultar([x, y])` para obter o mesmo progresso de `distanciaNoCaminho`.
Recrie a consulta quando mudar a geometria da pista. A bancada isolada
roda com `node bancada/progresso.mjs cima4 original`, com `grade` e com
`conferir`, que verifica o resultado ponto a ponto.

Para compartilhar a frente com o mapa caindo, use
`progressoDaFrente(comprimento, passosDesdeInicio, PASSO)`. A duração
opcional vem no quarto argumento. `segmentosDoCaminho` guarda os
comprimentos acumulados e `indiceDaFrente` reaproveita o índice anterior.
`atualizarBaldesDeProgresso` recebe os itens e a regra de inclusão do
chamador. `progressoNaJanela` usa o índice anterior por bolinha,
com a diferença de resultado medida abaixo.

### Consulta de progresso para o Top 10 e a F10

1.000 consultas por batelada. Mediana de cinco processos intercalados,
em ms. Cada método mostra p50/p99 nas bateladas depois da primeira.
A grade guarda só as células visitadas e ainda faz a projeção exata.

| Pista | `distanciaNoCaminho` p50/p99 | Grade exata p50/p99 | Preparo da grade | Primeira batelada, original → grade | Comparação ponto a ponto |
|---|---:|---:|---:|---:|---|
| cima1 | 2,89 / 3,75 | 0,82 / 2,82 | 0,26 | 16,49 → 10,81 | 32.080 iguais |
| cima2 | 4,24 / 4,81 | 0,77 / 4,12 | 0,36 | 22,79 → 12,78 | 32.114 iguais |
| cima3 | 8,87 / 9,63 | 1,06 / 3,72 | 0,38 | 27,14 → 17,16 | 32.237 iguais |
| cima4 | 58,47 / 66,06 | 3,07 / 10,83 | 1,76 | 88,73 → 99,80 | 33.566 iguais |

Em `cima4`, a primeira batelada atravessa muitas regiões da pista pela
primeira vez. O p50 das bateladas seguintes cai de 58,47 para 3,07 ms.
As faixas por repetição e os ensaios intermediários estão em
`parede/ensaios.jsonl`. O commit `db8f9b2` contém a consulta independente.

No protótipo integrado, comprimentos acumulados, grade e baldes deram
igualdade ponto a ponto nas 32.000 consultas de cada uma de `cima3` e
`cima4`. A janela ±8 mudou 54 e 7 projeções, com mudança de lado da
parede em 10 e 0 pontos. A projeção global saltou mais de 1.000 px de
progresso três vezes em cada pista nessa amostra de pontos vizinhos.
O raster de 16 px mudou 29.367 e 30.195 projeções, com mudança de lado
em 4 e 0 pontos. Em `cima4`, guardou 5,20 MiB de amostras float32.
A primeira preparação de raster em `cima4` levou 6,89 s e aumentou o
heap JS em 28,70 MiB.

### Rajadas e verificações

No estresse de 1.000 bolinhas, a parede de teste matou 450 no mesmo passo.
Em `cima4`, os cinco segundos tiveram 78, 130, 456, 0 e 104 mortes pela
parede. Grade, baldes, fila e reserva produziram a mesma assinatura
`32597cc7` e os mesmos eventos da projeção global. A segunda pista,
`cima3`, deu `9aa20c66` nesses métodos. O raster mudou as assinaturas
para `8ff09c24` e `6c35c7c1`, respectivamente.

Rajada isolada dentro do mundo Rapier da Maratona, em ms. Três processos
por caso. Mede as chamadas do JS, com contatos ativos, antes do próximo
passo.

| Corpos | `removeRigidBody` | `setEnabled(false)` |
|---:|---:|---:|
| 100 | 1,10 | 0,17 |
| 300 | 2,52 | 0,23 |

A fila e a reserva deslocam esse custo e mantiveram a corrida nos
cenários medidos. O engasgo relatado em T0 aparece antes desse tipo de
trabalho. O Testar usa grade e baldes exatos, rastro incremental e
remoção imediata.

Parede desligada, os oito casos de `referencia-c0bf620.json` deram
`OK: tudo idêntico ao original`. Com a parede ligada, a passagem de
um ganhador pela linha iniciou o timer, e a frente atingiu 0%, 50% e 100%
nos passos 0, 1.800 e 3.600 do minuto. O Testar mostrou a faixa no modo
simples e no 3D com `?parede=1&timer=agora`.

### Variantes da bancada complementar

Em ms por 1.000 consultas. Os p50/p99 vêm das 31 bateladas após a
primeira. A coluna fria mede a primeira visita de uma vez a pontos
espalhados por toda a pista. Os baldes usam a mesma projeção de b
nesta prova de consultas. O filtro por faixa aparece no estresse.

| Pista | Método | Processos | Preparo | Fria | p50/p99 | Projeção igual à original |
|---|---|---:|---:|---:|---:|---|
| cima3 | a | 3 | 0,23 | 28,87 | 9,22 / 9,85 | Referência |
| cima3 | acumulada | 3 | 0,21 | 20,48 | 7,74 / 9,35 | Sim |
| cima3 | janela | 3 | 0,24 | 21,24 | 0,78 / 1,52 | Não |
| cima3 | b | 3 | 0,20 | 21,33 | 0,85 / 3,10 | Sim |
| cima3 | c | 3 | 0,24 | 20,15 | 0,81 / 3,27 | Sim |
| cima3 | raster | 3 | 93,30 | 8,61 | 0,48 / 2,29 | Não |
| cima4 | a | 3 | 3,57 | 96,08 | 64,09 / 68,49 | Referência |
| cima4 | acumulada | 3 | 1,59 | 78,37 | 50,54 / 56,62 | Sim |
| cima4 | janela | 3 | 2,79 | 65,13 | 0,65 / 0,99 | Não |
| cima4 | b | 3 | 2,99 | 105,46 | 3,77 / 6,15 | Sim |
| cima4 | c | 3 | 2,94 | 102,95 | 3,76 / 6,16 | Sim |
| cima4 | raster | 3 | 6890,57 | 19,47 | 0,76 / 2,61 | Não |

Estresse com 1.000 bolinhas, 300 passos, `cima4`. Node em ms/passo
(média/p99). Chromium sem a configuração Vulkan do ensaio do minuto,
1 processo por variante e vista, em ms/quadro (p95/p99 e contagem
acima de 16,7 ms em 100 quadros amostrados).

| Método | Node, processos | Node, média/p99 | Simples, p95/p99 · >16,7 | 3D, p95/p99 · >16,7 | Assinatura igual |
|---|---:|---:|---:|---:|---|
| a | 3 | 47,77 / 110,75 | 111,40 / 113,50 · 100 | 133,30 / 183,20 · 100 | Sim |
| acumulada | 3 | 45,33 / 115,60 | 92,80 / 99,70 · 100 | 118,20 / 146,00 · 100 | Sim |
| janela | 4 | 11,70 / 60,81 | 32,00 / 40,00 · 100 | 60,60 / 81,60 · 100 | Sim |
| b | 3 | 11,36 / 54,17 | 30,90 / 36,10 · 100 | 57,20 / 106,40 · 100 | Sim |
| c | 3 | 10,75 / 53,16 | 33,10 / 43,30 · 100 | 59,90 / 68,60 · 100 | Sim |
| raster | 4 | 11,37 / 55,45 | 31,30 / 36,60 · 100 | 72,00 / 101,40 · 100 | Não |
| d | 3 | 11,60 / 64,13 | 32,20 / 35,70 · 100 | 75,30 / 105,10 · 100 | Sim |
| e | 3 | 12,02 / 56,68 | 35,40 / 40,00 · 100 | 59,70 / 108,80 · 100 | Sim |
| f | 3 | 11,56 / 57,41 | 32,80 / 36,20 · 100 | 63,10 / 91,90 · 100 | Sim |

A posição da frente sozinha foi medida no Node sob a regra real do minuto,
com zero bolinhas. Mediana de três processos, em microssegundos por
consulta. Início e fim usam o primeiro e o último quartos do percurso.

| Pista | Pontos | Varredura linear p50 início → fim / p99 | Índice incremental p50 início → fim / p99 |
|---|---:|---:|---:|
| cima4 | 1.566 | 8,79 → 24,36 / 41,21 | 0,81 → 0,21 / 4,36 |
| longa | 13.361 | 34,97 → 213,12 / 413,84 | 0,86 → 0,37 / 3,32 |

Buscar a frente desde a origem produz a curva crescente, com p99 de
0,041 ms em `cima4`. A varredura isolada da frente custa menos que
projetar mil bolinhas ou recortar todos os pisos.

## F20 T0 sem soluço

Em 02/12/2026, no surge, a F20 comparou a parede otimizada da F8
(`5dd7d6a`, versão c) com os baldes preparados antes da ativação. A F8
tinha registrado 46,50 ms como mediana do pior passo de física no
primeiro segundo da Maratona com 1.000 bolinhas.

### O que pesava no começo

No Chromium, o perfil inicial da versão c encontrou 278 células de progresso
novas no primeiro passo da Maratona com 1.000 bolinhas. Os baldes
custaram 25,1–26,8 ms nesse passo, dos quais 23,7–25,0 ms vieram de
projetar o centro das células contra o caminho inteiro. Os segmentos e
os comprimentos acumulados já existiam antes da largada. O primeiro
quadro ainda montava o recorte do mapa do rastro (8,4–9,1 ms na pista
toda) ou a grade de ladrilhos (3,9 ms na amostra de perto).

Agora a simulação monta na criação as caixas dos trechos e os baldes
da largada. As bolinhas trocam de balde conforme andam, inclusive
enquanto esperam a primeira chegada. Em célula nova, as caixas podam
trechos distantes e a seleção usa a mesma conta e ordem de antes.
O Testar adianta a grade e o recorte do rastro ao montar a corrida.
O primeiro ganhador ainda inicia o minuto e a frente completa o
trajeto em 3.600 passos.

No perfil A/B do Chromium na Maratona com 1.000 bolinhas, o trabalho da
parede no T0 foi de 22,7–22,9 ms para 0,4 ms. Só uma célula era nova
nesse passo. A rotina da parede ficou em até 0,5 ms nos 300 passos de
aquecimento dos dois perfis. A montagem do rastro levou 10,7–12,7 ms
ao preparar a corrida. No Node, o p95 do trabalho da parede antes do
T0 ficou entre 0,13 e 0,17 ms por passo nos perfis adicionais. Numa
sondagem separada, o maior intervalo de relógio foi de 13,22 ms, com
1,29 ms de CPU da thread e zero eventos de GC sobrepostos.

No mapa caindo otimizado (`0b22fd2`), os comprimentos, a ordem dos
cortes e as grades inversas já são montados quando a simulação abre.
Na Maratona com 1.000 bolinhas, o início do relógio ficou abaixo de
0,1 ms na parte do mapa. O primeiro corte veio no passo 24 do relógio
e custou 2,6–3,3 ms nessa parte. O mapa ficou na base `0b22fd2`.

### Física no primeiro segundo e no minuto

Node 26.13.1 na CPU 18. Tempos em ms por passo. T0 é o primeiro passo
medido com a frente ligada. O pior passo é o maior tempo dentre os 60
primeiros passos de cada rodada. As tabelas mostram a mediana das cinco
rodadas para cada medida. A média do minuto usa 3.600 passos por rodada.

#### Parede otimizada, antes → depois

| Pista | Bolinhas | T0 | Pior passo no 1º s | Média do minuto |
|---|---:|---:|---:|---:|
| cima4 | 0 | 0,85 → 0,80 | 0,89 → 0,81 | 0,06 → 0,06 |
| cima4 | 200 | 16,08 → 4,66 | 16,08 → 4,66 | 1,03 → 1,03 |
| cima4 | 1000 | 43,56 → 16,16 | 43,56 → 18,78 | 5,65 → 5,65 |
| cima1 | 0 | 0,03 → 0,02 | 0,03 → 0,02 | 0,00 → 0,00 |
| cima1 | 200 | 1,41 → 1,06 | 2,37 → 1,46 | 0,72 → 0,71 |
| cima1 | 1000 | 5,99 → 4,93 | 5,99 → 5,48 | 2,48 → 2,46 |

Na Maratona com 1.000 bolinhas, houve um passo de 193,74 ms na versão
nova, na rodada 3, passo 55 após ativar a parede. A causa ficou
indeterminada e a rodada foi mantida na amostra.

#### Mapa caindo otimizado, base

| Pista | Bolinhas | T0 | Pior passo no 1º s | Média do minuto |
|---|---:|---:|---:|---:|
| cima4 | 0 | 0,74 | 3,44 | 0,06 |
| cima4 | 200 | 3,85 | 3,85 | 0,77 |
| cima4 | 1000 | 15,19 | 16,36 | 4,41 |
| cima1 | 0 | 0,02 | 0,02 | 0,01 |
| cima1 | 200 | 0,99 | 1,22 | 0,61 |
| cima1 | 1000 | 4,83 | 5,39 | 2,36 |


### Desenho no T0 e no primeiro segundo

Chromium 157.0.8103.38 nas CPUs 16–17, com ANGLE/Vulkan na GeForce RTX
4090 Laptop. Tempos em ms por quadro. Cada célula é a mediana das cinco
rodadas. A coluna de T0 usa o primeiro quadro com a frente ligada. A do
pior quadro usa o maior tempo entre os 60 quadros da rodada.

#### Parede otimizada, antes → depois

| Pista | Bolinhas | 3D no T0 | Pior 3D no 1º s | Simples no T0 | Pior simples no 1º s |
|---|---:|---:|---:|---:|---:|
| cima4 | 0 | 24,90 → 15,30 | 24,90 → 16,70 | 33,80 → 23,30 | 33,80 → 25,20 |
| cima4 | 200 | 27,00 → 17,40 | 27,00 → 20,70 | 31,40 → 22,60 | 31,40 → 24,50 |
| cima4 | 1000 | 41,00 → 33,50 | 41,00 → 45,60 | 30,10 → 23,80 | 30,10 → 23,80 |
| cima1 | 0 | 7,20 → 6,50 | 7,20 → 6,70 | 2,50 → 2,20 | 2,50 → 2,20 |
| cima1 | 200 | 8,00 → 7,70 | 8,00 → 9,60 | 2,60 → 2,00 | 2,60 → 2,00 |
| cima1 | 1000 | 11,30 → 11,60 | 11,30 → 11,60 | 2,90 → 2,60 | 2,90 → 2,60 |

Na Maratona com 1.000 bolinhas, o primeiro quadro 3D ficou 7,50 ms
mais curto. O pior quadro 3D no primeiro segundo subiu 4,60 ms.

#### Mapa caindo otimizado, base

| Pista | Bolinhas | 3D no T0 | Pior 3D no 1º s | Simples no T0 | Pior simples no 1º s |
|---|---:|---:|---:|---:|---:|
| cima4 | 0 | 6,50 | 13,40 | 2,20 | 10,30 |
| cima4 | 200 | 7,60 | 14,00 | 2,30 | 10,10 |
| cima4 | 1000 | 21,80 | 30,10 | 2,60 | 11,10 |
| cima1 | 0 | 0,30 | 0,50 | 0,20 | 0,30 |
| cima1 | 200 | 1,30 | 1,70 | 0,40 | 0,40 |
| cima1 | 1000 | 6,30 | 6,30 | 0,80 | 0,80 |

### Assinaturas e relógio

- Com a parede desligada, as oito corridas oficiais e os seis casos
  extras deram `IGUAL` contra a referência de `c0bf620`.
- Com a parede ligada, os seis cenários A/B repetiram a mesma assinatura
  em cada passo. A conferência inclui a posição da frente, chegadas,
  quedas e mortes. O minuto completo também bateu quando o relógio
  partiu da primeira chegada e com a chave de início na largada.
- A lista de segmentos candidatos e sua ordem bateram em 147.565
  células nas pistas oficiais, na pista longa e num trecho com empates.
- No Chromium, o botão Testar passou pelo modo padrão, pela parede com
  relógio de chegada, pela chave `timer=agora` e pelo botão Recomeçar.
- No mapa caindo, as referências com o efeito desligado deram `IGUAL`.
  A bancada F10 confirmou o relógio do primeiro ganhador, o último
  corte aos 60 s e a opção imediata.

### Reprodução

A bancada usa os mesmos checkpoints adiantados da F8/F10 e a semente
`123456789`. O relógio de laboratório entra após 300 passos de aquecimento
para medir o começo sem rajada de mortes. A corrida fica ligada durante o
aquecimento. O Node roda o minuto inteiro. O Chromium abre um processo
por amostra e desenha os 60 primeiros passos, um por quadro, com a câmera
em pista toda, tela de 1280×720 e DPR 1. A medição de desenho cronometra a
chamada de Canvas. Vulkan, rasterização, composição e Canvas 2D por GPU
foram conferidos pelo Chromium. Cada célula das tabelas usa cinco amostras.
A parede alterna A/B, B/A, A/B, B/A e A/B. O mapa tem uma única versão.

Com `BASE_PAREDE` e `BASE_MAPA` apontando para exportações locais de
`5dd7d6a` e `0b22fd2`, rode de dentro do branch F20. Para o Chromium,
`CHROMIUM` aponta para um executável que chama
`taskset -c 16-17 /usr/bin/chromium "$@"` e `PLAYWRIGHT` pode apontar
para o `index.mjs` do Playwright instalado.

```sh
taskset -c 18 node bancada/f20/medir.mjs parede "$BASE_PAREDE" . parede-node.jsonl 5 node
taskset -c 18 node bancada/f20/medir.mjs parede "$BASE_PAREDE" . parede-chromium.jsonl 5 chromium '/toda/'
taskset -c 18 node bancada/f20/medir.mjs mapa "$BASE_MAPA" - mapa-node.jsonl 5 node
taskset -c 18 node bancada/f20/medir.mjs mapa "$BASE_MAPA" - mapa-chromium.jsonl 5 chromium '/toda/'
taskset -c 24-27 node bancada/f20/medir.mjs parede "$BASE_PAREDE" . assinaturas.jsonl 2 verificar
taskset -c 24-27 node bancada/f20/conferir-indice.mjs
taskset -c 24-27 node "$BASE_MAPA/bancada/conferir.mjs" comparar . "$BASE_MAPA/bancada/referencia-c0bf620.json"
taskset -c 24-27 node "$BASE_MAPA/bancada/conferir.mjs" comparar . "$BASE_MAPA/bancada/referencia-c0bf620-extra.json"
```

Para perfilar, rode `python3 bancada/f20/instrumentar.py parede <cópia>`
sobre cópias da base e da versão atual e troque a camada de `chromium` para
`perfil-chromium`. Para o mapa, use `mapa` com uma cópia de `0b22fd2`.
Os JSONL guardam os 60 tempos de passo em `primeiros`, os quadros em
`desenho` e, com instrumentação, as fases em `partes`.
