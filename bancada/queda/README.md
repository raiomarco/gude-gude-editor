# Conferência da queda de blocos

As referências de [física](../referencia-6e572f1-queda.json) e [pixels](../referencia-6e572f1-queda-pixels.json) foram geradas a partir de um `git archive 6e572f1` sem alterações no jogo. A referência extra anterior já incluía um roteiro manual de queda em Apocalipse. Esta matriz percorre oito pistas com o agendador em comum.

## Como os blocos caem

**Suposição sobre o `corrida.js` fechado.** O [agendador da R3](agendador.mjs), extraído de `651d9f2`, percorre ligações a partir do Começo, resolve empates pela ordem das saídas, inclui os blocos restantes na ordem da pista e preserva o Final. Para manter a prova curta e repetível, a F21 corta o primeiro bloco depois do passo 120 e distribui os cortes restantes em intervalos fixos por pista, de até 100 passos. Cada bloco treme por um segundo ou pelo tempo disponível. O relógio e o histórico do fade usam passos da simulação.

A física confere as quatro oficiais, Portal e encontro, Canhões cruzados, Funil com pinos e Apocalipse, cada uma com 200 e 1.000 bolinhas. Nas pistas de teste, algumas bolinhas largam perto das peças para exercitar portal, canhão e cano antes dos cortes.

- O conferidor compara o resumo da corrida a cada 60 passos, a ordem em `sim.blocosCaidos` e as listas das grades em torno de cada bloco cortado. A célula fina é comparada pelo índice da zona e a confirmação de piso, tanto na versão densa quanto na esparsa.
- A cada corte e nos passos amostrados, outro hash cobre o estado que o desenho usa, incluindo o tremor, o instante de cada queda, peças caídas, bolinhas, voos, canos, clarões e eventos.
- A primeira queda também é executada com dois mundos abertos que compartilham a pista. O teste confere a grade do outro mundo e a de um mundo criado depois da queda.
- As capturas comparam o RGBA do desenho 3D, com relógio fixo, câmera da pista toda e câmera perto do bloco. A amostra inclui tremor, fade e desaparecimento, com 200 ou 1.000 bolinhas conforme a pista. A prova do Worker compara o mesmo RGBA, piso e peças caídas e verifica o reinício e a posição de um corte entre passos já enfileirados.

Quem agenda os cortes também monta `d.queda` para o 3D. No Testar público, o Worker recebe a queda quando um chamador usa `motor.derrubarBlocos(ids)`. O visual simples do editor não anima o tremor e o fade dos blocos.

## Reprodução local

`ORIGINAL` e `ALVO` são pastas com os arquivos do jogo. No surge, `CHROMIUM` aponta para um executável que chama `taskset -c 4-11 /usr/bin/chromium "$@"`. Se o Playwright estiver fora do caminho de módulos do Node, indique a instalação em `PLAYWRIGHT_MODULE`.

```sh
taskset -c 2 node bancada/conferir.mjs gravar-queda ORIGINAL bancada/referencia-6e572f1-queda.json
taskset -c 2 node bancada/conferir.mjs comparar ALVO bancada/referencia-6e572f1-queda.json
taskset -c 2 node bancada/queda/pixels.mjs gravar ORIGINAL bancada/referencia-6e572f1-queda-pixels.json
taskset -c 2 node bancada/queda/pixels.mjs comparar ALVO bancada/referencia-6e572f1-queda-pixels.json
taskset -c 2 node bancada/queda/pixels.mjs comparar ALVO bancada/referencia-6e572f1-queda-pixels.json --worker
```

O diagnóstico de uma cena pode usar `--pista ID`. Para comparar só uma fase, grave a referência com o mesmo filtro `--fase tremor`, `--fase fade` ou `--fase fim-do-fade`. O histórico de quadros muda o estado dos ladrilhos.

## Resultado de 03/12/2026

Na `otimizado-2.0` em `e7cde66`, os 16 casos de física igualaram a referência. São 714 cortes, 850 resumos de estado do desenho e oito provas de isolamento. O Chromium 157.0.8103.38 com ANGLE/Vulkan na RTX 4090 reproduziu os 162 quadros em RGBA idêntico, 54 por fase.

| Falha reproduzida | Correção |
| --- | --- |
| A primeira chamada a `derrubarBlocos` nas quatro oficiais gerava `TypeError: object is not iterable` ao criar um `Map` com a grade esparsa de paredes. | `d1e3938` corrige `97e0c26`. A corrida mantém uma cópia das células alteradas, inclusive as removidas, e consulta as faixas intactas no preparo da pista. |
| A Cima3 com 200 bolinhas gerava `ReferenceError: pincel is not defined` no canhão do bloco 40, no tremor no passo 321 e no fade no 344. | `e7cde66` corrige `691ade7`. O tremor e o fade usam o contexto do canhão no quadro. |
| O Worker anterior não recebia o corte nem devolvia as mudanças no piso e nas peças. | `638d6a8` completa `74ab235`. A prova conferiu 84 de 84 quadros no Worker da integração e no PR independente, mais a ordem do corte na fila e o reinício. |

A cópia da Pages em `af7647f` passou no `bancada/pages.mjs` nos quatro ensaios e nas duas largadas ao vivo. O Worker dessa cópia também repetiu os 24 quadros de Apocalipse com queda.

A rodada anterior da v2.0 passou novamente nos 26 casos de física, nos 456 pares de quadros, nos seis casos de Worker e nas provas de dados, arrasto, fluxos e diagnóstico do editor. Os quadros anteriores incluem o roteiro manual de Apocalipse da referência extra.

As duas referências da 1.95 também passaram sobre o código de `c0bf620`, exercitando a leitura dos formatos anteriores do conferidor.

### Branches dos PRs

As 12 branches passaram nos 16 casos de física com queda. A comparação visual também passou em todas:

| Branch | Prova visual |
| --- | --- |
| `pr/codificar` | Módulos usados na captura idênticos aos de `6e572f1`. |
| `pr/desenho-cache` | 162 de 162 quadros. |
| `pr/diagnostico-testar` | Módulos usados na captura idênticos aos de `6e572f1`. |
| `pr/grade-fina` | 162 de 162 quadros. |
| `pr/ima-editor` | Módulos usados na captura idênticos aos de `6e572f1`. |
| `pr/leituras-rapier` | 162 de 162 quadros. |
| `pr/montagem-editor` | 162 de 162 quadros. |
| `pr/pas-rapidas` | 162 de 162 quadros. |
| `pr/portais` | 162 de 162 quadros. A prova específica da grade de portais também passou quando cai o azul ou o rosa. |
| `pr/preparar-pista` | 162 de 162 quadros. |
| `pr/reuso-editor` | 162 de 162 quadros. |
| `pr/worker-testar` | Módulos da captura direta idênticos aos de `6e572f1`. Com o Worker, 84 de 84 quadros após `1b29632`. |

## v2.7 — contexto do ladrilho e da rampa em janela

O canvas do ladrilho e os da rampa usavam `willReadFrequently` na integração
`40fba21`, embora a geração dos ladrilhos só desenhe nessas telas. O
perfil da M3 em `med/janela:bancada/janela/README.md`
localizou o custo na cópia da sombra do piso para o ladrilho e, depois de trocar
só esse contexto, na rampa. A correção usa o contexto 2D padrão também na
máscara do chão, nas pontas e no cache da rampa. O PR 15 (`queda-ladrilhos`)
usa os mesmos contextos que forçam desenho em software. O PR 12
(`queda-rampa`) já usa o padrão.

Em 05/12/2026, o surge rodou Chromium 157.0.8103.38 em janela X11 no Xvfb
(2.800 × 1.800 × 24), ANGLE/Vulkan na RTX 4090 Laptop, CPUs 4–11 e escopo
systemd de 4 GiB. Node 26.13.1 na CPU 2. Os testes dividiram a GPU com outros
ensaios. O load de um minuto foi de 15,32 a 32,42 nas tomadas em lotes.

O medidor de `med/janela` rodou a Maratona 3D com 1.000 bolinhas, 1.280 × 720,
DPR 1 e zoom de 0,55× seguindo a frente. Foram 20 quadros de aquecimento e 180
após o primeiro ganhador, com a ordem dos três lados girando a cada rodada.
Cada versão usou sua física. As tomadas registraram o primeiro ganhador no
passo 71, os mesmos 13 cortes e a assinatura `e5e38cd7`.

| Vista | Medida | v2.7 (`0741412`) | Otimizado anterior (`40fba21`) | Corrigido |
| --- | --- | ---: | ---: | ---: |
| Pista toda | P95 do desenho em lotes (ms) | **54,0** | **36,2** | **32,7** |
| Segue a frente | P95 do desenho em lotes (ms) | **7,3** | **26,8** | **3,6** |
| Segue a frente | P95 do desenho, um quadro por rAF (ms) | 7,2 | 29,1 | 4,4 |
| Segue a frente | P95 do intervalo entre rAFs (ms) | 16,8 | 50,0 | 16,8 |

Cada célula é a mediana de três tomadas. Em lotes e seguindo a frente, o
corrigido ganhou dos dois controles nos três pares. Na pista toda, ganhou da v2.7 nos três
pares e do otimizado anterior em dois. Os p95 por rodada, na ordem da tabela,
foram 70,4 / 47,2 / 34,9, 54,0 / 36,2 / 32,7 e 40,1 / 29,6 / 32,0 ms com a
pista toda. Seguindo a frente foram 13,1 / 32,1 / 3,6, 6,7 / 26,8 / 4,8 e
7,3 / 23,1 / 3,5 ms.

No controle com espera por rAF, o desenho e o intervalo entre quadros melhoraram
nos três pares contra o otimizado anterior. O intervalo mediano empatou com
a v2.7, com piora no terceiro par (33,4 → 49,9 ms).

O Chromium headless reproduziu os 162 quadros RGBA da referência da v2.7,
com tremor, fade, desaparecimento e as duas vistas. O conferidor de
`bancada-2.7` reproduziu 16 cenários com queda e oito corridas de 60 segundos
nas quatro pistas oficiais. As referências foram geradas a partir de
`0741412`, com 200 e 1.000 bolinhas. Os resumos de física, as grades e os
estados de desenho bateram.

A comparação direta na Maratona reproduziu também os 128 quadros RGBA
amostrados pelo roteiro acima, com 32 capturas por combinação de vista e DPR
(1 e 2). O ensaio headless comparou o tampão de pixels e o hash de cada lado.
