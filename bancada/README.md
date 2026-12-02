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

### O que cada variante faz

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
