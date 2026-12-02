# Bancada de desempenho (fork do raiomarco)

Roda o motor da corrida do editor (`fisica.js`, Rapier 2D 0.14) sem tela, em Node. A bancada aceita as quatro pistas oficiais e as pistas de teste.

```
node bancada/bench.mjs <pasta-do-repo> [pistas] [bolinhas] [segundos]
node bancada/bench.mjs . cima1,cima2,cima3,cima4 200,1000 60
```

Cada linha sai em JSON: ms por passo (média, p50, p95, p99, máx), passos acima de 16,7 ms e a `assinatura()` final.

**Regra de ouro:** toda otimização tem de dar a MESMA assinatura do original (mesma pista, mesma semente 123456789, mesmo número de passos). A física é aprovada pelo Felps e não pode mudar.

Perfil de CPU: `node --cpu-prof --cpu-prof-dir=prof bancada/bench.mjs . cima4 1000 20 && node bancada/top.mjs` (rodar de dentro da pasta onde está `prof/`).

## Linha de base oficial (surge, 02/12/2026)

Intel Core i9-13980HX, Node v26.13.1 e motor do commit `c0bf620`. Foram cinco processos, cada um com as quatro pistas × 200/1000 bolinhas, 60 s de corrida (3.600 passos) e semente 123456789.

```sh
for repeticao in {1..5}; do
  taskset -c 14 node bancada/bench.mjs . cima1,cima2,cima3,cima4 200,1000 60
done
```

A CPU 14 rodou o benchmark. A CPU irmã 15 ficou sem carga reservada para a bancada. Pelos deltas de `/proc/stat`, ficou ociosa em 97,46%, 98,65%, 95,54%, 89,03% e 94,53% do tempo, na ordem das repetições. As faixas incluem essa variação do host.

Mediana [mín–máx] das cinco repetições. As 40 assinaturas bateram com a referência original. [Medições brutas](baseline-surge-2026-12-02.jsonl).

| Pista | Bolinhas | Média (ms) | p95 (ms) | p99 (ms) | Máx. (ms) | Passos > 16,7 ms | Assinatura |
|---|---:|---:|---:|---:|---:|---:|---|
| cima1 | 200 | 0,842 [0,576–1,205] | 1,207 [0,882–1,885] | 5,008 [2,917–7,100] | 37,700 [17,420–102,680] | 6 [1–9] | `a9dbddff` |
| cima1 | 1000 | 4,041 [3,081–6,922] | 5,653 [4,417–9,753] | 8,102 [6,113–15,347] | 37,530 [32,520–62,690] | 14 [6–32] | `882d530b` |
| cima2 | 200 | 0,903 [0,507–1,206] | 1,345 [0,769–2,245] | 1,994 [0,916–3,568] | 20,400 [18,460–26,560] | 2 [1–4] | `c27f23de` |
| cima2 | 1000 | 5,201 [3,558–7,533] | 7,505 [5,166–12,127] | 9,968 [6,137–24,492] | 13,420 [10,090–166,890] | 0 [0–87] | `5d50e853` |
| cima3 | 200 | 1,360 [0,901–1,822] | 1,718 [1,247–2,647] | 6,270 [3,088–9,569] | 28,810 [19,960–47,180] | 10 [4–10] | `383d19ec` |
| cima3 | 1000 | 6,813 [4,029–9,529] | 8,652 [5,308–13,207] | 10,306 [6,196–27,329] | 62,500 [43,940–140,690] | 2 [2–90] | `09d81ae1` |
| cima4 | 200 | 3,265 [2,176–3,985] | 4,456 [2,957–5,216] | 13,334 [7,802–15,297] | 52,830 [41,410–116,050] | 27 [13–33] | `1638a67c` |
| cima4 | 1000 | 14,813 [9,619–18,204] | 18,930 [12,664–25,703] | 25,145 [14,089–32,854] | 93,550 [67,260–122,210] | 519 [9–2285] | `4540ee44` |

## Comparação A/B

```sh
node bancada/ab.mjs /caminho/original /caminho/experimento 13 cima1,cima2,cima3,cima4 200,1000 60 5
```

Para cada combinação, inicia um processo novo para A e um para B, intercalados no mesmo núcleo via `taskset`. Os dois usam o mesmo Node, a mesma bancada e a mesma semente. A comparação falha na primeira assinatura divergente, inclusive entre repetições de A ou de B.

A tabela mostra mediana e faixa mín–máx por métrica. Para cada duração em ms, o ganho em cada par é `100 × (A − B) / A`. A faixa dos ganhos é o menor e o maior ganho medidos entre os pares. Um ganho positivo significa que B levou menos tempo.

## Conferência de determinismo

```sh
node bancada/conferir.mjs comparar . bancada/referencia-c0bf620.json
node bancada/conferir.mjs comparar . bancada/referencia-c0bf620-extra.json
```

A referência original tem os oito casos oficiais de 60 s. A referência extra foi gerada com os arquivos do commit `c0bf620` e registra a assinatura final, contadores e resumos do estado em intervalos de `K` passos. As três pistas JSON em `bancada/pistas-teste/` passam em `montarPista`. O segundo ramo de `canhoes-cruzados` termina em borda aberta, o que gera um aviso de saída solta.

Cada argumento de `gravar-extra` segue a forma `pista/bolinhas/segundos[/K][@final]`. Use um checkout do código original para gerar a referência.

```sh
node bancada/conferir.mjs gravar-extra /caminho/original bancada/referencia-c0bf620-extra.json \
  bumper-e-caixa/100/35/6 funil-com-pinos/200/90/6 canhoes-cruzados/200/60/6 \
  cima3/200/180 cima4/200/180 cima4/30/15@final
```

`@final` usa a função de checkpoint do editor para posicionar a fila 100 px antes da entrada do bloco final.

### Cobertura de `passo`

| Caminho em `fisica.js` | Pista e evidência |
|---|---|
| Ativação periódica das peças próximas, descida inicial, empurrão da rampa, atrito lateral e força mínima | `bumper-e-caixa`. O desvio de quem fica lenta por mais de 30 passos também executou |
| Atualização de posição e rotação, detecção de parada e descarte de bolinhas inativas no laço | `bumper-e-caixa` |
| Turbo e rotação das pás cinemáticas | `cima3` e `cima4` na suíte oficial |
| Varredura das pás rápidas | `cima3` e `cima4` |
| Salto por cima da parede, fim de voo e queda fora do piso | `bumper-e-caixa` gerou 47 `saltos` e 47 `quedas` |
| Detecção e rebote no bumper, incluindo a espera entre dois toques | `bumper-e-caixa` teve 1 bumper tocado |
| Detecção e quebra de caixa, voo, pouso, queda e expiração dos pedaços | Em `bumper-e-caixa`, 1 caixa quebrou em 12 pedaços, dos quais 3 caíram fora do piso e 9 pousaram e expiraram |
| Bacia do funil 3D, perda de giro nos pinos e travessia do cano | `funil-com-pinos` registrou 44 `toquesNoPino` |
| Boca retangular, parada à espera de vaga e retomada | Em `funil-com-pinos`, 107 bolinhas esperaram por vaga e 188 saíram do cano. Nos casos oficiais de 60 s, a `cima4` também executou a espera e a saída |
| Disparo com mira em área, choque entre canhões e pouso após voo livre | `canhoes-cruzados` disparou dos 2 canhões e registrou 68 `choques`. Houve retorno do voo livre |
| Cruzar a linha de chegada | Em `cima3`, 163 bolinhas chegaram em 180 s. Em `cima4`, as 30 do checkpoint chegaram em 15 s |

A referência extra inclui a largada de `cima4` com 200 bolinhas e 180 s. Uma sondagem de 2.400 s com essa mesma largada também terminou com zero chegadas e seis bolinhas vivas. O checkpoint exercita a chegada da Maratona.

As pistas salvas geram funis com boca retangular e canhões com mira em área. Os ajustes padrão desabilitam a marcação de contatos e a curva antiga de força no funil, o puxão da roleta para a saída, a rejeição de pouso ruim e os pedaços móveis após pousar. A cobertura de blocos do V8 também apontou caminhos sem ocorrência nos casos medidos, entre eles a remoção pelo limite externo, o passo de uma bolinha sem zona e o rebote do bumper fora de uma zona.

Para testar a detecção de regressão, a condição `FUNIL_3D.pinoTiraGiro > 0` foi trocada por `> 1` em uma cópia descartável do original. O conferidor retornou `DIFERENTE` no resumo do passo 300, com assinatura `d11241a5` em vez de `e7ab7258` e código de saída 1. O A/B também rejeitou a assinatura divergente com código 1.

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

## F10 mapa caindo (02/12/2026)

No **Testar → engrenagem → Mapa caindo**, o padrão é **Desligado**. Ao trocar a versão, o teste recomeça com a mesma semente. A primeira chegada dispara um timer de 60 s simulados. **Iniciar queda agora** dispara o mesmo timer e serve também em pista sem final.

### A frente percorre o caminho em 60 s

A frente anda a `comprimentoDoCaminho / 60` e chega à metade no passo 1.800. O último corte acontece no passo 3.600. Em `cima1` são 10.358 px, 173 px/s e 16 cortes. Em `cima4` são 369.607 px, 6.160 px/s e 276 cortes. O cálculo usa os comprimentos acumulados da F8 (`progresso.js`).

**Proposta a confirmar pelo VOD/Felps.** Um pedaço é um bloco inteiro. A frente apaga o bloco ao atingir seu fim, com até um a cada passo. Os 50% aos 30 s são da distância percorrida pela frente. O chão muda em degraus, de acordo com o comprimento de cada bloco. Em uma divisão, as saídas são enfileiradas juntas na ordem dos encaixes. Grupos desconectados saem depois da parte conectada. Peças soltas acompanham o chão mais próximo do seu centro.

Saem no mesmo corte piso, força, paredes, postes, roletas, turbos, funis e canhões do trecho. Quem está no chão que sumiu entra no efeito de queda. Quem está no cano de um funil removido cai no ponto atual. Um voo de canhão continua até pousar e usa o piso ainda presente. Chegada e arco saem junto com o bloco final. Peças de uma caixa saem com ela, e seus pedaços já assentados também somem se perderem o chão.

### Três implementações no mesmo motor

| Versão | Física | Desenho |
|---|---|---|
| Reconstrução integral | Refaz todas as grades e a grade fina a cada corte | Invalida todos os ladrilhos e refaz as duas camadas de sombra |
| Ingênua | Atualiza as grades grossas e reconstrói as células finas tocadas | Refaz as regiões tocadas das sombras e invalida os ladrilhos que as cruzam |
| Otimizada | Atualiza as grades grossas e invalida os atalhos das células finas tocadas. Nessas células, consulta a geometria que sobrou | No 2D, reutiliza os contornos entre cortes. No 3D, para de copiar o bloco apagado. Os vizinhos permanecem no cache |

Os índices, as máscaras e as cópias das grades alteradas pertencem à simulação. As três versões removem os mesmos colisores na mesma ordem. O Rapier 0.14 recebe um `removeCollider` por colisor e um `removeRigidBody` por bolinha. A versão 3D por bloco compõe emendas e sombras separadamente e limita o raster a 0,25 px por unidade da pista. No zoom próximo, o acabamento é mais suave e blocos que entram na tela ainda podem precisar de rasterização.

### Como medir

Node v26.13.1 na CPU 19 do surge. Chromium headless 157 nas CPUs 12–13, com Canvas2D, composição e rasterização acelerados via ANGLE/Vulkan na RTX 4090 Laptop GPU. Os dois conjuntos têm cinco repetições A/B, com a ordem do par alternada. As faixas das tabelas são o mínimo e o máximo das repetições.

No Chromium, o protocolo da F8 usa 1.280 × 720, DPR 1 e 2, câmera na pista toda ou seguindo a frente com zoom 0,55, física em todos os passos e desenho real a cada 30 passos. A física é reaproveitada entre as oito vistas de cada amostra, cada uma com o seu canvas e cache. As bolinhas começam adiante, nas mesmas posições da F8. Depois de 5 s de corrida, T0 dispara a frente. O desenho é o tempo da chamada no Chromium com GPU habilitada. As amostras por segundo cobrem o minuto simulado e não medem isoladamente a duração da GPU nem a cadência de uma única tela.

No Node, as bolinhas partem da largada e a chave dispara após 1 s, para exercitar a remoção simultânea de corpos. Os testes de 15 s e 120 s alteram só a duração no laboratório. O Testar usa 60 s. A reconstrução integral foi cronometrada nos quatro primeiros cortes dos respectivos cenários de controle.

```sh
taskset -c 19 node bancada/mapa-caindo-verificar.mjs
taskset -c 19 node bancada/mapa-caindo.mjs 5 'cima[14]/(0|200|1000)/minuto'
taskset -c 19 node bancada/mapa-caindo.mjs 5 'cima[14]/(0|1000)/(rapido|devagar)' 4 integral,otimizada
taskset -c 12-13 node bancada/mapa-caindo-chromium.mjs http://127.0.0.1:48319 bancada/mapa-caindo 5 . 30 0
python3 bancada/mapa-caindo-grafico.py
```

O comando de Chromium espera um servidor estático do repositório na porta indicada. `PLAYWRIGHT` pode apontar para a instalação local de `playwright/index.mjs`. Os códigos das assinaturas de custo são (1) contínuo e proporcional às bolinhas vivas, (2) cresce conforme a frente avança mesmo sem bolinhas, (3) fixo em relação ao número de bolinhas. Os picos são apresentados à parte dos custos recorrentes.

## Perfil (cima4, 1000 bolinhas, 20 s)

- 42% em JS do jogo (`fisica.js`): `distanciaAoSegmento` 14%, `dentroDoPoligono` 8%, `varrerPasRapidas` 5%, `passo` 4%
- 21% na cola JS do Rapier (wasm-bindgen): `__wrap` 15%, `__destroy_into_raw` 5% — objetos criados a cada `translation()`/`linvel()`/`rotation()` por bolinha por passo
- 7% coletor de lixo (consequência do item acima)
- só ~28% é a física em WASM de verdade
