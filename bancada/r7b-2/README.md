# R7b-2 · Código de pista na v2.96

**Manter o PR 4 reduzido.** Título sugerido — **Acelera a geração do código de pistas com Ligação e reaproveita as projeções das cascas**. Na pista de 200 peças com 20 Ligações, a mediana do ganho foi de 91,30% frente a 2,26% de A/A. As doze rodadas superaram esse ruído. O resultado justifica manter a mudança das Ligações. Deixar a geometria no segundo commit para revisão separada e evitar prometer ganhos gerais sem concluir as demais medições.

## Escopo

A base é `d4de0347300e3155a73b84eea5722d63e35443f7`. O porte fica em [v296/codificar](https://github.com/raiomarco/gude-gude-editor/compare/d4de034...c84cb44). Só muda `codigo.js`, com 66 linhas acrescentadas e 38 removidas. Os dois commits preservam o arquivo da v2.96 byte a byte até o início de `ordemDosBlocos9`, inclusive `primeiroEncaixe`, o vetor de encaixes da ordem comum e o comentário do autor.

1. [5ae63d3](https://github.com/raiomarco/gude-gude-editor/commit/5ae63d361eb6b86a44c9dfe4df9e96bbfdbd74b0) guarda o primeiro encaixe permitido em cada tentativa dos modos 1 a 3. Cada peça nova só precisa ser comparada com as que ainda não têm encaixe. Se a lista travar, a primeira ponta de Ligação elegível continua tendo prioridade sobre a peça mais próxima. Escrita e validação usam a mesma ordem, inclusive no modo 0.
2. [c84cb44](https://github.com/raiomarco/gude-gude-editor/commit/c84cb44ef5bb67cb1c4d9f0b94b6d30a809d0d6a) calcula `ordemDoAlvo9` uma vez por tentativa. Evita duplicar os pontos dos pisos que já entraram pelas zonas. A partir de 32 pontos, elimina o interior estrito do quadrilátero dos extremos antes de ordenar. Reaproveita normais e projeções da própria casca e para de projetar a outra quando a sobreposição já está garantida. Mantém a margem de 80 e a ordem dos pares.

A partir de `ordemDosBlocos9`, os arquivos coincidem com `342e314` e `c80317e`, respectivamente. `git diff --check` passou. `git merge-tree --write-tree d4de034 c84cb44` devolveu a própria árvore do porte, `2f2f75918a6996453303e633ef2512b311d01070`. [Registro do porte](evidencias/porte.txt)

## Paridade

A prova compara a base, o primeiro commit e o porte completo. Cada texto e a serialização JSON de sua leitura são comparados como bytes UTF-8. Os arquivos guardam SHA-256 para conferência posterior. Os grupos abaixo se sobrepõem.

* **Seleção normal e formato 9.** A bateria da R7a repetiu 297 códigos e leituras, 57.219 bytes, 149 pistas no automático e 67 delas com Ligação. Repetiu também as cinco recusas, duas pelo tamanho da Maratona, duas pelo nome de Funil com Pinos e uma de Canhões 198 no formato 9. As 4.165 cascas e os 2.684 pares coincidiram. Outras 4.000 nuvens de pontos produziram a mesma casca na base e no porte. [Saída geral](evidencias/codigos.jsonl)
* **Casos dirigidos de Ligação.** Cinco pistas, entradas 2.9, 2.95 e 2.96, automático e modos 0 a 3. Cada commit coincidiu com a base em 75 códigos e leituras, 9.738 bytes, e nas 4.000 ordens extras da R7a, geradas com semente 107 para mil listas em quatro modos. As três saídas comuns são idênticas às da R7a. [Primeiro commit](evidencias/ligacao-pr.jsonl) · [Porte completo](evidencias/ligacao-codificar.jsonl)
* **Quatro modos em toda a amostra.** Ao conjunto geral acrescentei Cadeia, Inversa, Mistura e Fracionária. A cópia temporária força um modo por chamada, inclusive sem Ligação. Nas mesmas 152 pistas, 71 com Ligação, os quatro modos produziram **608 códigos e leituras iguais byte a byte** em cada comparação. As três recusas por modo foram Maratona, Funil com Pinos e Canhões 198. As opções `antigo`, `curto` e `aritmetico` também coincidiram em 153, 153 e 152 sucessos, com 2, 2 e 3 recusas iguais. [Roteiro](roteiros/modos.mjs) · [Saída por modo](evidencias/modos.jsonl)

**Física local — 56/56, 6.645 resumos.** Passaram 8 oficiais, 9 extras, 10 casos de estresse, 16 quedas e 1 de botão e porta, mais 6 sondas da v2.95 e 6 da v2.96. O conferidor verificou também as assinaturas, os contadores e, quando aplicável, os cortes, estados de desenho, isolamento e observações. As linhas de resultado coincidem com as da base na R7a, reordenadas para compensar a ordem de expansão dos nomes dos arquivos. [Conferência](evidencias/fisica.txt)

## Tempos no Node

| Código completo | Base (ms) | Porte (ms) | Ganho | A/A | Acima do A/A |
| --- | ---: | ---: | ---: | ---: | ---: |
| 200 peças, 20 Ligações | 999,43 | 90,49 | 91,30% | 2,26% | 12/12 |
| Funis, parcial | 266,00 | 225,30 | 17,70% | 22,17% | 2/5 |

**Limite da coleta.** O ganho em Funis ficou dentro da variação de A/A. O processo aguardou mais de seis horas após a última tentativa descartada, sem completar outro trio com carga abaixo de 10. Faltaram sete trios de Funis, Tudo Caro, 200 soltas, cima3 e toda a etapa geométrica, inclusive a Maratona. A [triagem da R7a](https://github.com/raiomarco/gude-gude-editor/tree/0a4c624/bancada/r7a) mediu as mesmas mudanças em outra condição de carga. Seus números ficam fora desta tabela.

As leituras de carga das tomadas aceitas, incluindo aquecimentos, ficaram entre 9,52 e 9,90. Frequências mínimas, medianas e máximas em MHz foram 800 / 2.899,93 / 3.400 na pista com Ligações e 2.300 / 2.700 / 3.400 em Funis. Houve [três descartes](evidencias/descartes.jsonl). Para recalcular a tabela parcial use `node roteiros/resumir.mjs evidencias/tempos.jsonl --parcial` nesta pasta. A execução normal exige as onze séries completas.

Usei Node 26.15.0 no Ryzen 9 9950X e fixei o processo na CPU lógica 4. A e A2 são duas instâncias do codificador de `d4de034`. C é o porte completo. O plano de cada série prevê três trios de aquecimento e doze válidos, com as seis ordens de A, A2 e C duas vezes. Cada tomada cronometra o lote indicado por `n` e divide pelo número de chamadas. A igualdade de todos os textos ou de todas as cascas e pares é conferida fora do cronômetro.

Para cada trio, a referência é a média de A e A2. Ganho é `100 × (1 − C / referência)` e A/A é `100 × |A − A2| / referência`. A tabela mostra medianas por coluna. Por isso o ganho pode diferir da razão entre as medianas de tempo. A última coluna conta trios em que o ganho passou da mediana de A/A. Valores positivos indicam menos tempo. A/A estima variação local e não é um intervalo de confiança.

A coleta lê `/proc/loadavg` e `cpuinfo_avg_freq` antes e depois de cada lote. O roteiro aguarda carga de um minuto abaixo de 10 e descarta o trio se alguma leitura atingir 10. Os registros incluem horário UTC, frequência em kHz, CPU, ordem e carga. [Medição](roteiros/medir.mjs) · [Resumo](roteiros/resumir.mjs) · [Tomadas](evidencias/tempos.jsonl) · [Medianas e faixas por pista](evidencias/medianas.jsonl)

A Maratona (`cima4`) tem 276 blocos. As duas versões recusam o código acima de 200. O roteiro prevê medir as cascas e os pares dos 276 blocos, sem encurtar a pista nem alterar o limite. A etapa de geometria inclui a montagem usada por `cascasDosBlocos` e a comparação dos pares. Ela exclui o cálculo do alvo e a escrita.

## Reprodução

Use a raiz desta auditoria e o histórico do fork, incluindo a branch do produto, a R7a e os geradores de F107 e F108. O [preparo](roteiros/preparar.sh) extrai os módulos de cada commit em uma árvore separada. O [conferidor](roteiros/conferir.sh) usa as sete referências de [992da96](https://github.com/raiomarco/gude-gude-editor/blob/992da964ec51a2a86dd04f389920a29acabe0d75/bancada/v296.md). O [controle](roteiros/verificar.sh) compara as saídas comuns com as da R7a. O [roteiro completo](roteiros/repetir.sh) executa as provas em sequência e grava os resultados em `$t/saida`. Respeite o limite de unidades da bancada e use uma máquina Linux com as CPUs indicadas e `cpuinfo_avg_freq` disponível.

```bash
t=$(mktemp -d)
systemd-run --user --unit="gude-r7b2-repetir-$$" --collect --wait \
  taskset -c 4,6 bash "$PWD/bancada/r7b-2/roteiros/repetir.sh" "$t"
```

As provas cobrem código, leitura, geometria e física local com o Rapier do jogo. As sondas da arena exercitam a interface disponível no editor. Esta rodada foi inteiramente em Node, sem navegador, GPU ou comparação de pixels.
