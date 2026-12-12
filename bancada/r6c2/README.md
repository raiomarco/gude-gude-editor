# R6c-2 · Primeiro quadro com porteira na Maratona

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
