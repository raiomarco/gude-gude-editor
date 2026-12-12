# R6c-2 · Primeiro quadro com porteira na Maratona
## Veredito da R6c-2 · publicação bloqueada

A candidata `5299be87ce43086fd786c780f135676cb8c8be94` sobre a base `b340a533a79563364de8735aaa85bf66395daf67` ficou com **uma abertura fora do conjunto da v2.95**. Na Maratona com queda em 1.920 × 1.080, DPR 2, RTX, motor principal e 2 ms, o hash `1709cc59…` ocorreu na candidata da F73 e ficou ausente em 4.535 controles da base. O caso de 911 × 697 que motivou a R6c-2 foi resolvido pelo conjunto da base. As tomadas adicionais validaram também o primeiro quadro 3D de Tudo Caro e o Recomeçar do Circuito Espacial.

| Prova | Aprovado após o cruzamento | Evidência inicial |
| --- | ---: | --- |
| Física por motor | 44/44 + 6/6 | `39396cf` |
| Recomeçar por motor | 1.380/1.380 em 23 pistas | `9145156`, `8b6bd4a` |
| F73 · oito perfis | 319/320 aberturas, 26.400/26.400 quadros seguintes | `ec44bad` |
| Seis cortes | 48/48 casos, 4.464/4.464 quadros | `3b5a1aa` |
| R5 | 240/240 casos, 5.920/5.920 quadros | `59f93af` |
| Checkpoints | 64/64 casos, 1.856/1.856 quadros | `3f664f2` |
| Arrasto | 32/32 casos, 512/512 quadros | `a08d95f` |
| Tempo em janela | 94/94 trios A/A completos | `16e2083` |

[Conjuntos finais](evidencias/conjuntos.tsv) · [Matriz antes das repetições](evidencias/matriz/conferencia.tsv) · [Tempos por perfil](evidencias/matriz/tempos/a-a.tsv) · [Bisseção](evidencias/desvios/frequencias.tsv)

Os relatos abaixo seguem a ordem da investigação. A conferência bruta da matriz aponta três falhas. O cruzamento posterior resolve duas, com 33/632 ocorrências na base em Tudo Caro (`39daf4f`) e 257/632 no checkpoint (`caed095`). As séries adicionais e os scripts de comparação ficam separados das fitas originais.

## Caso original

A R6c registrou a variante `6d60dedf…` em `5299be8` e `0f05a1db…` em 302 tomadas de `b340a53`. O caso é o primeiro quadro com porteira na Maratona, 911 × 697, DPR 1, motor principal, sem cortes e com o custo interno fixado em 2 ms. [Referência original](../r6c/README.md) · [Estado de referência dos 75 quadros](evidencias/historico.json)

A sonda em janela Xvfb confirmou o Chromium 159.0.8154.6 na RTX 4090 Laptop via ANGLE/Vulkan 1.4.357, com canvas 2D e rasterização acelerados. A leitura do canvas retornou RGBA `[255, 0, 0, 255]`. [Resultado da sonda](evidencias/gpu.json) · [Saída da unidade](evidencias/gpu.err)

## Roteiros

Execute na raiz do clone com os commits da R6c disponíveis. O preparador monta os mesmos roteiros da auditoria e cria as variantes da bisseção com um índice Git descartável. Cada tomada abre um contexto novo. O comparador exige a câmera efetiva, assinatura física, poses, placar e agenda do cenário histórico.

```bash
t=/tmp/gude-r6c2-local
r=bancada/r6c2/roteiros
bash "$r/preparar.sh" "$t" 5299be8
bash "$r/lancar.sh" "$t" repro
bash "$r/lancar.sh" "$t" bissecao
bash "$r/lancar.sh" "$t" contexto
for tratamento in rede40 rede80 carga preload; do
  bash "$r/lancar.sh" "$t" perturbacao "$tratamento"
done
python3 "$r/resumir.py" "$t/dados"
```

A reprodução usa os 75 quadros de cada tomada. As triagens da bisseção e de tempo preservam a abertura e o primeiro quadro 3D. Se aparece o SHA procurado, a própria tomada segue até o fim da fita.

## Reprodução isolada

| Primeiro quadro com porteira | Base `b340a53` | Candidata `5299be8` |
| --- | ---: | ---: |
| `0f05a1db…` | 30/30 | 30/30 |
| `6d60dedf…` | 0/30 | 0/30 |

As 60 aberturas e os 4.500 quadros da fita coincidiram, com a mesma câmera efetiva, poses, placar e assinatura física da R6c. O cenário isolado repetiu um único resultado. A divergência histórica de `5299be8` ainda exige explicação. [Frequências](evidencias/repro.tsv) · [Tomadas](evidencias/repro.jsonl.gz) · [Unidade systemd](evidencias/repro-unidade.log)

## Triagem inicial com contextos concorrentes

As duas primeiras reversões, `desenho.js` e `externo.js`, repetiram `0f05a1db…` em 10/10 tomadas cada. A candidata repetiu esse hash em 17/20 e produziu `9bbd1340…` em 3/20 com os mesmos estados. A base repetiu o hash de referência em 20/20. O SHA histórico `6d60dedf…` teve zero ocorrências.

A alternância por tomada colocava dois contextos da candidata juntos, enquanto cada base concorria com a variante. A terceira reversão foi interrompida após detectar essa assimetria. A triagem documenta a ocorrência nova. A comparação controlada alterna a ordem de lotes com dois contextos do mesmo código e usa o mesmo desenho experimental para cada variante. [Frequências](evidencias/triagem/frequencias.tsv) · [Saída da unidade](evidencias/triagem/unidade.log)

## Reprodução com dois contextos

Em lotes de dois contextos da mesma revisão e com a ordem dos lotes alternada, a base repetiu `0f05a1db…` em 30/30 tomadas. A candidata repetiu esse hash em 24/30, produziu o SHA histórico `6d60dedf…` em 2/30 e o SHA `9bbd1340…` em 4/30. As seis tomadas divergentes completaram a fita. O hash histórico divergiu só no primeiro quadro 3D. A outra variante também divergiu nos quadros 2 e 3. A câmera e os demais estados coincidiram com a referência histórica.

A comparação das capturas confirmou 11.858 pixels distintos entre a base e `6d60dedf…`, com diferença máxima de 14 por canal. Todos ficam à esquerda de x=504. Em `9bbd1340…`, os 3.393 pixels divergentes ficam à esquerda de x=504 e acima de y=499. Essas bordas correspondem às emendas dos ladrilhos no zoom usado. O passo zero, por si só, não localiza a diferença na porteira. [Frequências](evidencias/concorrencia/frequencias.tsv) · [Fita](evidencias/concorrencia/tomadas.jsonl.gz) · [Diferenças RGBA](evidencias/concorrencia/pixels.tsv) · [Base](evidencias/concorrencia/base.png) · [Quadro histórico reproduzido](evidencias/concorrencia/candidata-6d60dedf.png)

A unidade de concorrência retornou código 1 depois de concluir e gravar as 60 tomadas. O roteiro do shell foi atualizado durante a execução da unidade. A conferência posterior validou as 30 tomadas por revisão, os estados, as seis fitas completas e o SHA-256 RGBA das duas capturas. [Saída da unidade](evidencias/concorrencia/unidade.log)

## Bisseção por grupos

Cada variante deriva de `5299be8` e recebeu dez tomadas em lotes de dois contextos da mesma revisão. As aberturas e o primeiro quadro com porteira seguem a fita histórica. Cada divergência segue pelos 75 quadros. O controle com concorrência da seção anterior fornece as frequências de `b340a53` e `5299be8` sem reversões.

| Variante | `0f05a1db…` | `6d60dedf…` | `9bbd1340…` | Outros |
| --- | ---: | ---: | ---: | ---: |
| piso-path2d · `f675e0a` | 8 | 0 | 2 | 0 |
| plataforma · `f90ad53` | 8 | 1 | 1 | 0 |
| sonda-raster · `3f397ad` | 10 | 0 | 0 | 0 |
| cobertura-forcada · `f63faf5` | 0 | 0 | 0 | 10 |
| desenho · `5e2fc10` | 10 | 0 | 0 | 0 |
| externo · `bf1c957` | 10 | 0 | 0 | 0 |
| desenho-externo · `1f2f88b` | 10 | 0 | 0 | 0 |
| atlas · `a41b611` | 8 | 0 | 2 | 0 |
| miniaturas · `252b310` | 10 | 0 | 0 | 0 |
| texturas · `100e66a` | 7 | 1 | 2 | 0 |
| cenario · `721e7c0` | 8 | 0 | 2 | 0 |
| postes · `599b1c4` | 10 | 0 | 0 | 0 |
| ocioso · `384ab1b` | 7 | 1 | 2 | 0 |
| snapshot-checkpoints · `310cf36` | 9 | 0 | 1 | 0 |
| montagem-snapshot-ocioso · `3c2102e` | 8 | 0 | 2 | 0 |
| rapier · `5b11ba7` | 7 | 0 | 3 | 0 |
| fisica · `466d42e` | 8 | 1 | 1 | 0 |

A rotina que desenha a porteira está byte a byte igual nas duas revisões. O hash histórico sobreviveu às reversões da plataforma, das texturas, do preparo ocioso e da física. O atlas original e o piso sem Path2D ainda produziram `9bbd1340…`. As amostras com zero ocorrências servem para selecionar os próximos testes. A candidata sem reversões já havia passado 30/30 no isolamento. Forçar o ramo de cobertura na RTX gerou outros hashes e funciona como controle diagnóstico da sonda.

A primeira tentativa de combinar a física original com a montagem otimizada falhou no carregamento por uma exportação ausente. A variante repetida manteve a API de grade de paredes exigida pela montagem e devolveu a simulação e os getters do Rapier à base. A rodada corrigida validou os dez estados e voltou a produzir os dois hashes. [Reversões e SHAs](evidencias/bissecao/variantes.tsv) · [Frequências completas](evidencias/bissecao/frequencias.tsv) · [Erro da primeira variante de física](evidencias/bissecao/fisica-primeira.err)

## Região do desvio e conjunto da base

A sonda leu o RGBA de cada ladrilho **depois** do hash do primeiro quadro. Os contextos concorrentes podem sobrepor o diagnóstico de uma página ao desenho da outra. A tomada com hash novo percorreu os 75 quadros e comparou os mesmos estados da fita histórica.

| Primeiro quadro | Base `b340a53` | Candidata `5299be8` | Ladrilho que mudou |
| --- | ---: | ---: | --- |
| `0f05a1db…` | 28/30 | 22/30 | — |
| `6d60dedf…` | 1/30 | 1/30 | nível −8, posição (−1, 0), `44e6a82f…` → `e7b4a624…` |
| `9bbd1340…` | 1/30 | 7/30 | nível −6, posição (−1, 0), `ad05d3eb…` → `c4037d21…` |

Para cada hash da tela, os cinco ladrilhos da base e da candidata tiveram o mesmo RGBA. O PNG de `6d60dedf…` da base é idêntico byte a byte ao da candidata. Os 74 quadros seguintes das duas tomadas com esse SHA coincidiram com a referência. Na outra variante, a base também repetiu os dois hashes posteriores da candidata. A sonda de cobertura da candidata registrou `false` nas 30 tomadas.

O resultado localiza a divergência no conteúdo rasterizado de um ladrilho. A concorrência permitiu observar as mesmas variantes nas duas revisões. A regra da bancada admite esses hashes nos respectivos quadros deste perfil. As reversões e a prova de ladrilho não isolaram uma alteração do produto que exigisse correção. [Conjunto validado](evidencias/ladrilhos/conjunto-base.json) · [Tomadas](evidencias/ladrilhos/tomadas.jsonl.gz) · [PNG da base](evidencias/ladrilhos/base-6d60dedf.png)

## Perturbações de tempo

As quatro séries usam a base pura em RTX com o mesmo cenário. Os atrasos entram pelo servidor depois de ler cada subrecurso. O preload injeta no HTML apenas os 12 módulos da base. A carga adicional ocupa um núcleo em 25% de cada janela de 100 ms, com afinidade compartilhada com o Chromium. Cada lote tem até quatro contextos.

Com 40 ms por subrecurso, a base repetiu o hash de referência 297/300 vezes e produziu três variantes, uma delas `9bbd1340…`. O hash histórico `6d60dedf…` teve 0/300 nessa série. O atraso mediano observado foi de 40,20 ms em 5.400 respostas. [Frequências](evidencias/tempo/frequencias.tsv) · [Tomadas](evidencias/tempo/rede40.jsonl.gz) · [Unidade](evidencias/tempo/rede40-unidade.log)


Na primeira combinação da F73, as tomadas extras usaram a fita completa salvo na busca dos três primeiros quadros. Nas combinações seguintes, a busca RGBA mantém os comandos, as leituras e os estados até o último quadro em falta. Uma ocorrência procurada segue pela fita completa. A conferência inclui o prefixo dos cortes, as poses e a câmera em cada quadro. Quando a divergência se restringe à abertura, a busca verifica o RGBA, a câmera e as dimensões com a física ainda indisponível. Uma correspondência segue na mesma página pelos quadros restantes.

Com 80 ms por subrecurso, a base repetiu o hash de referência 299/300 vezes e produziu `9bbd1340…` uma vez. A mediana observada foi de 80,25 ms. O hash histórico `6d60dedf…` teve 0/300 nessa série. [Tomadas](evidencias/tempo/rede80.jsonl.gz) · [Unidade](evidencias/tempo/rede80-unidade.log)

Com carga leve, a base repetiu `6d60dedf…` na tomada 133, em 136 tomadas validadas. Os 74 quadros seguintes coincidiram com a referência. O PNG RGBA coincidiu byte a byte com o da candidata. A sonda de ladrilhos ficou desligada nessa série. [Tomadas](evidencias/tempo/carga.jsonl.gz) · [Unidade](evidencias/tempo/carga-unidade.log)

Com o preload injetado pelo servidor, a base repetiu `0f05a1db…` em 295/300 tomadas. As cinco restantes produziram `9bbd1340…` três vezes e `86eda7e1…` e `e044b225…` uma vez cada. A série teve 0/300 ocorrências de `6d60dedf…`. O conjunto reúne as 30 tomadas da sonda de ladrilhos e 1.036 tomadas sob as quatro perturbações. [Preload](evidencias/tempo/preload.jsonl.gz) · [Frequências](evidencias/tempo/frequencias.tsv) · [Conjunto da base](evidencias/tempo/conjunto-base.json)

## Execução da matriz

O roteiro usa a mesma candidata `5299be8`. O conjunto dos ladrilhos e das perturbações entra somente no caso Maratona 911 × 697 da RTX, DPR 1, sem Worker e a 2 ms. O verificador exige o SHA de `b340a53`, a mesma fita de estados e a mesma agenda antes de usar as frequências.

```bash
t=/tmp/gude-r6c2-matriz-local
r=bancada/r6c2/roteiros
bash "$r/preparar.sh" "$t" 5299be8
bash "$r/matriz.sh" "$t" fisica recomecar f73 cortes r5 checkpoints arrasto \
  fps tempo-checkpoints tempo-abertura tempo-arrasto
python3 "$r/conferir-matriz.py" "$t/dados/matriz"
```
### Física

Os motores principal e Worker repetiram os 44 casos e as 6 sondas da base `b340a53`. A sonda de recuo conferiu os marcos 12 e 29 do Worker, os cortes nos passos 17 e 31 e a física até o passo 52. [Assinaturas](evidencias/matriz/fisica.jsonl.gz) · [Recuo](evidencias/matriz/recuo-worker.jsonl.gz)

### Recomeçar

Cada motor repetiu 1.380 reinícios em 23 pistas. Cada pista passou pelos cenários de largada, checkpoint e ajuste. O roteiro comparou o estado inicial e os 300 passos de cada repetição. [Contagens](evidencias/matriz/recomecar.tsv) · [Registros](evidencias/matriz/recomecar.jsonl.gz)

### F73 · RTX, 2 ms e motor principal

A F73 aprovou 39 dos 40 cenários. Na Maratona com cortes, em 1.920 × 1.080 e DPR 2, a primeira abertura da candidata produziu `1709cc59…`. As cinco aberturas iniciais e as 300 tomadas extras da base produziram `f983f813…`. Os 3.300 quadros após as aberturas coincidiram com o conjunto da base, com câmera, poses e física conferidas. A divergência na abertura reprova este perfil, e a matriz prossegue para completar a cobertura pedida. [Resultado](evidencias/matriz/f73/a-w0-2-resultado.json) · [Frequências](evidencias/matriz/f73/a-w0-2-variantes.tsv) · [Registros](evidencias/matriz/f73/f73-a-w0-2.jsonl.gz)

### F73 · Quatro perfis RTX

A RTX aprovou 158 dos 160 cenários, 159 das 160 aberturas e 13.199 dos 13.200 quadros seguintes. Além da abertura da Maratona no motor principal a 2 ms, o primeiro quadro 3D de Tudo Caro com cortes em 320 × 239, DPR 1, Worker e 9 ms produziu `807b5f50…`. Esse hash teve 0/302 ocorrências na base, que produziu `10872fa6…` 300 vezes, `1652b3e6…` uma vez e `91bce4a9…` uma vez. Os quadros posteriores coincidiram. [Tabela RTX](evidencias/matriz/f73/rtx.tsv) · [Variantes com Worker a 9 ms](evidencias/matriz/f73/a-w1-9-variantes.tsv) · [Registros](evidencias/matriz/f73/f73-a-w1-9.jsonl.gz)

### F73 · Oito perfis

Os quatro perfis SwiftShader aprovaram 160/160 cenários, 160/160 aberturas e 13.200/13.200 quadros. A F73 fechou com 318/320 cenários, 319/320 aberturas e 26.399/26.400 quadros após a abertura. Os dois hashes reprovados ficaram na RTX. [Cobertura por perfil](evidencias/matriz/f73/cobertura.tsv) · [Frequências por quadro](evidencias/matriz/f73/variantes.tsv)

### Seis cortes

A base e a candidata coincidiram nos 48 cenários e nos 4.464 quadros, com os dois motores, os dois rasters e os custos de 2 e 9 ms. São seis cenários por perfil, com o tremor e a queda. [Cobertura](evidencias/matriz/cortes/cobertura.tsv) · [Variantes](evidencias/matriz/cortes/variantes.tsv)

### Investigação das duas divergências da F73

O preparador extrai dos registros da F73 os casos, a fita da base, a agenda, os estados e os dois hashes em falta. As duas provas começam com uma abertura local da base que fixa câmera e dimensões. A linha de referência local fica separada da contagem das tomadas. A abertura do Simples chega antes da física. No primeiro quadro 3D, a prova compara também a assinatura da física, as poses e a câmera efetiva. Quando encontra o alvo, segue até o fim da fita na mesma página e confere os cortes e os estados dos quadros posteriores.

A sonda de chamadas registra a execução das rotinas em uma tomada separada. As reversões trocam somente o código servido à candidata. O grupo snapshot atua nos dois motores. A base da v2.95 roda no motor principal em todos os controles, como na F73. Nos perfis com Worker, a candidata precisa criar o Worker.

~~~bash
r=bancada/r6c2/roteiros
t=/tmp/gude-r6c2-desvios-local
bash "$r/preparar.sh" "$t" 5299be8
cp "$r"/{desvios.mjs,desvios.sh,fila-desvios.sh} "$t/"
python3 "$r/preparar-desvios.py" "$t"
bash "$t/fila-desvios.sh" "$t" chamadas controles reversoes carga
python3 "$r/resumir-desvios.py" "$t"
~~~

### R5

Os 16 perfis fecharam com 240/240 casos e 5.920/5.920 quadros. Em cada perfil, os 370 hashes da candidata coincidiram com os dois controles da base. [Cobertura](evidencias/matriz/r5/cobertura.tsv) · [Variantes](evidencias/matriz/r5/variantes.tsv)

### Circuito Espacial · checkpoint em 3D

Na RTX, a 2 ms, em 1.280 × 720 com DPR 2 e Worker, a candidata deu `4293f1c0…` no quadro 31, o Recomeçar do checkpoint zero. A base deu `8c93400a…` 302 vezes. Coincidiram as poses das 30 bolinhas, o passo zero, o checkpoint e a câmera. Os outros 42 quadros passaram. [Registro do desvio](evidencias/cp31/reprovacao.json)

A F91c encontrou os mesmos hashes na otimizada da v2.9, com diferença de um nível de RGB em 12 pixels da placa da bandeira. O controle histórico tinha Worker dos dois lados. Aqui a base é a v2.95 original, síncrona. Os hashes do controle antigo não entram no conjunto. A reversão sem limpeza tira o clearRect do passo zero no Worker e mantém a limpeza em corrida depois da espera do Worker. A fita de checkpoint confere os 43 quadros de cada tomada.

### Checkpoints e arrasto

| Prova | RTX | SwiftShader | Quadros RGBA aprovados |
| --- | ---: | ---: | ---: |
| Checkpoints e Recomeçar | 31/32 | 32/32 | 1.855/1.856 |
| Arrasto do editor | 16/16 | 16/16 | 512/512 |

O quadro 31 do Circuito Espacial é a única divergência de checkpoint. Os perfis de arrasto cobrem os dois DPRs, os custos de 2 e 9 ms e os dois valores do parâmetro do Worker. O gesto acontece no editor, antes de iniciar uma simulação. [Checkpoints](evidencias/matriz/checkpoints/cobertura.tsv) · [Frequências](evidencias/matriz/checkpoints/variantes.tsv) · [Arrasto](evidencias/matriz/arrasto/cobertura.tsv)

### Ganhos em janela · FPS da Maratona

A fita coloca 1.000 bolinhas na Maratona sem cortes, em 1.280 × 720, DPR 1. A RTX usa a CPU sem redução e o perfil B usa SwiftShader com a CPU da página em 4×. Cada trio tem duas bases síncronas em torno de uma candidata. A ordem dos controles alterna. A coluna de ganho é a mediana da diferença por trio contra a média das bases. A/A é a mediana da diferença absoluta entre os dois controles. As medianas individuais podem vir de trios diferentes.

| Perfil | Worker na candidata | FPS base | FPS candidata | Ganho pareado | A/A | Trios acima de A/A |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| A | não | 56,47 | 59,06 | 0,54 | 3,01 | 0/5 |
| A | sim | 57,75 | 58,71 | 0,70 | 4,05 | 1/5 |
| B | não | 7,76 | 11,25 | 3,49 | 0,61 | 4/5 |
| B | sim | 7,04 | 16,24 | 7,74 | 0,79 | 5/5 |

O ganho superou o ruído em software, nos dois motores. Na RTX as duas diferenças ficaram dentro do A/A.

### Ganhos em janela · bandeira e Recomeçar

Maratona, 30 bolinhas, 3D, DPR 1. Os dois perfis reduzem a velocidade da CPU da página em 4× e a candidata usa Worker. A medida vai do gesto ao primeiro quadro pronto. Cada tomada alterna bandeiras e mede três ciclos após o aquecimento. As quatro diferenças superaram a variação A/A nos cinco trios.

| Perfil | Ação | Base (ms) | Candidata (ms) | Ganho pareado (ms) | A/A (ms) |
| --- | --- | ---: | ---: | ---: | ---: |
| A | Bandeira | 13.649,70 | 42,60 | 13.587,30 | 3.171,20 |
| A | Recomeçar | 13.120,50 | 43,50 | 13.079,90 | 2.357,00 |
| B | Bandeira | 12.266,35 | 112,40 | 12.153,95 | 2.289,90 |
| B | Recomeçar | 12.640,30 | 112,60 | 12.465,90 | 1.121,10 |

### Ganhos em janela · Testar e arrasto

A abertura mede do clique em Testar ao primeiro quadro após largar, com 1.000 bolinhas e dois segundos prévios de editor aberto. Os dois perfis usam a CPU da página em 4×. A candidata usa o Worker no Testar. As três pistas superaram o A/A em cinco dos cinco trios, exceto o Circuito Espacial em software, com quatro dos cinco.

| Pista | A base → candidata (ms) | B base → candidata (ms) |
| --- | ---: | ---: |
| Maratona | 14.426,40 → 272,40 | 14.889,25 → 779,30 |
| Tudo Caro | 13.592,80 → 256,80 | 15.642,65 → 1.020,70 |
| Circuito Espacial | 354,15 → 96,20 | 519,70 → 307,40 |

O quadro de arrasto com 16 canhões caiu de 193,00 para 81,40 ms em A e de 106,42 para 43,95 ms em B (7/7 acima do A/A nos dois). Com 198, caiu de 10.014,35 para 744,50 ms em A e de 8.324,95 para 521,50 ms em B (3/3). Com os canhões cruzados, só 3/7 trios superaram o ruído em cada perfil, sem ganho consistente.

O arquivador rejeitou os campos vazios no fim da tabela de tempos. A conferência dos dez registros substituiu esses campos pela contagem dos 94 trios, sem repetir medições. [Medições pareadas](evidencias/matriz/tempos/a-a.tsv) · [Cobertura dos trios](evidencias/matriz/tempos/cobertura.tsv) · [Conferência da matriz](evidencias/matriz/conferencia.tsv) · [Log do coordenador](evidencias/matriz/matriz.log)

### Ordem das chamadas da candidata

Na abertura da Maratona, a sonda viu `chaveDaMontagem`, `desenharSimples`, `caminhosDaPista` e a leitura RGBA. Não houve chamada de preparo ocioso, miniatura, base fixa, snapshot, texturas, atlas ou sonda de raster até esse ponto. A condição `sim === SIM_VAZIO` já pula a base fixa e o filtro de paredes. Em Tudo Caro, a abertura seguiu a mesma ordem. Depois da leitura vieram a simulação, o preparo da pista e o snapshot no Worker. A janela criou o desenho, preparou texturas, consultou o raster, chamou o desenho 3D, o atlas e o raster novamente.

O registro bruto da sonda perdeu a primeira letra de cada nome de chamada porque o prefixo tinha cinco caracteres e o coletor descartava seis. O roteiro agora usa o comprimento do prefixo. A coleta de RGBA não usa esses nomes. [Maratona](evidencias/desvios/diag-abertura-chamadas.jsonl.gz) · [Tudo Caro](evidencias/desvios/diag-porteira-chamadas.jsonl.gz)

### Tudo Caro · primeiro quadro com Worker a 9 ms

Com dois contextos da mesma revisão e ordem de lotes alternada, a tomada 21 de `b340a53` produziu `807b5f50…`. A frequência foi 1/30 na base e 6/30 na candidata. As sete ocorrências repetiram os 90 quadros da candidata histórica, incluindo os 89 seguintes iguais à referência, a mesma câmera, os estados e os cortes. Os dois PNGs têm SHA-256 `d88ab495…` e o conteúdo RGBA confirma o hash procurado. O grupo de 332 controles, somando as 302 tomadas históricas, contém 328 ocorrências de `10872fa6…`, duas de `91bce4a9…`, uma de `1652b3e6…` e uma de `807b5f50…`. Pela regra do conjunto, esse quadro passa e a F73 sobe a 319/320 cenários, com 26.400/26.400 quadros após a abertura.

[Conjunto inicial](evidencias/desvios/porteira-base.json) · [Controles](evidencias/desvios/diag-porteira-controles.jsonl.gz) · [PNG base](evidencias/desvios/base-807b5f50.png) · [PNG candidata](evidencias/desvios/candidata-807b5f50.png)

### Maratona · bisseção da abertura a 2 ms

A base e a candidata repetiram `f983f813…` em 30/30 tomadas cada, em lotes de dois contextos. As nove reversões isoladas repetiram esse hash em 12/12 cada, num total de 108/108. Os grupos foram preparo ocioso, snapshot, miniaturas, atlas, texturas, sonda de raster, caminhos do editor, desenho inteiro e módulo externo inteiro. Nenhum desses controles distingue a candidata histórica da base. A reprodução em paralelo foi planejada porque, na ordem da F73, a abertura reprovada ocorreu enquanto estavam em andamento as repetições da Maratona sem queda nas mesmas dimensões. [Contagens por grupo](evidencias/desvios/frequencias.tsv) · [Frequências por quadro](evidencias/desvios/quadros.tsv) · [Reversões](evidencias/desvios/grupos.tsv)

### Bisseção dos dois quadros F73 · RTX

As colunas trazem a contagem de cada hash sobre 12 tomadas da respectiva reversão. Na Maratona, o outro hash procurado, `1709cc59…`, não apareceu em nenhuma dessas tomadas. Em Tudo Caro, todas as ocorrências de `807b5f50…` seguiram pelos 90 quadros com os estados conferidos.

| Grupo revertido | Maratona `f983f813…` | Tudo Caro `10872fa6…` | Tudo Caro `807b5f50…` | Outros em Tudo Caro |
| --- | ---: | ---: | ---: | --- |
| Preparo ocioso | 12 | 11 | 1 | — |
| Snapshot | 12 | 12 | 0 | — |
| Miniaturas | 12 | 9 | 3 | — |
| Atlas | 12 | 10 | 2 | — |
| Texturas | 12 | 11 | 1 | — |
| Sonda de raster | 12 | 11 | 0 | 1 × `10fe9f8a…` |
| Caminhos do editor | 12 | 11 | 1 | — |
| Desenho completo | 12 | 10 | 1 | 1 × `91bce4a9…` |
| Módulo externo completo | 12 | — | — | — |
| Sem limpeza no passo zero do Worker | — | 12 | 0 | — |

O módulo externo original não tem Worker. A última reversão testa a limpeza específica desse motor. O hash procurado em Tudo Caro sobreviveu inclusive à reversão de todo o desenho e apareceu na base intacta. As reversões são diagnósticos, sem promoção.

### Maratona · carga leve

Em quatro contextos e com a carga periódica de um quarto de núcleo, a base produziu `f983f813…` em 297/300 aberturas e `ff4d4710…` em 3/300. O alvo `1709cc59…` continuou ausente. São 635 controles contando os 305 históricos e as 30 aberturas em pares. [Série](evidencias/desvios/diag-abertura-base-carga.jsonl.gz)

### Tudo Caro · carga leve

A base reproduziu o alvo `807b5f50…` em mais 32 das 300 tomadas. As 32 fitas coincidiram com os 90 quadros da candidata histórica. O conjunto final de 632 controles tem 583 ocorrências de `10872fa6…`, 33 de `807b5f50…`, nove de `1652b3e6…`, cinco de `91bce4a9…` e duas de `b0b350ff…`. O hash `10fe9f8a…` da reversão da sonda ficou fora do conjunto, o que descarta essa variante experimental. [Conjunto final](evidencias/desvios/porteira-final.json) · [Registros](evidencias/desvios/diag-porteira-base-carga.jsonl.gz)

### Recomeçar no Circuito Espacial · repetição e limpeza no passo zero

A base repetiu `8c93400a…` em 30/30 no caso isolado. A candidata intacta e a reversão sem limpeza no passo zero repetiram `4293f1c0…` em 30/30 cada. Em todas as 90 fitas, os outros 42 quadros foram idênticos à referência. As tomadas alternaram a ordem dos pares, com uma página por vez. A limpeza no passo zero, isoladamente, não explica o resultado. [Contagens](evidencias/cp31/frequencias.tsv) · [Frequências](evidencias/cp31/variantes.tsv)

### Checkpoint aprovado pelo conjunto da v2.95

Com três contextos da base e carga leve, `b340a53` reproduziu `4293f1c0…` no quadro 31 em 257/300 tomadas. Em 63/300, **a fita inteira da base foi idêntica à da candidata**, com as 43 câmeras, poses, fases, checkpoints e passos conferidos. Em 194 tomadas, o quadro 16 também variou para `5da7aa93…`. Outras seis tiveram diferença apenas no quadro 16. As 37 restantes repetiram a referência inicial. No quadro 31, o conjunto de 632 controles tem 375 ocorrências de `8c93400a…` e 257 de `4293f1c0…`. A candidata passa em 64/64 cenários e 1.856/1.856 quadros de checkpoint. [Tomadas da base sob carga](evidencias/cp31/cp31-carga.jsonl.gz) · [Contagens por quadro](evidencias/cp31/variantes.tsv)

### Maratona · outra aba desenhando a mesma pista

A concorrência com a fita sem queda da Maratona reproduz a combinação de cenários vizinhos que aparece no log original. Enquanto uma página da base executou 18 fitas de 75 quadros, a outra alternou 300 aberturas da base e 300 da candidata. Cada revisão deu `f983f813…` em 300/300. Essa aproximação do contexto não controla a ordem interna dos comandos da GPU. O alvo continua ausente tanto nos 935 controles quanto nos 330 retestes da candidata intacta.

[Registros](evidencias/desvios/diag-abertura-contexto.jsonl.gz) · [Conferência das três divergências](evidencias/conjuntos.tsv)

Em mais quatro controles de limpeza, cada variante repetiu `4293f1c0…` em 10/10 e manteve os outros 42 quadros da referência. Foram desligadas, em separado, a limpeza toda do Worker, a limpeza depois da espera em corrida, a limpeza nos checkpoints e a limpeza após a espera nos checkpoints. A comparação com o conjunto confirmado da base aprova esse quadro nas quatro variantes. [Expressões e SHAs](evidencias/cp31/grupos31.tsv)

### Maratona · rede e ordem das chamadas de Canvas

O preload no servidor deu 298/300 de `f983f813…` e 2/300 de `ff4d4710…`. Os atrasos por subrecurso de 40 e 80 ms deram 300/300 de `f983f813…` em cada série. As medianas de atraso observadas foram 40,20 e 80,24 ms. Até esta etapa, o alvo teve 0/1.835 controles de `b340a53`.

A sonda da API Canvas registrou 50.077 eventos na base e 50.081 na candidata até o desenho da abertura, com o mesmo RGBA de referência. As únicas diferenças observadas nesses eventos foram uma segunda consulta a getContext, três consultas isContextLost e a ordem de sete comandos do fundo em relação aos 47.571 eventos de criação e construção do Path2D. A base pinta o fundo antes dos caminhos. A candidata monta os caminhos primeiro. Ao descontar as consultas e recolocar os sete comandos, todos os argumentos e eventos registrados coincidem. A sonda em si muda o tempo de execução e fica fora das frequências.

[Traço da base](evidencias/desvios/canvas-v27.json.gz) · [Traço da candidata](evidencias/desvios/canvas-candidata.json.gz) · [Ambiente e hashes](evidencias/desvios/canvas.jsonl) · [Comparador](roteiros/conferir-canvas.py)

### Abertura · reversão da ordem dos caminhos

Sob carga leve com quatro contextos, a candidata intacta produziu `f983f813…` em 293/300 tomadas e `ff4d4710…` em 7/300. Ambas as variantes já estavam no conjunto da base. Na reversão `b68853f`, que põe os caminhos depois do fundo, o hash histórico `1709cc59…` reapareceu na tomada 235. A fita inteira coincidiu com a ocorrência da candidata na matriz. As outras 299 tomadas deram 298 ocorrências de `f983f813…` e uma de `ff4d4710…`. Essa troca isolada não elimina o desvio. A sonda usa a mesma construção da geometria em todas as versões, sem alterar zoom ou dimensões. [PNG da reversão](evidencias/desvios/ordem-1709cc59.png) · [Registros](evidencias/desvios/diag-abertura-ordem.jsonl.gz)

### Abertura · consultas do contexto

| Grupo em quatro contextos sob carga leve | `f983f813…` | `ff4d4710…` | `1709cc59…` |
| --- | ---: | ---: | ---: |
| Base `b340a53` | 297 | 3 | 0 |
| Candidata `5299be8` | 293 | 7 | 0 |
| Ordem do fundo restaurada `b68853f` | 298 | 1 | 1 |
| Sem as quatro consultas extras `f4377b2` | 296 | 3 | 1 |
| As duas reversões juntas `9a5502e` | 296 | 4 | 0 |

As reversões isoladas produziram o mesmo PNG de `1709cc59…`. A combinação teve zero ocorrências, assim como a candidata intacta nessa série. Isso não identifica uma correção. As variantes que desativam a detecção de contexto perdido são apenas sondas. [Reversões](evidencias/desvios/ordem.tsv) · [Frequências](evidencias/desvios/frequencias.tsv)

### Abertura · afinidade do navegador e comparação de pixels

Cada série abaixo acrescenta 300 tomadas de `b340a53`. O Chromium usa as CPUs 4 a 11 salvo indicação na tabela. A carga leve, quando presente, ocupa parte do tempo na CPU 6.

| Condição | `f983f813…` | `ff4d4710…` | `1709cc59…` |
| --- | ---: | ---: | ---: |
| Quatro contextos sem carga extra | 300 | 0 | 0 |
| Três contextos com carga | 299 | 1 | 0 |
| Quatro contextos, carga, CPUs 4 a 9 | 300 | 0 | 0 |
| Quatro contextos, carga, CPUs 4 a 7 | 300 | 0 | 0 |
| Quatro contextos, carga, CPUs 16 a 23 | 295 | 5 | 0 |
| Quatro contextos, carga e preload | 298 | 2 | 0 |

A captura da referência foi feita em uma tomada à parte, fora da contagem dos 3.635 controles. O SHA-256 do RGBA confere nos dois PNGs. Em 3.840 × 2.160 pixels físicos, há 2.252 pixels diferentes, de (1.199, 148) até (2.643, 2.153), com variação de um nível por canal RGB e alfa idêntico. A diferença é compatível com arredondamento no raster acelerado. A medida não identifica a origem interna no Chromium nem dispensa a prova na base.

[Referência](evidencias/desvios/base-f983f813.png) · [Alvo](evidencias/desvios/ordem-1709cc59.png) · [Comparação](evidencias/desvios/pixels-abertura.json)

### Fechamento da abertura e decisão

Em cinco contextos, a base deu 298/300 aberturas com `f983f813…` e duas com `ff4d4710…`. Em seis, foram 299 e uma, respectivamente. Com seis contextos e carga leve, repetiu o hash principal em 300/300. A contagem considera as tomadas com RGBA validado. As tentativas em que o módulo demorou para inicializar foram registradas como repetição e reabertas antes da prova.

| Maratona com queda, abertura | `f983f813…` | `ff4d4710…` | `1709cc59…` |
| --- | ---: | ---: | ---: |
| Base, F73 original | 305 | 0 | 0 |
| Base, controles adicionais | 4.214 | 16 | 0 |
| Candidata, F73 original | 0 | 0 | 1 |
| Candidata intacta, retestes sem sonda | 623 | 7 | 0 |

Não foi isolada uma causa no código. A construção do fundo antes dos caminhos e a retirada das consultas extras ao contexto reproduziram o alvo em sondas independentes. A ausência do alvo nos 630 retestes da candidata intacta impede atribuir a uma reversão o retorno à referência. A ausência do alvo na base impede atribuir o caso exclusivamente ao ambiente. O critério de igualdade reprova a abertura histórica. Ficaram intactas `otimizado-2.95` e a origem do Pages. A ref `pages-2.95` não foi criada.

### Como conferir o resultado arquivado

Execute na raiz de `aud/r6c2`. O último comando retorna código 1 enquanto houver quadro exclusivo da candidata. A tabela resultante preserva as frequências por hash na base. As verificações de câmera, estado e cortes acontecem durante as tomadas.

~~~bash
r=bancada/r6c2/roteiros
python3 "$r/conferir-canvas.py"
python3 "$r/pixels-abertura.py"
python3 "$r/conferir-conjuntos.py"
~~~
