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

## F2 desenho

Medição em 02/12/2026 no surge (Core i9-13980HX, RTX 4090 Laptop, Chromium 157.0.8103.38, Playwright 1.62.1). Chromium, renderizadores e processo de GPU ficaram nas CPUs 8–11 com `taskset`. A linha de base é `c482f3f`.

O Playwright abre o editor por HTTP em loopback, com a tela de teste visível e sem acesso externo. Usa os pintores do botão **Testar**, monta cada pista oficial para 1000 vagas, aplica as cinco cores do editor e larga com a semente 123456789. Congela a simulação no passo 180. O quadro recebe a fração 0,375 e um relógio que avança 1000/60 ms por chamada. A câmera «toda» usa o enquadramento do editor, e «perto» centraliza na primeira bolinha viva com zoom 0,9. A rodada principal usa 1280 × 720, DPR 1, 30 quadros de aquecimento e 120 amostras por combinação e versão.

`performance.now()` mede o tempo síncrono da chamada no renderizador, incluindo o trabalho de Canvas 2D que bloqueia o retorno. O intervalo entre timestamps de `requestAnimationFrame` inclui a cadência de aproximadamente 60 Hz, o trabalho pendente e o agendamento do navegador. O placar, o passo da física e a leitura de pixels ficam fora dos tempos. Os percentis usam o rank mais próximo para cima.

O Chromium headless em ANGLE/Vulkan na RTX 4090 mostrou **Canvas** e **Rasterization** como `Hardware accelerated` em `chrome://gpu`. É o cenário mais próximo de um usuário de Chromium com aceleração ligada. A rodada com GPU, Canvas 2D acelerado e rasterização GPU desativados mostrou `Software only. Hardware acceleration disabled` nos dois campos. Ela representa o controle e usuários cujo navegador usa rasterização por software. A cadência medida é a do headless nesse host compartilhado.

### Repetir

Com Node e Playwright instalados, execute na raiz do repo. `PLAYWRIGHT` pode apontar para uma instalação existente do pacote. `CHROMIUM` pode trocar o executável padrão `/usr/bin/chromium`. O servidor escolhe uma porta alta livre e fecha com o navegador ao fim.

```sh
taskset -c 8-11 node bancada/desenho.mjs --quadros 120 --aquecer 30
taskset -c 8-11 node bancada/desenho.mjs --acao pixels
taskset -c 8-11 node bancada/desenho.mjs --acao pixels --dpr 2 --pistas cima3,cima4 --cameras perto,cano
taskset -c 8-11 node bancada/desenho.mjs --acao perfil --alvo c482f3f --so-alvo --pistas cima4 --bolinhas 1000 --quadros 90 --saida /tmp/f2-perfil
taskset -c 8-11 node bancada/desenho.mjs --acao fontes --alvo c482f3f --so-alvo --pistas cima4 --bolinhas 1000 --modos 3d --quadros 75
```

O padrão do script é 300 amostras. `--base` e `--alvo` escolhem commits locais; o alvo padrão é a worktree atual. `--mover` desloca a câmera a cada quadro durante a medição. `--acao pixels` compara o SHA-256 dos bytes RGBA em seis cenas por caso, incluindo primeiro quadro, ladrilhos aquecidos, mudança de fração, translação fracionária e troca de zoom. Se houver divergência, imprime quantos pixels mudaram e o maior delta por canal. Com `--saida`, salva os PNGs antes/depois do quadro que divergiu. O comando sai com código 1 se qualquer quadro divergir.

### O que o perfil encontrou

- No simples, a Maratona reconstruía os caminhos de pisos, paredes e postes a cada quadro. O recorte dos turbos montava o mesmo caminho de pisos uma segunda vez. `closePath` foi a maior amostra de CPU. O desenho ainda percorre peças paradas e as setas animadas, usa `save/restore` nos turbos e canhões e troca `fillStyle` por bolinha. As bolinhas no ar e nos quiques têm uma sombra translúcida sem desfoque.
- No 3D, o piso com textura, o material, as laterais, o topo das paredes e as pedras já vêm de ladrilhos em coordenadas de mundo. As sombras da plataforma e do piso já são feitas com `filter: blur` no preparo. O `shadowBlur` aparece ao preparar a textura de um tema. `getImageData` é usado para a cor média do cenário, no preparo. O cenário já guarda seus `CanvasPattern`; o piso e o funil criam padrões ao pintar ladrilhos novos.
- O atlas já guarda as bolinhas por skin, tamanho e rotação. As sombras de contato, o brilho rosa e os topos dos postes também já são imagens reutilizadas. As bolinhas voando, caindo ou com zoom acima do limite do atlas ainda usam o caminho de composição correspondente. Os gradientes do canhão, o brilho do bumper e o clarão podem ser criados no quadro. O 3D redesenha o corpo dos canhões, as marcas dos pousos, as roletas, as caixas, os bumpers e o arco conforme o enquadramento e a simulação. O texto do placar e as bandeiras do teste pertencem à interface.
- Em 75 quadros da Maratona com GPU, a sonda por fonte contou 1.859 cópias por quadro de topo de pino de 128 × 128 na vista inteira. Essas chamadas somaram 18,8 ms por quadro na sonda. De perto, os ladrilhos ficaram em 8 cópias e 8,3 ms por quadro. As chamadas instrumentadas incluem tempo que o navegador pode cobrar ao descarregar trabalho já enfileirado.
- O Tracing de 90 quadros 3D da Maratona inteira registrou 268.777 eventos `Canvas2DResourceProvider::Snapshot` (291,4 ms acumulados). De perto, o total desse evento foi 136,2 ms. Os eventos contêm tempo de trechos que podem se sobrepor e os perfis têm instrumentação. A tabela principal usa uma rodada sem profiler.


Top 10 por tempo próprio amostrado no CDP Profiler, em ms acumulados (Maratona, 1000 bolinhas, GPU, 90 quadros). Em software, `closePath` e `drawImage` também lideram no simples e no 3D, respectivamente.

| # | Simples · toda | Simples · perto | 3D · toda | 3D · perto |
|--:|---|---|---|---|
| 1 | `closePath` · 956,4 | `closePath` · 1164,8 | `drawImage` · 2229,6 | `drawImage` · 1119,2 |
| 2 | `desenharSimples · externo.js:364` · 89,8 | `desenharSimples · externo.js:364` · 104,4 | `desenharQuadro · desenho.js:725` · 92,3 | `set · desenho.js:702` · 90,7 |
| 3 | `lineTo` · 70,3 | `lineTo` · 84,2 | `fill` · 19,8 | `desenharQuadro · desenho.js:725` · 59,5 |
| 4 | `fill` · 39,1 | `fill` · 45,9 | `(anônima) · desenho.js:2045` · 14,3 | `save` · 23,7 |
| 5 | `arc` · 33,0 | `arc` · 40,2 | `(garbage collector)` · 14,2 | `get · desenho.js:701` · 22,2 |
| 6 | `desenhar · desenho-pagina.mjs:38` · 29,7 | `desenhar · desenho-pagina.mjs:38` · 34,7 | `desenharRotor · desenho.js:1578` · 11,4 | `em · desenho.js:1976` · 21,6 |
| 7 | `moveTo` · 23,1 | `moveTo` · 22,4 | `desenharCanhao · desenho.js:1968` · 8,6 | `desenharCanhao · desenho.js:1968` · 20,6 |
| 8 | `stroke` · 14,5 | `stroke` · 15,9 | `css · desenho.js:367` · 8,2 | `misturar · desenho.js:368` · 14,6 |
| 9 | `caminhoDaBoca · desenho.js:1078` · 10,3 | `caminhoDaBoca · desenho.js:1078` · 9,7 | `stroke` · 7,1 | `(anônima) · desenho.js:2045` · 13,0 |
| 10 | `(anônima) · externo.js:389` · 6,5 | `clip` · 7,9 | `(anônima) · desenho.js:2120` · 6,8 | `restore` · 12,4 |

### Tempos antes e depois

Cada célula de tempo está em ms, na ordem **média / p95 / p99**. A coluna rAF mede o intervalo até o quadro seguinte. Todos os pares corresponderam na assinatura da simulação.

#### GPU (ANGLE/Vulkan)

| Pista | Bolinhas | Câmera | Modo | Desenho antes | Desenho depois | rAF antes | rAF depois |
|---|---:|---|---|---:|---:|---:|---:|
| cima1 | 200 | toda | simples | 0,33 / 0,40 / 0,50 | 0,23 / 0,40 / 0,40 | 16,67 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima1 | 200 | toda | 3d | 0,95 / 1,40 / 1,50 | 1,12 / 1,50 / 1,70 | 16,67 / 16,70 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima1 | 200 | perto | simples | 0,37 / 0,50 / 0,60 | 0,21 / 0,30 / 0,40 | 16,67 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima1 | 200 | perto | 3d | 12,45 / 16,90 / 17,00 | 13,20 / 18,10 / 18,40 | 17,36 / 16,80 / 33,40 | 17,64 / 33,30 / 33,40 |
| cima1 | 1000 | toda | simples | 0,57 / 0,90 / 1,00 | 0,45 / 0,60 / 0,70 | 16,67 / 16,80 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima1 | 1000 | toda | 3d | 3,08 / 3,70 / 4,20 | 3,61 / 4,80 / 5,20 | 16,80 / 16,70 / 16,80 | 16,80 / 16,80 / 16,80 |
| cima1 | 1000 | perto | simples | 0,51 / 0,70 / 0,80 | 0,41 / 0,60 / 0,70 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima1 | 1000 | perto | 3d | 12,59 / 13,80 / 18,20 | 13,21 / 14,50 / 15,10 | 23,05 / 33,40 / 33,40 | 24,17 / 33,40 / 33,40 |
| cima2 | 200 | toda | simples | 0,27 / 0,40 / 0,40 | 0,16 / 0,30 / 0,30 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima2 | 200 | toda | 3d | 4,38 / 4,90 / 5,20 | 4,38 / 4,70 / 4,90 | 16,66 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima2 | 200 | perto | simples | 0,26 / 0,40 / 0,40 | 0,16 / 0,20 / 0,30 | 16,67 / 16,70 / 16,80 | 16,67 / 16,70 / 16,70 |
| cima2 | 200 | perto | 3d | 8,09 / 9,30 / 9,60 | 8,09 / 8,70 / 9,00 | 16,66 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima2 | 1000 | toda | simples | 0,49 / 0,70 / 0,80 | 0,36 / 0,50 / 0,70 | 16,67 / 16,70 / 16,80 | 16,66 / 16,70 / 16,80 |
| cima2 | 1000 | toda | 3d | 6,75 / 7,30 / 7,60 | 6,64 / 7,60 / 7,80 | 16,67 / 16,70 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima2 | 1000 | perto | simples | 0,44 / 0,50 / 0,70 | 0,30 / 0,40 / 0,40 | 16,67 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima2 | 1000 | perto | 3d | 9,73 / 10,70 / 10,90 | 9,42 / 10,80 / 11,50 | 19,44 / 33,30 / 33,40 | 19,03 / 33,30 / 33,40 |
| cima3 | 200 | toda | simples | 0,48 / 0,60 / 0,80 | 0,21 / 0,30 / 0,30 | 16,67 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima3 | 200 | toda | 3d | 4,13 / 5,20 / 6,00 | 3,93 / 4,30 / 4,40 | 16,67 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima3 | 200 | perto | simples | 0,46 / 0,60 / 0,70 | 0,21 / 0,30 / 0,40 | 16,67 / 16,70 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima3 | 200 | perto | 3d | 6,55 / 7,30 / 8,10 | 6,17 / 6,90 / 7,10 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima3 | 1000 | toda | simples | 0,56 / 0,60 / 0,70 | 0,35 / 0,40 / 0,50 | 16,67 / 16,70 / 16,70 | 16,67 / 16,70 / 16,80 |
| cima3 | 1000 | toda | 3d | 5,63 / 8,00 / 9,00 | 5,71 / 7,70 / 8,50 | 16,80 / 16,80 / 16,80 | 16,80 / 16,70 / 16,80 |
| cima3 | 1000 | perto | simples | 0,57 / 0,70 / 1,00 | 0,35 / 0,50 / 0,50 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima3 | 1000 | perto | 3d | 8,56 / 9,60 / 14,10 | 8,19 / 9,40 / 12,50 | 20,00 / 33,30 / 33,40 | 19,58 / 33,30 / 33,40 |
| cima4 | 200 | toda | simples | 12,57 / 13,80 / 14,10 | 0,88 / 1,20 / 1,30 | 45,14 / 50,10 / 50,10 | 31,39 / 33,40 / 33,50 |
| cima4 | 200 | toda | 3d | 5,20 / 5,80 / 7,30 | 5,28 / 6,00 / 6,80 | 16,67 / 16,70 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima4 | 200 | perto | simples | 11,86 / 12,70 / 12,80 | 0,60 / 0,70 / 0,70 | 22,78 / 33,40 / 33,40 | 16,67 / 16,70 / 16,80 |
| cima4 | 200 | perto | 3d | 7,34 / 7,90 / 8,40 | 5,69 / 6,10 / 6,30 | 16,67 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima4 | 1000 | toda | simples | 12,73 / 19,60 / 20,30 | 1,03 / 1,40 / 1,50 | 46,80 / 66,70 / 83,30 | 34,72 / 50,00 / 50,10 |
| cima4 | 1000 | toda | 3d | 15,28 / 16,10 / 16,50 | 16,22 / 18,00 / 18,50 | 17,22 / 16,80 / 33,30 | 18,33 / 33,30 / 33,40 |
| cima4 | 1000 | perto | simples | 12,11 / 14,20 / 15,40 | 1,19 / 1,60 / 2,10 | 25,28 / 33,40 / 33,50 | 17,50 / 16,80 / 33,30 |
| cima4 | 1000 | perto | 3d | 10,23 / 11,00 / 11,10 | 7,88 / 8,60 / 10,50 | 21,53 / 33,40 / 33,40 | 18,89 / 33,30 / 33,40 |

#### Software

| Pista | Bolinhas | Câmera | Modo | Desenho antes | Desenho depois | rAF antes | rAF depois |
|---|---:|---|---|---:|---:|---:|---:|
| cima1 | 200 | toda | simples | 0,26 / 0,40 / 0,50 | 0,19 / 0,30 / 0,30 | 16,67 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima1 | 200 | toda | 3d | 0,89 / 1,20 / 1,40 | 0,70 / 1,10 / 1,20 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima1 | 200 | perto | simples | 0,28 / 0,40 / 0,50 | 0,16 / 0,20 / 0,30 | 16,67 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima1 | 200 | perto | 3d | 8,47 / 9,00 / 10,10 | 8,34 / 9,20 / 9,60 | 16,67 / 16,70 / 16,80 | 16,66 / 16,70 / 16,80 |
| cima1 | 1000 | toda | simples | 0,41 / 0,50 / 0,50 | 0,36 / 0,50 / 0,50 | 16,67 / 16,70 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima1 | 1000 | toda | 3d | 2,60 / 3,10 / 4,00 | 2,67 / 3,00 / 3,20 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima1 | 1000 | perto | simples | 0,42 / 0,50 / 0,70 | 0,33 / 0,40 / 0,50 | 16,67 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima1 | 1000 | perto | 3d | 10,22 / 10,90 / 11,70 | 10,08 / 10,40 / 14,90 | 18,47 / 33,40 / 33,40 | 18,19 / 33,30 / 33,40 |
| cima2 | 200 | toda | simples | 0,26 / 0,40 / 0,40 | 0,20 / 0,30 / 0,50 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima2 | 200 | toda | 3d | 4,39 / 5,20 / 5,30 | 5,19 / 7,00 / 7,40 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima2 | 200 | perto | simples | 0,28 / 0,40 / 0,40 | 0,21 / 0,30 / 0,40 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima2 | 200 | perto | 3d | 10,86 / 14,60 / 16,30 | 10,93 / 13,60 / 15,80 | 17,08 / 16,80 / 33,40 | 16,80 / 16,70 / 16,80 |
| cima2 | 1000 | toda | simples | 0,53 / 0,70 / 0,80 | 0,67 / 1,10 / 1,80 | 16,67 / 16,80 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima2 | 1000 | toda | 3d | 7,70 / 10,40 / 10,70 | 6,93 / 8,60 / 10,10 | 16,94 / 16,80 / 33,30 | 16,67 / 16,70 / 16,80 |
| cima2 | 1000 | perto | simples | 0,50 / 0,60 / 0,80 | 0,42 / 0,50 / 0,60 | 16,67 / 16,80 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima2 | 1000 | perto | 3d | 9,90 / 11,00 / 11,60 | 11,45 / 12,80 / 13,80 | 20,00 / 33,40 / 33,40 | 22,91 / 33,40 / 33,40 |
| cima3 | 200 | toda | simples | 0,47 / 0,60 / 0,80 | 0,26 / 0,40 / 0,50 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima3 | 200 | toda | 3d | 4,47 / 5,10 / 5,40 | 10,58 / 21,70 / 26,80 | 16,67 / 16,70 / 16,80 | 25,69 / 50,00 / 50,10 |
| cima3 | 200 | perto | simples | 0,52 / 0,70 / 0,80 | 0,25 / 0,40 / 0,50 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima3 | 200 | perto | 3d | 7,60 / 9,10 / 11,10 | 6,53 / 8,80 / 9,20 | 16,67 / 16,80 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima3 | 1000 | toda | simples | 0,59 / 0,70 / 0,70 | 0,39 / 0,50 / 0,50 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,70 |
| cima3 | 1000 | toda | 3d | 6,26 / 8,30 / 10,00 | 6,63 / 9,00 / 9,40 | 16,67 / 16,70 / 16,80 | 16,80 / 16,80 / 16,80 |
| cima3 | 1000 | perto | simples | 0,58 / 0,80 / 0,90 | 0,39 / 0,50 / 0,60 | 16,67 / 16,70 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima3 | 1000 | perto | 3d | 9,39 / 10,40 / 11,90 | 8,84 / 11,00 / 12,60 | 21,94 / 33,40 / 33,40 | 21,11 / 33,40 / 33,40 |
| cima4 | 200 | toda | simples | 13,87 / 16,90 / 18,70 | 0,98 / 1,40 / 1,60 | 49,72 / 66,70 / 66,70 | 35,69 / 50,00 / 50,00 |
| cima4 | 200 | toda | 3d | 6,21 / 7,90 / 10,40 | 6,14 / 8,60 / 9,80 | 16,94 / 16,80 / 33,30 | 17,22 / 16,80 / 33,30 |
| cima4 | 200 | perto | simples | 12,53 / 13,70 / 13,90 | 0,79 / 1,10 / 1,20 | 24,17 / 33,40 / 33,40 | 16,67 / 16,80 / 16,80 |
| cima4 | 200 | perto | 3d | 9,18 / 10,10 / 13,60 | 6,43 / 7,20 / 7,60 | 16,67 / 16,70 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima4 | 1000 | toda | simples | 13,30 / 15,10 / 16,00 | 1,09 / 1,50 / 1,90 | 48,33 / 50,10 / 66,70 | 35,69 / 50,00 / 50,10 |
| cima4 | 1000 | toda | 3d | 18,15 / 25,00 / 29,30 | 17,34 / 19,30 / 21,80 | 20,55 / 33,40 / 33,40 | 19,72 / 33,40 / 33,40 |
| cima4 | 1000 | perto | simples | 13,81 / 15,10 / 16,10 | 1,13 / 1,40 / 1,70 | 28,47 / 33,40 / 33,40 | 16,67 / 16,80 / 16,80 |
| cima4 | 1000 | perto | 3d | 13,36 / 16,20 / 19,30 | 8,78 / 9,90 / 11,30 | 27,91 / 33,40 / 33,40 | 20,97 / 33,40 / 33,40 |

A Maratona no simples caiu para cerca de 1 ms de desenho síncrono. Na vista inteira, o intervalo de rAF ainda passa de 30 ms, mesmo com o custo de montagem dos caminhos bem menor. No 3D, o recorte rende principalmente de perto. A vista inteira com 1000 bolinhas piorou na rodada com GPU e melhorou na rodada por software. As pistas leves e as caudas de latência têm variação entre os pares medidos no host compartilhado.

### Comparação de pixels e decisões

As 384 comparações da matriz principal bateram byte a byte, com 192 no simples e 192 no 3D, divididas igualmente entre GPU e software. Outras 48 capturas 3D em DPR 2 bateram nas câmeras de perto e junto aos canhões de `cima3` e `cima4` nos dois backends. A montagem por `Path2D` também passou em 96 comparações isoladas, nas duas câmeras de `cima1` e `cima4`, com DPR 1 e 2 nos dois backends.

Foram mantidos os caminhos de piso, paredes e postes em coordenadas de mundo no simples. O piso e o recorte dos turbos referenciam o mesmo caminho. No 3D, o recorte evita copiar os topos de pinos fora da tela e executar a geometria das marcas de pouso, das roletas e dos canhões que já estavam fora do recorte anterior. O estado do pincel que afeta os desenhos seguintes foi preservado.

Com a câmera se movendo em até 35 px do mundo a cada lado, no ensaio de 60 quadros da Maratona com GPU e 1000 bolinhas, o simples de perto foi de 11,02 para 0,74 ms de desenho e de 22,78 para 16,67 ms de rAF. O 3D de perto foi de 9,84 para 7,63 ms de desenho e de 20,56 para 18,33 ms de rAF. Na vista inteira 3D, o rAF arredondou para 17,78 ms nos dois lados.

Ensaios descartados na Maratona com GPU e 1000 bolinhas. A camada opaca, o agrupamento, os sprites simples, o padrão e o atlas foram comparados ao renderizador já com caminhos ou recorte, no passo 45 e com 30 amostras. As duas primeiras conversões para `ImageBitmap` foram medidas contra `c482f3f`, no passo 180 e com 60 amostras. Os tempos são médias em ms.

| Ensaio | Tempo antes → depois | Comparação de imagem |
|---|---|---|
| Guardar cenário e piso opacos do simples em um canvas do tamanho da tela | rAF na vista inteira 30,00 → 35,00. De perto 16,67 → 16,66 | 12 de 12 iguais. O cache se perde ao mover a câmera ou mudar o zoom. |
| Um caminho por cor de bolinha no simples | Desenho de perto 1,17 → 1,16. rAF 16,66 → 16,67 | 12 de 12 divergiram. Até 43.656 pixels alterados e delta máximo de 52/255. A ordem da cobertura e a serrilha nas sobreposições mudam. |
| Sprite de bolinha no simples, 32 × 32 por cor | Desenho de perto 1,18 → 1,59. rAF 16,67 → 16,67 | 12 de 12 divergiram. Até 63.234 pixels alterados e delta máximo de 116/255. A reamostragem muda as bordas. |
| Reutilizar o padrão do piso entre ladrilhos e funis | Desenho de perto 7,52 → 7,83. rAF 17,22 → 17,78 | 6 de 6 iguais. O ensaio quente deu pouco sinal para mexer na criação a frio. |
| Topos dos pinos em `ImageBitmap` com recorte 3D | Desenho na vista inteira 23,93 → 25,83. De perto 16,78 → 11,88 | 24 de 24 iguais em GPU e software. A vista inteira perdeu tempo. |
| Ladrilhos e topos de pinos em `ImageBitmap` com recorte 3D | Desenho na vista inteira 23,72 → 24,95. De perto 16,08 → 12,93 | Ao isolar os ladrilhos, 6 de 12 divergiram, todas na vista inteira. Até 3.380 pixels alterados e delta máximo de 118/255. |
| Atlas de bolinhas e sombras de contato em `ImageBitmap` | Desenho na vista inteira 14,25 → 13,78. De perto 6,67 → 8,11 | 12 de 12 iguais. De perto o rAF também aumentou, de 16,67 para 18,33. |

### Rechecagens em ordem inversa

Dois casos do 3D foram repetidos com a versão otimizada primeiro, 120 amostras e as mesmas câmeras fixas. Na ordem original → otimizada, a Maratona inteira com GPU e 1000 bolinhas deu 14,50 → 14,49 ms de desenho e 16,94 → 17,22 ms de rAF. A diferença no tempo de desenho foi menor que 0,01 ms nesta repetição. Em `cima3` inteira com software e 200 bolinhas, o desenho deu 3,81 → 3,90 ms e o rAF ficou em 16,67 ms nos dois lados. O pico de 10,58 ms de desenho da primeira rodada não se repetiu.

As medições reproduzem o desenho do editor no Chromium e nos estados de corrida congelados acima. O tempo real do jogo ainda depende dos passos da física no mesmo quadro e da cadência do monitor.
