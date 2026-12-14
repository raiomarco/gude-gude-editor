# F98c · Preparo da pista no Worker

**Reprovada. Descartar a ideia e manter a versão publicada em 5299be8.** Na RTX, o quadro 2 da Maratona com queda, 1920 × 1080, DPR 2, Worker ligado e custo de 2 ms, produziu `8026fcca`. A base não o produziu em 602 tomadas, nem nos dois controles históricos do mesmo caso. A diferença de 43 pixels basta para reprovar. A prova identifica o desvio, mas não isola sua causa.

A [candidata 5006c26](https://github.com/raiomarco/gude-gude-editor/commit/5006c2654ace246ff61f56675d5714ad382d3bae) tem como pai direto a [base 5299be8](https://github.com/raiomarco/gude-gude-editor/commit/5299be87ce43086fd786c780f135676cb8c8be94). Auditoria a partir da bancada em `e850961`. O [diff completo](diff.txt) tem 23 adições e 3 remoções em quatro arquivos.

## O que mudou

- Em `editor.js` entraram sete linhas antes do preparo original. Só o callback marcado para Worker antecipa o retorno. Em `externo.js`, só `querWorker` ativa a marca. Os testes dessas guardas são novos no código compartilhado e dão falso no modo local.
- Sem Worker, os 293 bytes do preparo e da revisão e os 1.244 bytes das opções e montagem local são idênticos aos da base. O preparo síncrono continua antes da função de revisão e da Promise. Ao retirar apenas a guarda nova, todo o editor coincide byte a byte. Em `externo.js`, tudo fora da ativação e de `recomecarNoWorker` coincide. A [prova por código e execução](local.mjs) também compara callback ausente, exceção síncrona e invalidação por arrasto. [Hashes e ordem das chamadas](local.txt).
- Com Worker, o aquecimento ocioso continua seguindo a revisão da pista. Para uma bandeira, a página envia o checkpoint, a quantidade e a semente. O Worker usa a grade de preparo para calcular os lugares e só os devolve no retrato `pronto` dessa modalidade. Pelo Início a página conserva os lugares que já tinha. A mensagem de volta não duplica as 1.000 posições da fita. Em caso de falha na criação, o motor local assume e prepara sob demanda. Física e desenho permanecem nos arquivos da base.

## Física, bandeiras e contingência

O [registro de física](dados/fisica.jsonl) contém 44/44 casos e 6/6 sondas por motor. A bancada usa `conferir.mjs` de `6b8e269` e o adaptador da R6c para o protocolo do Worker em uma thread do Node. A saída de erro da unidade ficou incompleta. As 100 assinaturas e os dois resumos constam na saída principal.

A [sonda no Chromium](dados/sonda.jsonl.gz) comparou 22 pistas, 56 bandeiras e 1.680 posições com semente fixa. Ordem, poses, câmera, quantidade e situação coincidiram nos dois motores com a referência local. As coordenadas do Worker coincidiram com a simulação por `Object.is`. Houve zero preparos na página com o Worker funcionando. Na Maratona, o envio de `criar` lançou erro induzido em um ensaio. Em outro, o protocolo recebeu `iniciou` e ficou sem `pronto` até o prazo real de 20 s. Nos dois, não havia preparo local no envio e o fallback reproduziu as três bandeiras.

## Imagem

Chromium 159.0.8154.6 em Xvfb, com escopo de 4 GiB. A bancada conferiu o renderer nas saídas de cada série. Perfil A com ANGLE NVIDIA Vulkan 1.4.357, GeForce RTX 4090 Laptop, Canvas 2D e raster acelerados. Perfil B com ANGLE SwiftShader Vulkan em software. [Matriz conferida](matriz.txt) e [dados originais](dados/).

| Prova | Quadros de corrida ou gesto | Resultado |
| --- | ---: | --- |
| R5 | 5.920 | Iguais |
| Seis cortes por pista | 4.464 | Iguais |
| Checkpoints | 1.856 | Todos no conjunto da base |
| Arrasto | 512 | Iguais |
| F73 SwiftShader | 13.200 | Iguais e 160/160 aberturas aceitas |
| F73 RTX | 13.200 | 13.198 no conjunto da rodada e 160/160 aberturas aceitas |

A F73 cruzou 320 × 239, 585 × 464, 911 × 697, 1280 × 720 e 1920 × 1080 com Maratona e Tudo Caro, normal e queda, DPR 1 e 2. São 40 aberturas por combinação de raster, motor e custo interno fixo de 2 ou 9 ms. A fita conferiu a câmera efetiva de `desenharSimples` na abertura e de `desenharQuadro` em 3D, os estados, as poses e os cortes. Cada caso tem dois controles completos e a abertura da Maratona na RTX tem pelo menos cinco controles. A prova dos cortes acompanha o tremor e a queda com a câmera seguindo a bolinha em três cortes e parada em outros três.

Os [checkpoints na RTX](dados/checkpoints-a.jsonl.gz) tiveram duas variantes em cima1, DPR 2, 2 ms, sem Worker. No quadro 16 a base produziu `5da7aa93` e `bed80d47` uma vez cada. No 31 produziu `4293f1c0` e `8c93400a` uma vez cada. A candidata coincidiu com o segundo hash em ambos.

### Conjunto da base na F73

A primeira matriz da RTX teve 49 quadros ou aberturas com variação. Em oito casos, 15 hashes da candidata ficaram fora do conjunto inicial. O [capturador](capturar.mjs) guardou os bytes RGBA do mesmo vetor usado no SHA-256, sem reler o canvas. O servidor local conferiu tamanho e hash antes de gravar. Os [arquivos gzip](imagens/) são deduplicados pelo conteúdo. O nome informa SHA-256 e dimensões físicas. Cada pixel tem quatro bytes RGBA, da esquerda para a direita e de cima para baixo. As imagens das divergências iniciais foram versionadas antes dos retestes nos commits `035a03b`, `11e2bfa` e `44904c5`. As variantes novas dos controles também ficaram arquivadas.

Para cada caso, a base fez 300 tomadas sem perturbação e 300 com perturbação, em até três contextos intercalados. Cada tomada avança até o último quadro procurado e completa a fita se houver algum acerto. A espera real varia em ciclos de 0, 0,1, 35,4, 0,2, 1, 0,1, 35,4, 0, 0,1 e 2 ms. As esperas de 35,4 ms ocorrem antes da abertura em Simples e as demais antes das opções. Há também ocupação de 25 ms a cada 100 ms na CPU 6. O relógio simulado permanece igual. O [roteiro de repetição](repetir.mjs) exige a câmera e os estados da referência até o último quadro medido.

| Caso sem reprodução nesta rodada | Conjunto da base, com frequências em 602 tomadas | Candidata | Diferença para o primeiro controle |
| --- | --- | --- | --- |
| Maratona, queda, Worker, 2 ms, quadro 2 | `72932493` × 598, `8c66c373` × 2, `4987f743` × 2 | `8026fcca` | 43 pixels, x 1263–2505, y 759–1894 |
| Tudo Caro, normal, sem Worker, 9 ms, quadro 2 | `f2a00225` × 598, `86a692dd` × 3, `017cac59` × 1 | `64c88674` | 30 pixels, x 1222–1950, y 239–1679 |

Os dois casos são 1920 × 1080, DPR 2. Cada canal RGB variou no máximo uma unidade e o alfa ficou igual. O critério exige igualdade exata. A [comparação histórica](historico.tsv) encontrou `64c88674` em 58/302 controles de 5299be8 na F98, no mesmo caso normal, com os mesmos estados, câmera, cortes, motor, custo e renderer. A reprodução em outro modo de queda não entra nessa conta. Assim, 13 dos 15 hashes apareceram nos controles novos e 14 dos 15 têm reprodução se incluirmos o histórico exato. Mesmo contando o histórico, o quadro da Maratona reprova pela [regra do conjunto da base](../AGENTS.md).

[Diferenças por pixel dos 15 alvos](pixels.tsv) · [Conjuntos por quadro com SHA-256 completo e contagens](variantes.tsv) · [Acertos por alvo](variantes.txt). O quadro 0 é a abertura. O sufixo do caso indica o DPR. Na série, a e b são os perfis, w0 e w1 identificam o motor local e o Worker e o último número é o custo em ms.

### Interrupções e contagem

- A R5 na RTX, sem Worker, 9 ms e DPR 1, excedeu 15 s ao inicializar portal-e-encontro após 14 casos. O [registro parcial](dados/parcial/) foi preservado. Repetimos a série inteira com limite de inicialização de 60 s e contamos a série completa uma vez.
- Em uma tomada extra da base na RTX sem Worker a 2 ms, o roteiro leu `teste.cam` depois da espera pelo hash e encontrou uma câmera diferente da usada para desenhar. O controle incompleto não entrou na prova. [A correção](retomar-controles.sh) registra a câmera antes da espera. O parâmetro de retomada não chegou à unidade filha, então os quatro casos foram repetidos integralmente. A coluna de controles limpos também inclui as 524 tomadas anteriores válidas, com câmera e estados conferidos. São 132 de Maratona normal a 585, 131 de Maratona com queda a 1920, 130 de Maratona normal a 1920 e 131 de Tudo Caro normal a 1920. Os demais controles da rodada são independentes dessa interrupção.

O total final foi de 5.324 tomadas adicionais da base. A conferência dos 86 pontos com variação, incluindo variantes que só apareceram nas repetições, verificou tamanho e SHA-256 de 212 imagens da F73. Outras quatro imagens cobrem os checkpoints.

## Conferência

No diretório desta auditoria, com os objetos Git de ambas as revisões e de `f5d626d` da F98, Node, Python e NumPy, os comandos abaixo recalculam o resultado. A saída 1 de `variantes.py` depois do resumo indica hash fora do conjunto. É o resultado esperado para esta candidata.

```bash
node local.mjs
python3 -I conferir.py fisica matriz
python3 -I pixels.py | diff -u pixels.tsv -
python3 -I historico.py | diff -u historico.tsv -
python3 -I variantes.py
```

Para refazer a bateria, use uma cópia temporária no surge com o histórico da bancada e das auditorias. Mantenha a pasta `bancada/f98c` com os roteiros, sem os resultados anteriores. As dependências locais incluem Playwright, Chromium 1255, Node 26, Xvfb, Vulkan, CPUs 4–11, 16–23 e 28, systemd de usuário e a fila de carga. A [preparação](preparar.sh) recupera a R6c e a R6c-2. A [adaptação](adaptar.sh) compara os dois lados no mesmo motor. A [instrumentação](fotografar.py) separa a captura do reteste. Com `/tmp/gude-f98c` livre, a sequência da matriz é a seguinte.

```bash
mkdir -m 700 /tmp/gude-f98c
t=/tmp/gude-f98c/serie
bash unidade.sh preparar bash preparar.sh "$t"
bash adaptar.sh "$t"
python3 -I fotografar.py "$t"
bash unidade.sh fisica python3 -I "$t/fisica-paralela.py" "$t"
bash unidade.sh sonda bash ensaio.sh "$t" a sonda
bash matriz.sh "$t" f73 checkpoints arrasto cortes r5
```

Cada etapa pesada passa por [unidade.sh](unidade.sh) e [carga.sh](carga.sh). Uma série com exclusividade na F73 termina com código 1. Antes de repetir, confira os registros, compacte com `python3 -I arquivar.py nome-da-serie` e versione as imagens, os arquivos de erro e os JSONL compactados. A repetição procura os alvos nas fitas da nova execução. Nesta rodada usamos os comandos abaixo após a preservação da matriz. O último já inclui a correção de leitura da câmera.

```bash
bash repetir.sh "$t" f73-a-w1-2 f73-a-w1-9 f73-a-w0-9
bash retomar-controles.sh "$t"
```

## Largada por bandeira

A [medição](navegador.mjs) usa `?worker=1`, janela 1280 × 720, DPR 1, CPU da página a 4× via CDP e escalonamento nativo do Worker. O limite do campo sobe de 32.000 para 64.000 apenas nesta fita, nos dois lados, para acomodar a Maratona. A página marca a primeira bandeira, aciona Testar imediatamente e clica em Largar assim que o botão habilita. O tempo vai de Testar até o primeiro quadro que confirma a largada das 30 bolinhas.

São nove trios por perfil e pista. A candidata fica entre dois controles da base, que trocam de ordem a cada trio. O ganho é a mediana das diferenças entre a média dos controles e a candidata. O A/A é a mediana das diferenças absolutas entre controles. As medianas de cada lado são calculadas separadamente.

O [roteiro de ganho](ganhos.sh) exige load1 menor que 10 antes de medir e descarta tentativas que atinjam 10 em qualquer amostra. A frequência vem de `scaling_cur_freq` das CPUs 4–11 a cada 100 ms e nos extremos da tomada. A normalização de cada tempo multiplica os ms pela média dos MHz no intervalo e divide por 2.400. É uma aproximação, pois há esperas e trocas de núcleo. A memória soma `usedSize` e `backingStorageSize` da página após coleta forçada fora do intervalo. Exclui o Worker, a GPU e parte do RSS. Para repetir, use `bash ganhos.sh "$t"` e depois `python3 -I conferir.py ganhos`.

### Resultados em 14/12/2026

Das 110 tentativas, 108 ficaram abaixo de 10 em todas as amostras. Os dois descartes foram na RTX. O maior load1 aceito foi 9,86 em A e 7,01 em B. Cada controle da base preparou uma vez na página e a candidata nenhuma. Os tempos abaixo estão em ms. Os pares de MHz são as medianas da base e da candidata.

| Perfil e pista | MHz base / candidata | Tempo bruto base / candidata | Ganho bruto | A/A bruto | Ganho a 2.400 MHz | A/A a 2.400 MHz | Economia da página | A/A da página |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A · Maratona | 3.089 / 3.319 | 874,20 / 410,00 | 496,80 | 113,00 | 646,97 | 144,89 | 18,88 MiB | 0,01 MiB |
| A · Tudo Caro | 3.407 / 3.836 | 874,65 / 472,40 | 404,15 | 11,70 | 516,22 | 97,74 | 21,01 MiB | 0,01 MiB |
| B · Maratona | 2.900 / 3.043 | 1.065,70 / 679,70 | 375,10 | 23,20 | 450,95 | 96,31 | 18,63 MiB | 0,01 MiB |
| B · Tudo Caro | 3.048 / 3.134 | 1.277,55 / 901,20 | 385,15 | 28,70 | 457,75 | 140,51 | 20,76 MiB | 0,00 MiB |

Tanto o ganho bruto quanto o normalizado superaram o A/A em 8/9 trios da Maratona na RTX e 9/9 nos outros três cenários. A economia de memória superou o A/A em 36/36. A conclusão de desempenho vale para a largada imediata por bandeira. O ganho não altera a reprovação de imagem.

[Resumo e medianas por medida](ganhos.txt) · [Tomadas A com carga e frequências](dados/ganho-a.jsonl.gz) · [Tomadas B com carga e frequências](dados/ganho-b.jsonl.gz)
