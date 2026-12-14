# R7b-2 · Código de pista na v2.96

**Manter o PR 4 com o escopo reduzido.** Sugestão de título — “Acelera a geração do código de pistas com Ligação e de pistas com muitas peças sobrepostas”. A prova de igualdade foi concluída. A medição em Node segue o [roteiro](roteiros/medir.mjs), com carga de um minuto abaixo de 10.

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


## Reprodução

Use a raiz desta auditoria e o histórico do fork, incluindo a branch do produto, a R7a e os geradores de F107 e F108. O [preparo](roteiros/preparar.sh) extrai os módulos de cada commit em uma árvore separada. O [conferidor](roteiros/conferir.sh) usa as sete referências de [992da96](https://github.com/raiomarco/gude-gude-editor/blob/992da964ec51a2a86dd04f389920a29acabe0d75/bancada/v296.md). O [controle](roteiros/verificar.sh) compara as saídas comuns com as da R7a. O [roteiro completo](roteiros/repetir.sh) executa as provas em sequência e grava os resultados em `$t/saida`. Respeite o limite de unidades da bancada e use uma máquina Linux com as CPUs indicadas e `cpuinfo_avg_freq` disponível.

```bash
t=$(mktemp -d)
systemd-run --user --unit="gude-r7b2-repetir-$$" --collect --wait \
  taskset -c 4,6 bash "$PWD/bancada/r7b-2/roteiros/repetir.sh" "$t"
```

As provas cobrem código, leitura, geometria e física local com o Rapier do jogo. As sondas da arena exercitam a interface disponível no editor. Esta rodada foi inteiramente em Node, sem navegador, GPU ou comparação de pixels.
