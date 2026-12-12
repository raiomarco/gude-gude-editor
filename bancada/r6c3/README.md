# R6c-3 · Abertura da Maratona na RTX

Caso da [R6c-2](../r6c2/README.md) em `0807e466e98b7b6a2d3e31504d0e0b7629562afb`. A [tabela histórica](../r6c2/evidencias/conjuntos.tsv) registra 4.519 aberturas `f983f813…`, 16 `ff4d4710…` e zero `1709cc59…` na base. O alvo apareceu na primeira tomada da candidata e em nenhuma das 630 repetições intactas.

A [sonda em janela](evidencias/gpu.json) confirmou Chromium 159.0.8154.6, NVIDIA RTX 4090 Laptop via ANGLE/Vulkan 1.4.357, Canvas 2D e raster acelerados. A leitura de um pixel vermelho devolveu RGBA [255, 0, 0, 255]. [Unidade](evidencias/gpu.log)

## Como reproduzir

Na raiz do clone, com as dependências locais da R6c e os commits da auditoria disponíveis, rode em um diretório novo.

```bash
r=bancada/r6c3/roteiros
t=/tmp/gude-r6c3-local
bash "$r/preparar.sh" "$t"
systemd-run --user --unit=gude-r6c3-gpu --collect --working-directory="$PWD" --wait --pipe \
  bash "$t/carga.sh" gpu bash "$t/sonda-gpu.sh" "$t"
bash "$r/fila.sh" "$t" candidata
```

Cada grupo tem uma unidade, Xvfb próprio, Chromium em janela num escopo limitado a 4 GiB e reserva exclusiva do GUDE. O script gerado reutiliza o controle da R6c-2 e verifica a carga sob lock antes de iniciar. A F73 usa 1.920 × 1.080 CSS, DPR 2, motor principal, custo interno fixo de 2 ms e a pista `cima4-queda-2`. Para repetir o ambiente em que duas reversões produziram o alvo, os lotes usam quatro contextos novos da mesma revisão, CPUs 4 a 11 e carga de 25 ms a cada 100 ms na CPU 6. A abertura de referência local fica fora das frequências.

## Candidata intacta

Nas [300 tomadas adicionais](evidencias/candidata.jsonl.gz) da candidata `5299be87ce43086fd786c780f135676cb8c8be94`, 296 aberturas deram `f983f813…` e quatro deram `ff4d4710…`. Zero deram `1709cc59…`. Foram três reaberturas antes da inicialização do Testar, sem RGBA coletado nessas tentativas. A soma com os retestes anteriores dá 919, 11 e zero em 930 retestes. A ocorrência na F73 original continua fora desses totais. [Frequências](evidencias/frequencias.tsv) · [Unidade](evidencias/candidata.log)

O roteiro lê as revisões pelo Git e roda a F73 da R6c-2 sem reversões. A abertura é o RGBA do canvas no fim da primeira chamada a `f69Quadro(16.75)`, antes da física. A busca confere câmera, dimensões e SHA-256. Uma ocorrência do alvo segue na mesma página pelos 90 quadros, com câmera efetiva, poses, assinatura física e agenda de cortes comparadas à referência.

## Tempo até a abertura

As 40 amostras de cada revisão vieram de dez pares de lotes de quatro contextos, com a ordem alternada. O relógio nativo do Chromium (`Performance.prototype.now`) mede desde o início da navegação. A F73 mantém o relógio do produto fixo. O início da pintura precede `desenharSimples(SIM_VAZIO,…)` e o fim sucede `desenharBandeirasDoTeste`. O intervalo termina antes da cópia e do hash. Ele mede o envio dos comandos Canvas na thread principal. A apresentação física do quadro pela GPU fica fora da medida.

| Intervalo em ms | Base p50 | Base p95 | Candidata p50 | Candidata p95 |
| --- | ---: | ---: | ---: | ---: |
| Navegação até início da pintura | 534,05 | 596,90 | 501,65 | 596,10 |
| Navegação até fim da pintura | 561,65 | 622,30 | 526,35 | 620,20 |
| Fim de load até fim da pintura | 311,40 | 343,10 | 248,30 | 281,10 |
| Testar até início da pintura | 241,25 | 267,90 | 184,55 | 213,20 |
| Pintura | 28,10 | 32,50 | 23,70 | 30,50 |
| Bloco longo até o fim da pintura | 269,60 | 300,30 | 208,20 | 239,50 |

A API Long Tasks registrou um bloco longo da thread principal em cada tomada, abrangendo a montagem e o desenho. Cada tripla em `longas` registra início, duração integral e duração até o fim da pintura. O recorte exclui o trabalho posterior de leitura de pixels. É tempo decorrido com a thread ocupada, sujeito a preempção. O p95 usa a 38ª observação ordenada de 40. Nas duas revisões, 39 amostras deram `f983f813…` e uma deu `ff4d4710…`. As tomadas instrumentadas ficam separadas das séries de frequência.

A candidata terminou **35,30 ms antes** da base na diferença das medianas desde a navegação. Não se confirmou a hipótese de mais trabalho até a abertura. Houve zero chamadas ao atlas até a pintura nas 80 amostras. Uma [sonda separada](evidencias/atlas.jsonl.gz) avançou até o primeiro quadro 3D, conferiu o estado e mediu um atlas de 48 × 120 pixels, com células de 3 × 3.

[Tempos brutos](evidencias/tempos.jsonl.gz) · [Percentis](evidencias/tempos.tsv) · [Parâmetros](evidencias/parametros.json) · [Unidade de tempo](evidencias/tempos.log) · [Unidade do atlas](evidencias/atlas.log)

## Perturbações

A diferença em módulo define as esperas da base. Acrescentar tempo à revisão já mais lenta testa sensibilidade à carga e ao atraso. Não iguala o tempo das duas revisões. O servidor injeta uma função na resposta de `externo.js` da base. O roteiro a chama antes de `aoTestar`, preservando o primeiro quadro sem simulação mesmo no caso assíncrono. A espera ocupada usa o relógio nativo. O canvas separado recebe um preenchimento e uma leitura de um pixel para materializar o buffer, depois tem as duas dimensões zeradas. O temporizador usa `setTimeout` de 35,30 ms. Cada tomada registra a duração efetiva em `trabalho.decorrido`. O campo `ms` guarda o parâmetro de espera e é ignorado no tratamento de canvas. O grupo da candidata intacta precede toda essa instrumentação.

Para continuar a reprodução com o mesmo diretório da seção inicial, execute em ordem.

```bash
python3 -I "$r/perfil.py" "$t"
bash "$r/fila.sh" "$t" atlas tempos
python3 -I "$r/arquivar.py" "$t"
python3 -I "$r/injetar.py" "$t"
systemd-run --user --unit=gude-r6c3-fila --collect --working-directory="$PWD" --wait --pipe \
  bash "$r/fila.sh" "$t" inteira meia dobro canvas timeout
python3 -I "$r/arquivar.py" "$t"
```

A reprodução recalcula os atrasos pelas medianas locais. Para conferir apenas o acervo versionado e regenerar as tabelas use `python3 -I bancada/r6c3/roteiros/arquivar.py` sem argumentos.

## Veredito · passa pelo conjunto da base

Na [tomada 55](evidencias/inteira.jsonl.gz) a base `b340a533a79563364de8735aaa85bf66395daf67` recebeu uma espera ocupada de 35,30 ms na thread principal. Foram 35,40 ms medidos. A abertura deu `1709cc591bc798618b006f49b2d605bdbe725fd122756c96534ba6cd0f15f288`. Os 90 hashes seguintes coincidiram na ordem com a candidata histórica. O roteiro validou 90 estados, incluindo câmera efetiva, poses e física, e os quatro cortes. O [PNG da base](evidencias/base-1709cc59.png) tem o SHA-256 RGBA esperado e é idêntico byte a byte à [captura da reversão da ordem](../r6c2/evidencias/desvios/ordem-1709cc59.png).

| Grupo | Tomadas | `f983f813…` | `ff4d4710…` | `1709cc59…` |
| --- | ---: | ---: | ---: | ---: |
| Base, R6c-2 | 4.535 | 4.519 | 16 | 0 |
| Base, espera ocupada 1× | 300 | 297 | 2 | 1 |
| **Base acumulada** | **4.835** | **4.816** | **18** | **1** |
| Candidata intacta, R6c-3 | 300 | 296 | 4 | 0 |

O critério de parada foi aplicado entre grupos. A série 1× já iniciada completou as 300 tomadas. As esperas de 17,65 e 70,60 ms, o canvas e o temporizador foram dispensados ao encontrar o alvo. Seus roteiros ficaram disponíveis para reprodução. O coordenador saiu com código 2 após a inclusão da parada no script durante a execução. A [unidade de medição](evidencias/inteira.log) concluiu com sucesso antes da saída do coordenador. A validação offline conferiu todas as tomadas e a fila corrigida encerrou sem iniciar nova carga ao reler o resultado.

Com essa inclusão, a F73 da R6c-2 passa nas 320 aberturas e nos 26.400 quadros seguintes. A ocorrência demonstra que a base produz a variante sob essa carga. A frequência observada e a diferença de tempo com sinal oposto ao previsto não permitem atribuir a causa exclusivamente à espera.

[Todos os conjuntos](evidencias/conjuntos.tsv) · [Frequências completas](evidencias/frequencias.tsv). Para revalidar a série registrada, rode `python3 -I bancada/r6c3/roteiros/conferir.py` com Pillow instalado.

## Demo v2.95 verificada em janela

A nova ref [pages-2.95](https://github.com/raiomarco/gude-gude-editor/tree/1086e21a885a7173e617aee5289fc479e23aef57) deriva de `pages-2.9` em `100c702`. A origem do Pages permaneceu inalterada. Reaplicar os ganchos da demo sobre as revisões limpas reproduz byte a byte os diretórios original e otimizado. As perturbações da R6c-3 ficam fora da demo.

O primeiro teste local da opção Worker detectou que o gancho de assinatura estava fora de `aplicarRetrato` e o motor recuava para a thread principal. O gancho foi reposicionado antes do commit. O [teste final](evidencias/demo.log) repetiu a prova completa, exigindo o motor escolhido em cada modo e assinaturas iguais na largada e no trecho comum.

| Maratona com 1.000 bolinhas | Simples | 3D | Ao vivo em Circuito Espacial com 200 |
| --- | --- | --- | --- |
| Sem Worker | passo 420, `9ac326d3` | passo 360, `de5c1589` | passo 60 igual |
| Worker no otimizado | passo 420, `9ac326d3` | passo 420, `9ac326d3` | passo 60 igual |

Também foram conferidos o cancelamento, a remoção dos iframes, a largada simultânea e a ausência de requisições externas. O servidor local usou um subdiretório. Para repetir após o preparo da seção inicial, com o commit da demo disponível no clone, rode os comandos abaixo.

```bash
bash "$r/conferir-demo.sh" "$t"
systemd-run --user --unit=gude-r6c3-demo-final --collect --working-directory="$PWD" --wait --pipe \
  bash "$t/carga.sh" demo python3 -I "$r/demo.py" "$t"
```
