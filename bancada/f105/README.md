# F105 · Reentrada do Testar

**As duas candidatas passaram na física e nos 10.304 quadros por versão.** A segunda reduziu o heap após Voltar em 28,8 MiB na Maratona e 23,5 MiB na Longa, sem piora de reentrada acima do A/A. [Atribuição do tempo](perfil/README.md) · [Reprodução](REPRODUZIR.md)

Base v2.95 `b340a53`. A primeira candidata, `v295/testar-corridas` em `7e6eb1d`, isola o cancelamento do quadro, a invalidação das aberturas, a carga do Rapier, o prazo do aviso 3D e a câmera de `71a4b5f`. O desenho é descartado na abertura seguinte, como na base. Nenhuma mudança nos módulos de física ou desenho.

A medição usa a F103 (`407a9d0`), que estende a F101 (`2f9bef6`). Cada par de 30 ciclos por lado começa após reserva exclusiva com carga de um minuto abaixo de 10. A ordem é AB, BA, AB por pista. Para cada lado, toma-se a mediana dos ciclos 2 a 30. A/A é a amplitude das três medianas da base. O ganho de memória é medido no ciclo 30 após coleta forçada por CDP. PSS devolvido é a diferença entre o Testar aberto e o editor depois de Voltar, somando os processos do Chromium.

A bissecção é uma série separada, instrumentada, com marcas do Chrome e amostragem do renderer identificado por uma marca da própria página. A matriz usa o Worker de bancada `6ff4580` apenas no braço de compatibilidade. A entrega não inclui Worker.

## Memória e tempo

A segunda candidata é `v295/testar-memoria` em `a630813`, filha de `7e6eb1d`. Solta apenas quatro referências em Voltar. O GC pode então recolher o desenho 3D, a pista e os objetos associados. A candidata mantém as telas compartilhadas da rampa, a camada do Simples e o canvas principal. Os dois diffs contra a v2.95 afetam apenas externo.js, com [41 inserções e 10 remoções](corridas/diff-stat.txt) e [44 inserções e 10 remoções](memoria/diff-stat.txt).

A [bissecção por recurso](perfil/README.md) encontrou quase todo o tempo de criação no preenchimento da grade. A frequência da CPU explica boa parte da variação observada nesta rodada. Não foi possível isolar um trecho de liberação que reproduzisse a piora da F103 nas duas pistas. As quatro referências foram escolhidas pela queda do heap e pelo pequeno alcance da mudança. A segunda branch só foi criada depois dos seis pares dessa variante.

Em 720 ciclos, nenhum aumento da mediana de reentrada superou a amplitude da própria base. A Maratona de corridas teve uma diferença no sentido oposto, também acima da amplitude. Por isso fizemos mais 270 ciclos de confirmação. Não se deve interpretar a melhora de uma rodada como ganho de velocidade deste código. A economia de memória se repetiu nas duas pistas com a segunda candidata.

| Candidata e pista | Montar A → B | Criar A → B | A/A criar | Primeiro 3D A → B | A/A 3D | Total A → B | A/A total |
|---|---:|---:|---:|---:|---:|---:|---:|
| Corridas · Maratona | 59,8 → 49,8 | 3.753,6 → 2.964,8 | 123,4 | 177,5 → 153,3 | 22,0 | 4.084,9 → 3.260,9 | 126,2 |
| Corridas · Maratona, confirmação | 43,4 → 45,7 | 2.640,2 → 2.803,0 | 469,2 | 133,4 → 135,7 | 24,0 | 2.860,6 → 3.059,7 | 482,5 |
| Corridas · Longa | 41,9 → 41,0 | 2.092,7 → 2.160,9 | 159,7 | 206,8 → 209,5 | 12,5 | 2.402,6 → 2.476,5 | 192,4 |
| Memória · Maratona | 43,7 → 43,6 | 2.696,1 → 2.812,9 | 554,8 | 136,1 → 141,6 | 32,0 | 2.957,4 → 3.049,7 | 636,6 |
| Memória · Longa | 41,8 → 37,0 | 2.111,1 → 1.953,9 | 96,0 | 199,5 → 198,0 | 18,2 | 2.391,7 → 2.209,7 | 84,3 |

Tempos em ms, desde o clique até o retorno do primeiro callback que desenha em 3D. Não inclui apresentação no monitor. Os seis trechos somam o total em cada ciclo. Medianas de trechos diferentes não são aditivas. As sondas registraram também uma reentrada imediata por lado depois dos 30 ciclos. A v2.95 fez dois callbacks no mesmo quadro e as candidatas fizeram um.

| Candidata e pista | Heap em MiB | PSS fora em MiB | PSS devolvido em MiB | A/A devolvido | Canvas em Mpx | Sombras em Mpx |
|---|---:|---:|---:|---:|---:|---:|
| Corridas · Maratona | 50,88 → 46,51 | 648,66 → 628,25 | 9,46 → 11,82 | 0,97 | 28,67 → 24,85 | 18,00 → 18,00 |
| Corridas · Longa | 44,49 → 44,62 | 580,42 → 574,11 | 5,45 → 11,82 | 4,04 | 24,54 → 24,54 | 18,00 → 18,00 |
| Memória · Maratona | 46,33 → 17,53 | 645,72 → 564,35 | 6,96 → 86,52 | 12,15 | 24,85 → 3,95 | 18,00 → 0 |
| Memória · Longa | 44,67 → 21,18 | 579,94 → 539,44 | 6,21 → 52,93 | 8,24 | 24,54 → 4,02 | 18,00 → 0 |

O PSS fora da segunda candidata caiu 81,37 e 40,50 MiB, ante amplitudes A/A de 3,65 e 12,02 MiB. A amplitude do heap foi 5,10 e 6,81 MiB. A segunda candidata não assegura devolução imediata. As leituras são após HeapProfiler.collectGarbage e duas animações do editor. Os pixels de canvas contam todas as telas vivas observadas na página. As sombras conhecidas são contadas separadamente pelo desenho. Zerar esse contador sozinho não provaria que a memória foi devolvida.

### Pares e carga

Para cada célula de par, a tabela mostra a carga de um minuto na reserva, seguida das medianas A e B em ms na ordem das colunas. Na execução, o segundo par de cada pista começou por B.

| Série | Par 1 · AB | Par 2 · BA | Par 3 · AB |
|---|---|---|---|
| Corridas · Maratona | 7,28 · 4.108,1 / 2.993,3 | 5,73 · 4.084,9 / 3.260,9 | 6,82 · 3.981,9 / 3.312,7 |
| Corridas · Longa | 7,20 · 2.361,8 / 2.335,9 | 5,75 · 2.554,2 / 2.476,5 | 9,87 · 2.402,6 / 2.766,2 |
| Memória · Maratona | 7,47 · 2.957,4 / 3.049,7 | 5,40 · 2.852,5 / 2.752,6 | 9,25 · 3.489,1 / 3.198,6 |
| Memória · Longa | 5,31 · 2.391,7 / 2.209,7 | 5,78 · 2.450,3 / 2.165,0 | 5,99 · 2.366,0 / 2.365,4 |

A unidade leu /proc/loadavg em laço até obter uma janela. Como na F103, o limite vale na reserva de cada par. Houve duas leituras acima de 10 depois de iniciar o navegador, 10,97 no B do terceiro par de corridas na Maratona e 10,17 no A do primeiro par de memória na Longa. O arquivo frequencia.tsv é auxiliar e incompleto, iniciado no ciclo 13 da primeira Maratona de corridas. Amostra a mediana dos oito CPUs permitidos a cada 250 ms e registra pista e par, lado, ciclo, carga, contagem e MHz médio, mínimo e máximo. Para a atribuição usamos a medição de 8 ms no núcleo do renderer, separada dos pares.

**Confirmação de corridas na Maratona.** A, B e A2 rodaram em rotação (A B A2, B A2 A, A2 A B), onde A2 é outra cópia da mesma base com navegador novo. As cargas de reserva foram 4,64, 6,68 e 4,04. Todas as nove leituras de abertura ficaram abaixo de 10. Medianas A de 3.138,3, 2.774,6 e 2.655,8 ms, A2 de 2.987,9, 2.929,6 e 2.791,6 ms e B de 3.059,7, 3.624,1 e 2.990,5 ms. A diferença de +199,1 ms contra a mediana dos seis controles cabe na amplitude de 482,5 ms usada pela F103. Supera o maior desvio entre A e A2 de uma mesma rodada, de 155,0 ms. O sinal se inverteu entre as séries. Não há demonstração de equivalência estatística nem de ganho sustentado.

[Corridas](corridas/memoria.jsonl) · [Confirmação](corridas/controle.jsonl) · [Memória](memoria/memoria.jsonl) · [Janelas de corridas](corridas/janelas.tsv) · [Janelas de memória](memoria/janelas.tsv)

## Provas de comportamento e física

| Prova | Corridas | Memória |
|---|---:|---:|
| Assinaturas e sondas da v2.95 | [44/44 e 6/6](corridas/fisica.log) | [44/44 e 6/6](memoria/fisica.log) |
| Checkpoints em Maratona e Tudo Caro | [6/6](corridas/checkpoint.log) | [6/6](memoria/checkpoint.log) |
| A17 · reiniciar durante a carga | [21/21](corridas/a17.log) | [21/21](memoria/a17.log) |
| A18 · falha de carga ou de montagem | [12 RTX](corridas/a18-rtx.log) e [12 software](corridas/a18-software.log) | [12 RTX](memoria/a18-rtx.log) e [12 software](memoria/a18-software.log) |
| Carga fria | [12/12](corridas/fria.log) | [12/12](memoria/fria.log) |
| Superfícies do editor, Simples e 3D | 4/4 perfis | 4/4 perfis |

Cada checkpoint conferiu posições, ordem e 300 passos de 30 bolinhas por Object.is. Na reta da A17, as candidatas criaram um mundo contra dois na base, com câmera X 2.849,6 e zoom 0,547661. Na A18, Recomeçar pelo aviso criou um mundo e manteve X 1.359 e zoom 0,256301 da base. As duas provas compararam a câmera efetivamente usada e o RGBA. Sair durante o download impediu iniciar o Rapier. Sair durante a instanciação não deixou uma montagem tardia.

## Matriz de imagem

Chromium 159.0.8154.6 em janela Xvfb. [RTX 4090 Laptop, ANGLE NVIDIA Vulkan](corridas/gpu.log), com Canvas e raster acelerados. [SwiftShader](corridas/r5-software-dpr1-2ms.log) com Canvas e raster em software. Os perfis cruzam os dois rasters, DPR 1 e 2, custos fixos de 2 e 9 ms e código síncrono ou Worker de bancada. As tomadas de cada candidata são independentes e usam o mesmo conjunto de controles da v2.95. Os arquivos brutos da matriz estão em [corridas](corridas), com os quatro braços identificados no segundo registro de cada arquivo de erro. Os demais testes têm arquivos próprios por candidata.

| Prova | RTX por candidata | SwiftShader por candidata | Corridas | Memória |
|---|---:|---:|---:|---:|
| Fluxo real | 512 | 512 | 1.024 | 1.024 |
| R5 | 3.136 | 3.136 | 6.272 | 6.272 |
| Seis cortes | 1.504 | 1.504 | 3.008 | 3.008 |
| Total | 5.152 | 5.152 | **10.304/10.304** | **10.304/10.304** |

Zero diferença de RGBA, estado ou câmera e nenhuma variante no A/A. O fluxo verificou a carga suspensa, o zoom, o retorno ao editor e a reentrada antes e depois do prazo do aviso 3D. As cenas F52 da R5 na RTX mantiveram intervalo real de 200 ms. Os seis cortes em Maratona e Tudo Caro incluem três com acompanhamento e três com câmera parada, com tremor e queda completos.

Nos verificadores de [corridas](corridas/verificacao.json) e [memória](memoria/verificacao.json), o campo `falhas` conta os 24 quadros conferidos com falhas induzidas da A18. As listas de variantes e pendências estão vazias. [Como reproduzir e conferir](REPRODUZIR.md).

**Recomendação.** Para reduzir a retenção ao voltar ao editor, prefira `a630813`. A economia depende de quando o navegador executar a coleta. Para levar apenas as correções de comportamento, `7e6eb1d` é independente. Não há evidência de que um dos dois acelere a física. Continua em aberto a contribuição exata da frequência da CPU nos pares históricos. A F105 não muda a branch `v295/testar-ciclo`.
