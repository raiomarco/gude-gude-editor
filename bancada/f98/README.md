# F98 · Preparo da pista no motor escolhido

**Reprovada para promoção.** A largada imediata pela bandeira ficou mais rápida e consumiu menos memória da página. Pelo Início após dois segundos no editor, o tempo bruto ficou dentro do A/A nos quatro cenários. A F73 também encontrou hashes RGBA exclusivos da candidata na RTX.

A base é [5299be8](https://github.com/raiomarco/gude-gude-editor/commit/5299be87ce43086fd786c780f135676cb8c8be94) e a candidata é [39f4f3b](https://github.com/raiomarco/gude-gude-editor/commit/39f4f3be1c980240afc931c98cd627ae50eac805), 15 linhas adicionadas e 7 removidas em quatro arquivos. A auditoria partiu de `6f7b18d` da bancada. Nenhuma alteração de publicação.

## Mudança

O agendamento ocioso do editor continua associado à mesma revisão. Em `externo.js`, o motor local prepara essa montagem imediatamente no callback. Com `?worker=1`, o editor envia a pista ao Worker sem preparar a física na página. Na largada por uma bandeira, envia o ponto junto com a quantidade e a semente. O Worker usa as grades de `prepararPista` para calcular os lugares e guarda os mesmos lugares nas opções para o recuo da física. A resposta `pronto` devolve as coordenadas originais para a câmera, inclusive se a lista vier vazia. A grade de pisos do desenho continua vindo no retrato. Bandeiras, avisos, desenho e física permanecem com as rotinas de antes.

Em falha na criação, o fluxo já existente reabre no motor local. O preparo ocorre no cálculo dos lugares ou na criação do mundo. O código de falha induzida só existe em [navegador.mjs](navegador.mjs).

## Física e posições

- [Comparação com as referências da v2.95](dados/fisica.jsonl) pelo conferir.mjs da bancada em `6b8e269`. Os 44 casos e as seis sondas passaram em cada motor. O adaptador da R6c executa o protocolo do Worker em uma thread do Node.
- [Sonda em Chromium](dados/sonda.jsonl.gz) com semente fixa na RTX. Em 22 pistas, as 56 bandeiras e 1.680 posições coincidiram no motor local e no Worker da candidata com a referência local de 5299be8. Comparação estrita de ordem, poses, câmera, quantidade e situação. No Worker também houve comparação por Object.is das coordenadas da mensagem e da simulação. A chamada a prepararPista na página ficou em zero com o Worker funcionando.
- Na Maratona, a bancada lançou um erro no envio de criar e, separadamente, confirmou iniciou sem entregar pronto. Nesse segundo caso, manteve o prazo real de 20 s. Em ambos havia zero preparos locais no envio. O motor local assumiu e reproduziu as três bandeiras e a câmera.

## Largada e memória

Chromium 159.0.8154.6 em janela Xvfb, 1280 × 720, DPR 1, CPU da página em 4× via CDP. O Worker usa o escalonamento nativo do Chromium. Perfil A com ANGLE Vulkan NVIDIA RTX 4090 Laptop e raster acelerado. Perfil B com ANGLE Vulkan SwiftShader, Canvas 2D e raster em software. Os registros contêm os renderers conferidos. O limite do campo passa de 32.000 para 64.000 só nesta fita para acomodar a Maratona, como na F93.

Em cada cenário, nove trios em contextos novos, alternando A/B/A′ e A′/B/A. A e A′ são a mesma base. O relógio vai do clique em Testar ao primeiro quadro desenhado com largada confirmada. O botão Largar recebe o clique assim que é habilitado. Os valores são medianas dos ganhos pareados (média dos dois controles menos candidata) e do ruído absoluto |A − A′|. Positivo significa economia. Os pares na tabela mostram ganho / A/A. A [tabela completa](ganhos.txt) inclui medianas de cada lado e tempo até habilitar o botão.

| Perfil e pista | Partida | Tempo bruto (ms) | A 2.400 MHz (ms) | Página após GC (MiB) |
| --- | --- | ---: | ---: | ---: |
| A Maratona | Bandeira | 520,70 / 58,80 | 647,49 / 23,41 | 18,87 / 0,01 |
| A Tudo Caro | Bandeira | 541,95 / 56,80 | 684,35 / 185,62 | 20,76 / 0,01 |
| B Maratona | Bandeira | 399,85 / 164,60 | 502,61 / 335,93 | 18,63 / 0,01 |
| B Tudo Caro | Bandeira | 595,15 / 169,50 | 707,08 / 130,59 | 20,76 / <0,01 |
| A Maratona | Início | 8,95 / 28,20 | 13,94 / 28,53 | 18,59 / <0,01 |
| A Tudo Caro | Início | −8,05 / 27,00 | 4,95 / 18,43 | 20,73 / 0,01 |
| B Maratona | Início | −43,25 / 148,30 | −43,33 / 96,16 | 0,04 / 0,03 |
| B Tudo Caro | Início | 30,25 / 140,00 | 73,99 / 42,07 | ≈0 / 0,01 |

**Bandeira** usa 30 bolinhas e Testar imediatamente após posicionar o checkpoint, antes do callback ocioso. A base chama prepararPista na página uma vez e a candidata zero. O tempo bruto superou o A/A em 9/9 trios de cada pista no A e 7/9 de cada no B. O ganho de memória superou o A/A em todos.

**Início** usa 1.000 bolinhas após dois segundos no editor, como na F93. No A, todas as tomadas enviaram preparar antes de criar. A base já tinha pago o custo na página antes do clique. No B, todas enviaram criar diretamente, com zero chamadas locais nas duas revisões. Isso explica a ausência da economia de memória nessa condição. A normalização isoladamente favoreceu Tudo Caro no B, sem confirmação no tempo bruto. A conclusão se restringe a esses dois fluxos, que diferem também em quantidade de bolinhas e tempo de espera.

A bancada aguardou load1 abaixo de 10 antes de cada tomada. Amostrou load1 e scaling_cur_freq das CPUs 4 a 11 a cada 100 ms e nos extremos. Das 234 tentativas, 216 ficaram abaixo de 10 em todas as amostras, seis descartes em A e doze em B. A normalização multiplica os ms de cada tomada pela média de MHz dos oito núcleos lógicos durante o intervalo e divide por 2.400. É uma estimativa, pois há espera de GPU e trocas de núcleo. A memória soma usedSize e backingStorageSize da página via Runtime.getHeapUsage após coleta forçada fora do intervalo. Não inclui Worker, GPU nem todo o RSS. As projeções da A9 eram custos por cópia em outro ambiente.

[Tomadas A](dados/ganho-a.jsonl.gz) · [Tomadas B](dados/ganho-b.jsonl.gz)

## Imagem

A comparação usa a otimizada com o mesmo motor de cada lado. Os roteiros da R6c e R6c-2 foram adaptados em [adaptar.sh](adaptar.sh). A matriz cobre os dois rasters, DPR 1 e 2, Worker ligado e desligado e custo fixo de 2 e 9 ms. A F73 inclui 320 × 239, 585 × 464, 911 × 697, 1280 × 720 e 1920 × 1080, Maratona e Tudo Caro, com e sem queda. São 40 aberturas por combinação de raster, motor e custo. A câmera efetiva, as assinaturas, as poses e a agenda de cortes são conferidas antes dos hashes. Os seis cortes incluem também portal e bumper da v2.95.

| Prova | Quadros conferidos | Resultado |
| --- | ---: | --- |
| R5 | 5.920 | Iguais |
| Seis cortes | 4.464 | Iguais |
| Checkpoints | 1.856 | Iguais |
| Arrasto | 512 | Iguais |
| F73 SwiftShader | 13.200 + 160 aberturas | Iguais |
| F73 RTX | 13.200 + 160 aberturas | 13.193 quadros e 158 aberturas dentro do conjunto da base |

### Divergências da F73 na RTX

Na matriz original, 314 dos 320 casos passaram por inteiro. As nove ausências abaixo correspondem a duas aberturas (quadro 0) e sete quadros de corrida. Em cada caso, a base teve dois controles completos, mais 300 tomadas extras até pelo menos o último quadro procurado. As aberturas da Maratona na RTX tiveram no mínimo cinco controles iniciais. A busca de uma variante também pode terminar com 30 ou mais controles extras se a base a reproduzir. A matriz somou 1.890 tomadas extras da base.

| Worker | Custo | Pista | DPR | Janela | Quadros | SHA-256 RGBA da candidata, prefixos na ordem |
| --- | ---: | --- | ---: | --- | --- | --- |
| Não | 2 ms | Tudo Caro, queda | 2 | 1920 × 1080 | 0 | `4412a666f11` |
| Não | 9 ms | Tudo Caro | 2 | 1920 × 1080 | 1 | `dfd4c640702` |
| Não | 9 ms | Tudo Caro, queda | 2 | 1920 × 1080 | 2 | `64c88674d18` |
| Sim | 2 ms | Tudo Caro | 1 | 1920 × 1080 | 64, 65 | `771715366e1`, `784f91f4603` |
| Sim | 9 ms | Tudo Caro | 1 | 585 × 464 | 0 | `b979c5176b8` |
| Sim | 9 ms | Maratona | 2 | 585 × 464 | 1, 2, 3 | `5482f003c05`, `94ede260eca`, `6bef28db33f` |

Para cada linha, repeti mais 30 corridas completas por versão, com três contextos por lote, alternando a ordem dos lados. Nenhum dos nove hashes reapareceu de nenhum lado. A decisão usa o conjunto por quadro da base e preserva a primeira tomada, conforme o [critério de imagem da bancada](../AGENTS.md).

Em uma dessas repetições da candidata houve ainda outra variante, `d184712d6266` no quadro 79 de Tudo Caro com queda, sem Worker, 2 ms, DPR 2, 1920 × 1080. Como os 300 controles extras desse caso só exigiam a abertura, acrescentei 270 corridas completas da base aos 30 controles em lote. A base reproduziu esse hash em 12 dos 300 controles completos em lote e a candidata em 1 de 30. Esse quadro passa pelo critério de conjunto.

A ocorrência sem Worker e a variação da própria base tornam plausível a influência do histórico da composição acelerada. A causa dos nove desvios continua em aberto. Igualdade de câmera e física não garante igualdade de pixels. A ausência de recorrência na candidata tampouco elimina um desvio. Antes de reconsiderar a promoção, eu capturaria os pixels nos casos divergentes e repetiria o histórico de comandos dos três contextos, começando por Tudo Caro sem Worker.

## Conferência e reprodução

A [conferência](conferencia.txt) conta as provas e recompõe os ganhos. A [tabela de variantes](variantes.tsv) registra os hashes completos com frequência por caso e quadro. As colunas `frequencias_base` e `base_lote` separam os controles da matriz dos lotes adicionais. `fora` vale 1 se o hash original da candidata continuou ausente após considerar ambos. `fora_lote` dá as frequências exclusivas nas repetições da candidata. Os [registros](dados/) contêm os estados, resultados por tomada, ambientes e saídas das unidades.

Na branch de auditoria, dentro de `bancada/f98`, use Python 3 com as asserções habilitadas. A primeira verificação termina em zero quando os registros estão completos e internamente consistentes. A segunda termina em 1 se houver variante ausente. Os quatro serviços F73 da RTX também terminaram em 1 por divergência de imagem.

```bash
python3 -I conferir.py
python3 -I variantes.py
```

Para uma nova execução no surge, use uma cópia temporária do repositório com o histórico das branches de auditoria, da candidata e da otimizada. Os scripts usam os objetos Git da R6c e da R6c-2, Playwright do runtime local, Chromium 1255, Node 26, Xvfb, Vulkan NVIDIA e SwiftShader, CPUs 4–11, 16–23 e 28, systemd de usuário e a fila de carga do GUDE. A partir da raiz da cópia, com `/tmp/gude-f98` livre, mantenha os resultados novos separados dos arquivados.

```bash
mkdir -m 700 /tmp/gude-f98
mkdir bancada/repetir-f98
cp bancada/f98/*.{sh,py,mjs} bancada/repetir-f98/
cd bancada/repetir-f98
t=/tmp/gude-f98/serie
bash unidade.sh preparar bash preparar.sh "$t"
bash adaptar.sh "$t"
bash unidade.sh fisica python3 -I "$t/fisica-paralela.py" "$t"
bash unidade.sh sonda bash ensaio.sh "$t" a sonda
bash ganhos.sh "$t"
bash matriz.sh "$t" checkpoints arrasto cortes r5 f73
python3 -I conferir.py
```

Cada etapa pesada usa [unidade.sh](unidade.sh) e [carga.sh](carga.sh), com registro sob lock e retirada no encerramento. Para investigar as ausências da RTX após a matriz, use os JSONL novos ainda sem compactação. As repetições dependem dos desvios observados naquela execução. A ampliação do quadro 79 usa o histórico gravado por `extras.sh` para o caso de Tudo Caro com queda em 1920 × 1080, 2 ms, DPR 2 e sem Worker.

```bash
bash extras.sh "$t" f73-a-w1-2 f73-a-w1-9 f73-a-w0-2 f73-a-w0-9
if test -s "$t/dados/f73-a-w0-2-tudo-caro-queda-2-1920x1080.json"; then
  bash ampliar.sh "$t"
fi
python3 -I variantes.py
```
